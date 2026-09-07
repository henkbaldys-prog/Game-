from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All secrets via env — never hardcode. Default stack costs €0."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    jarvis_host: str = "127.0.0.1"
    jarvis_port: int = 8787
    jarvis_data_dir: Path = Path("./data")
    jarvis_log_level: str = "INFO"

    # Free-first: mock works offline; ollama is free local; others optional
    jarvis_llm_provider: str = "mock"
    jarvis_llm_model: str = "jarvis-mock"

    # Ollama (100% free, local) — https://ollama.com
    ollama_base_url: str = "http://127.0.0.1:11434/v1"
    ollama_model: str = "llama3.2"

    # Optional OpenAI-compatible / Hermes (only if you choose)
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    hermes_base_url: str = "http://127.0.0.1:8642/v1"
    hermes_api_key: str = ""
    hermes_model: str = "hermes-agent"
    premium_api_key: str = ""
    premium_base_url: str = ""
    premium_model: str = ""

    # Computer control
    jarvis_computer_enabled: bool = True
    jarvis_workspace_root: Path = Path.home()
    jarvis_auto_approve_low: bool = True
    jarvis_require_approval_high: bool = True

    # Voice (free)
    jarvis_tts_provider: str = "edge"  # edge | pyttsx3 | mock
    jarvis_stt_provider: str = "mock"  # mock | vosk (optional)
    jarvis_wakeword_enabled: bool = False
    jarvis_voice_language: str = "de"

    @property
    def db_path(self) -> Path:
        return self.jarvis_data_dir / "jarvis.db"


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.jarvis_data_dir.mkdir(parents=True, exist_ok=True)
    return s
