"""Text embedding providers for telemetry logs and incident similarity."""

import hashlib
import math
from typing import Protocol, runtime_checkable

from google import genai

from tracepulse.config.settings import Settings


@runtime_checkable
class EmbeddingProvider(Protocol):
    async def embed_texts(self, texts: list[str]) -> list[list[float]]: ...


class LocalHashingEmbeddingService:
    """Deterministic local feature-hashing embedder used when external AI is disabled."""

    def __init__(self, dimensions: int = 64) -> None:
        self._dimensions = max(8, dimensions)

    async def embed_texts(self, texts: list[str]) -> list[list[float]]:
        vectors: list[list[float]] = []
        for text in texts:
            vec = [0.0] * self._dimensions
            tokens = [tok for tok in text.lower().split() if tok]
            if not tokens:
                vectors.append(vec)
                continue
            for token in tokens:
                digest = hashlib.sha256(token.encode("utf-8")).digest()
                bucket = int.from_bytes(digest[:4], "big") % self._dimensions
                sign = 1.0 if digest[4] % 2 == 0 else -1.0
                vec[bucket] += sign
            norm = math.sqrt(sum(v * v for v in vec))
            if norm > 0:
                vec = [round(v / norm, 6) for v in vec]
            vectors.append(vec)
        return vectors


class GeminiEmbeddingService:
    """Google Gemini text embedding adapter implementing `EmbeddingProvider`."""

    def __init__(self, *, api_key: str, model: str = "text-embedding-004") -> None:
        self._client = genai.Client(api_key=api_key)
        self._model = model

    async def embed_texts(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        response = await self._client.aio.models.embed_content(
            model=self._model,
            contents=list(texts),
        )
        embeddings = response.embeddings or []
        return [list(item.values or []) for item in embeddings]


PlaceholderEmbeddingService = LocalHashingEmbeddingService


def build_embedding_service(settings: Settings) -> EmbeddingProvider:
    """Construct Gemini embeddings when configured, otherwise local hashing embeddings."""
    api_key = settings.llm_api_key.get_secret_value() if settings.llm_api_key else None
    if settings.ai_provider == "gemini" and api_key:
        return GeminiEmbeddingService(api_key=api_key)
    return LocalHashingEmbeddingService()
