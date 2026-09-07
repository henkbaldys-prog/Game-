from __future__ import annotations

from jarvis_app.brains.providers.base import LLMProvider
from jarvis_app.brains.providers.hermes import HermesProvider
from jarvis_app.brains.providers.mock import MockProvider
from jarvis_app.brains.providers.openai_compatible import OpenAICompatibleProvider
from jarvis_app.config import Settings, get_settings


def build_provider(settings: Settings | None = None) -> LLMProvider:
    settings = settings or get_settings()
    name = (settings.jarvis_llm_provider or "mock").strip().lower()

    if name in {"mock", "demo", "local-mock", "free"}:
        return MockProvider()

    if name in {"ollama", "local"}:
        # Ollama speaks OpenAI-compatible API, no paid key
        return OpenAICompatibleProvider(
            api_key="ollama",
            base_url=settings.ollama_base_url,
            default_model=settings.ollama_model or settings.jarvis_llm_model,
            provider_label="ollama",
        )

    if name in {"hermes", "nous", "nous-hermes"}:
        return HermesProvider(
            api_key=settings.hermes_api_key or "hermes-local",
            base_url=settings.hermes_base_url,
            default_model=settings.hermes_model or settings.jarvis_llm_model,
        )

    if name in {"premium", "premium_provider"}:
        return OpenAICompatibleProvider(
            api_key=settings.premium_api_key or settings.openai_api_key,
            base_url=settings.premium_base_url or settings.openai_base_url,
            default_model=settings.premium_model or settings.openai_model,
            provider_label="premium",
        )

    if name in {"openai", "openai_compatible", "openrouter", "groq"}:
        return OpenAICompatibleProvider(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
            default_model=settings.openai_model or settings.jarvis_llm_model,
            provider_label=name if name != "openai" else "openai_compatible",
        )

    raise ValueError(
        f"Unknown JARVIS_LLM_PROVIDER={settings.jarvis_llm_provider!r}. "
        "Free options: mock | ollama"
    )


__all__ = [
    "LLMProvider",
    "MockProvider",
    "OpenAICompatibleProvider",
    "HermesProvider",
    "build_provider",
]
