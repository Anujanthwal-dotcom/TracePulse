"""Factory and deterministic fallback adapter for LLM providers."""

from typing import TypeVar

from pydantic import BaseModel

from tracepulse.ai.providers.base import LLMProvider, LLMRequest, LLMResponse
from tracepulse.ai.providers.gemini import GeminiLLMProvider
from tracepulse.config.settings import Settings
from tracepulse.core.exceptions import ConfigurationError

TModel = TypeVar("TModel", bound=BaseModel)


class DeterministicNoopLLMProvider:
    """Safe offline provider used when `AI_PROVIDER=none` or no API key is configured."""

    def __init__(self, model: str = "deterministic-local") -> None:
        self._model = model

    @property
    def provider_name(self) -> str:
        return "none"

    async def generate(self, request: LLMRequest) -> LLMResponse:
        return LLMResponse(
            content=(
                "Grounded telemetry summary generated locally without external LLM calls. "
                "Configure AI_PROVIDER and GEMINI_API_KEY for full AI synthesis."
            ),
            model=self._model,
            provider=self.provider_name,
        )

    async def generate_structured(
        self,
        request: LLMRequest,
        response_model: type[TModel],
    ) -> TModel:
        raise ConfigurationError("Structured generation requires an active external AI provider.")


def create_llm_provider(
    settings: Settings,
    *,
    override: LLMProvider | None = None,
) -> LLMProvider:
    if override is not None:
        return override

    if settings.ai_provider == "gemini" and settings.llm_api_key is not None:
        return GeminiLLMProvider(
            api_key=settings.llm_api_key.get_secret_value(),
            model=settings.llm_model,
            timeout_seconds=settings.ai_request_timeout_seconds,
            base_url=settings.llm_base_url,
        )

    return DeterministicNoopLLMProvider()
