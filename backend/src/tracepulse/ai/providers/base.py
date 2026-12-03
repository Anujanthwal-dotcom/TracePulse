"""Provider-independent protocols for LLMs."""

from typing import Any, Protocol, TypeVar, runtime_checkable

from pydantic import BaseModel, Field

TModel = TypeVar("TModel", bound=BaseModel)


class LLMRequest(BaseModel):
    prompt: str = Field(min_length=1)
    system_prompt: str | None = None
    temperature: float = Field(default=0.1, ge=0.0, le=2.0)
    max_tokens: int = Field(default=1024, gt=0)
    metadata: dict[str, Any] = Field(default_factory=dict)


class LLMResponse(BaseModel):
    content: str
    model: str
    provider: str
    usage: dict[str, int] = Field(default_factory=dict)


@runtime_checkable
class LLMProvider(Protocol):
    @property
    def provider_name(self) -> str: ...

    async def generate(self, request: LLMRequest) -> LLMResponse: ...

    async def generate_structured(
        self,
        request: LLMRequest,
        response_model: type[TModel],
    ) -> TModel: ...
