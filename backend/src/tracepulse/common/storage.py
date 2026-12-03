"""S3-compatible object storage client supporting MinIO, JSON, and Parquet."""

import json
from io import BytesIO
from typing import Any, Protocol, runtime_checkable

import boto3
import polars as pl
from botocore.config import Config as BotoConfig
from botocore.exceptions import BotoCoreError, ClientError

from tracepulse.config.settings import Settings
from tracepulse.core.exceptions import StorageError

_NON_RETRYABLE_S3_CODES = frozenset(
    {"NoSuchKey", "NoSuchBucket", "404", "NotFound", "AccessDenied", "InvalidBucketName"}
)


@runtime_checkable
class ObjectStorageProtocol(Protocol):
    @property
    def raw_bucket(self) -> str: ...

    @property
    def processed_bucket(self) -> str: ...

    def ensure_bucket(self, bucket: str) -> None: ...

    def upload_bytes(
        self,
        key: str,
        data: bytes,
        *,
        bucket: str | None = None,
        content_type: str = "application/octet-stream",
    ) -> str: ...

    def download_bytes(self, key: str, *, bucket: str | None = None) -> bytes: ...

    def upload_json(self, key: str, payload: object, *, bucket: str | None = None) -> str: ...

    def download_json(self, key: str, *, bucket: str | None = None) -> object: ...

    def upload_parquet(self, key: str, df: pl.DataFrame, *, bucket: str | None = None) -> str: ...

    def download_parquet(self, key: str, *, bucket: str | None = None) -> pl.DataFrame: ...


class S3ObjectStorageClient:
    """MinIO and S3-compatible object storage adapter built on boto3."""

    def __init__(self, settings: Settings, *, client: Any | None = None) -> None:
        self._raw_bucket = settings.minio_bucket_raw
        self._processed_bucket = settings.minio_bucket_processed
        if client is not None:
            self._client = client
        else:
            self._client = boto3.client(
                "s3",
                endpoint_url=settings.s3_endpoint_url,
                aws_access_key_id=settings.minio_access_key,
                aws_secret_access_key=settings.minio_secret_key.get_secret_value(),
                region_name=settings.s3_region,
                use_ssl=settings.minio_use_ssl,
                config=BotoConfig(
                    signature_version="s3v4",
                    s3={"addressing_style": "path"},
                ),
            )

    @property
    def raw_bucket(self) -> str:
        return self._raw_bucket

    @property
    def processed_bucket(self) -> str:
        return self._processed_bucket

    def _resolve_bucket(self, bucket: str | None, *, default_bucket: str | None = None) -> str:
        resolved = bucket or default_bucket or self._raw_bucket
        if not resolved.strip():
            raise StorageError("Object storage bucket name cannot be empty", retryable=False)
        return resolved

    @staticmethod
    def _wrap_client_error(
        action: str,
        bucket: str,
        key: str | None,
        exc: ClientError,
    ) -> StorageError:
        error_info = exc.response.get("Error", {})
        code = str(error_info.get("Code", "Unknown"))
        retryable = code not in _NON_RETRYABLE_S3_CODES
        return StorageError(
            f"Object storage {action} failed (bucket={bucket}, key={key}, code={code})",
            retryable=retryable,
            details={"bucket": bucket, "key": key, "s3_error_code": code},
            cause=exc,
        )

    def ensure_bucket(self, bucket: str) -> None:
        try:
            self._client.head_bucket(Bucket=bucket)
        except ClientError as exc:
            code = str(exc.response.get("Error", {}).get("Code", ""))
            if code in {"404", "NoSuchBucket", "NotFound"}:
                try:
                    self._client.create_bucket(Bucket=bucket)
                    return
                except (ClientError, BotoCoreError) as create_exc:
                    raise StorageError(
                        f"Failed creating bucket '{bucket}'",
                        retryable=True,
                        details={"bucket": bucket},
                        cause=create_exc,
                    ) from create_exc
            raise self._wrap_client_error("head_bucket", bucket, None, exc) from exc
        except BotoCoreError as exc:
            raise StorageError(
                f"Object storage connection failed checking bucket '{bucket}'",
                retryable=True,
                details={"bucket": bucket},
                cause=exc,
            ) from exc

    def upload_bytes(
        self,
        key: str,
        data: bytes,
        *,
        bucket: str | None = None,
        content_type: str = "application/octet-stream",
    ) -> str:
        target_bucket = self._resolve_bucket(bucket)
        try:
            self._client.put_object(
                Bucket=target_bucket,
                Key=key,
                Body=data,
                ContentType=content_type,
            )
            return key
        except ClientError as exc:
            raise self._wrap_client_error("put_object", target_bucket, key, exc) from exc
        except BotoCoreError as exc:
            raise StorageError(
                f"Failed uploading object '{key}'",
                retryable=True,
                details={"bucket": target_bucket, "key": key},
                cause=exc,
            ) from exc

    def download_bytes(self, key: str, *, bucket: str | None = None) -> bytes:
        target_bucket = self._resolve_bucket(bucket)
        try:
            response = self._client.get_object(Bucket=target_bucket, Key=key)
            return bytes(response["Body"].read())
        except ClientError as exc:
            raise self._wrap_client_error("get_object", target_bucket, key, exc) from exc
        except BotoCoreError as exc:
            raise StorageError(
                f"Failed downloading object '{key}'",
                retryable=True,
                details={"bucket": target_bucket, "key": key},
                cause=exc,
            ) from exc

    def upload_json(self, key: str, payload: object, *, bucket: str | None = None) -> str:
        try:
            encoded = json.dumps(payload, default=str).encode("utf-8")
        except (TypeError, ValueError) as exc:
            raise StorageError(
                f"Failed serializing JSON for object '{key}'",
                retryable=False,
                cause=exc,
            ) from exc
        return self.upload_bytes(
            key,
            encoded,
            bucket=bucket,
            content_type="application/json",
        )

    def download_json(self, key: str, *, bucket: str | None = None) -> object:
        raw = self.download_bytes(key, bucket=bucket)
        try:
            return json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise StorageError(
                f"Failed decoding JSON from object '{key}'",
                retryable=False,
                details={"key": key},
                cause=exc,
            ) from exc

    def upload_parquet(self, key: str, df: pl.DataFrame, *, bucket: str | None = None) -> str:
        buffer = BytesIO()
        try:
            df.write_parquet(buffer)
        except Exception as exc:
            raise StorageError(
                f"Failed serializing Polars DataFrame to Parquet for '{key}'",
                retryable=False,
                details={"key": key},
                cause=exc,
            ) from exc
        target_bucket = self._resolve_bucket(bucket, default_bucket=self._processed_bucket)
        return self.upload_bytes(
            key,
            buffer.getvalue(),
            bucket=target_bucket,
            content_type="application/vnd.apache.parquet",
        )

    def download_parquet(self, key: str, *, bucket: str | None = None) -> pl.DataFrame:
        target_bucket = self._resolve_bucket(bucket, default_bucket=self._processed_bucket)
        raw = self.download_bytes(key, bucket=target_bucket)
        try:
            return pl.read_parquet(BytesIO(raw))
        except Exception as exc:
            raise StorageError(
                f"Failed parsing Parquet object '{key}'",
                retryable=False,
                details={"bucket": target_bucket, "key": key},
                cause=exc,
            ) from exc
