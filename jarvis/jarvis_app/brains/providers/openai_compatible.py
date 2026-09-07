from __future__ import annotations

from typing import Any

import httpx

from jarvis_app.brains.providers.base import ChatMessage, LLMProvider, LLMResponse


class OpenAICompatibleProvider(LLMProvider):
    """Works with OpenAI, Groq, OpenRouter, Ollama, vLLM, etc."""

    name = "openai_compatible"

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str,
        default_model: str,
        provider_label: str | None = None,
    ) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.default_model = default_model
        if provider_label:
            self.name = provider_label

    async def complete(
        self,
        messages: list[ChatMessage],
        *,
        model: str | None = None,
        temperature: float = 0.4,
    ) -> LLMResponse:
        if not self.api_key and "localhost" not in self.base_url and "127.0.0.1" not in self.base_url:
            raise RuntimeError(
                f"Provider '{self.name}' needs an API key in environment variables."
            )

        payload: dict[str, Any] = {
            "model": model or self.default_model,
            "temperature": temperature,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
        }
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"

        async with httpx.AsyncClient(timeout=90.0) as client:
            res = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload,
            )
            res.raise_for_status()
            data = res.json()

        choice = data["choices"][0]["message"]["content"]
        usage = data.get("usage") or {}
        return LLMResponse(
            content=choice,
            model=data.get("model") or payload["model"],
            provider=self.name,
            usage=usage,
        )


class HermesProvider(OpenAICompatibleProvider):
    """Nous Hermes Agent via its OpenAI-compatible API server."""

    name = "hermes"

    def __init__(self, *, api_key: str, base_url: str, default_model: str) -> None:
        super().__init__(
            api_key=api_key or "hermes-local",
            base_url=base_url,
            default_model=default_model,
            provider_label="hermes",
        )
