"""Google Gemini API adapter implementing `LLMProvider`."""

from typing import Any, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types
from pydantic import BaseModel
from pydantic import ValidationError as PydanticValidationError

from tracepulse.ai.providers.base import LLMRequest, LLMResponse
from tracepulse.core.exceptions import AIProcessingError, ConfigurationError

TModel = TypeVar("TModel", bound=BaseModel)
_RETRYABLE_CLIENT_STATUS_CODES = {408, 429}


def _build_gemini_client(
    *,
    api_key: str,
    timeout_seconds: float,
    base_url: str | None = None,
) -> genai.Client:
    if not api_key.strip():
        raise ConfigurationError("Gemini API key cannot be empty")
    http_options = genai_types.HttpOptions(
        timeout=max(1000, int(timeout_seconds * 1000)),
        base_url=base_url,
    )
    return genai.Client(api_key=api_key, http_options=http_options)


def _map_gemini_error(exc: BaseException, *, operation: str) -> AIProcessingError:
    if isinstance(exc, AIProcessingError):
        return exc
    if isinstance(exc, genai_errors.ServerError):
        return AIProcessingError(
            f"Gemini {operation} transient server error: {exc.message}",
            retryable=True,
            error_code="GEMINI_SERVER_ERROR",
            cause=exc,
        )
    if isinstance(exc, genai_errors.ClientError):
        retryable = exc.code in _RETRYABLE_CLIENT_STATUS_CODES
        return AIProcessingError(
            f"Gemini {operation} client error ({exc.code}): {exc.message}",
            retryable=retryable,
            error_code="GEMINI_CLIENT_ERROR",
            cause=exc,
        )
    if isinstance(exc, genai_errors.APIError):
        return AIProcessingError(
            f"Gemini {operation} API error ({exc.code}): {exc.message}",
            retryable=exc.code >= 500 or exc.code in _RETRYABLE_CLIENT_STATUS_CODES,
            error_code="GEMINI_API_ERROR",
            cause=exc,
        )
    return AIProcessingError(
        f"Unexpected Gemini error during {operation}: {exc}",
        retryable=False,
        error_code="GEMINI_UNEXPECTED_ERROR",
        cause=exc,
    )


class GeminiLLMProvider:
    """Google Gemini implementation of `LLMProvider`."""

    def __init__(
        self,
        *,
        api_key: str,
        model: str = "gemini-2.5-flash",
        timeout_seconds: float = 30.0,
        base_url: str | None = None,
        client: Any | None = None,
    ) -> None:
        self._model = model
        self._client = client or _build_gemini_client(
            api_key=api_key,
            timeout_seconds=timeout_seconds,
            base_url=base_url,
        )

    @property
    def provider_name(self) -> str:
        return "gemini"

    async def generate(self, request: LLMRequest) -> LLMResponse:
        config = genai_types.GenerateContentConfig(
            system_instruction=request.system_prompt,
            temperature=request.temperature,
            max_output_tokens=request.max_tokens,
        )
        try:
            response = await self._client.aio.models.generate_content(
                model=self._model,
                contents=request.prompt,
                config=config,
            )
        except Exception as exc:
            raise _map_gemini_error(exc, operation="generate") from exc

        return LLMResponse(
            content=response.text or "",
            model=response.model_version or self._model,
            provider=self.provider_name,
        )

    async def generate_structured(
        self,
        request: LLMRequest,
        response_model: type[TModel],
    ) -> TModel:
        config = genai_types.GenerateContentConfig(
            system_instruction=request.system_prompt,
            temperature=request.temperature,
            max_output_tokens=request.max_tokens,
            response_mime_type="application/json",
            response_schema=response_model,
        )
        try:
            response = await self._client.aio.models.generate_content(
                model=self._model,
                contents=request.prompt,
                config=config,
            )
        except Exception as exc:
            raise _map_gemini_error(exc, operation="generate_structured") from exc

        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, response_model):
            return parsed

        raw_text = response.text
        if not raw_text:
            raise AIProcessingError("Gemini returned an empty structured response", retryable=True)
        try:
            return response_model.model_validate_json(raw_text)
        except PydanticValidationError as exc:
            raise AIProcessingError(
                f"Gemini structured response failed validation: {exc}",
                retryable=False,
                cause=exc,
            ) from exc
