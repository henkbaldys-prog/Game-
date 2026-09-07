from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    jarvis_host: str = "127.0.0.1"
    jarvis_port: int = 8787
    jarvis_data_dir: Path = Path("./data")
    jarvis_log_level: str = "INFO"

    jarvis_llm_provider: str = "mock"
    jarvis_llm_model: str = "jarvis-mock"

    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"

    hermes_base_url: str = "http://127.0.0.1:8642/v1"
    hermes_api_key: str = ""
    hermes_model: str = "hermes-agent"

    premium_api_key: str = ""
    premium_base_url: str = ""
    premium_model: str = ""

    @property
    def db_path(self) -> Path:
        return self.jarvis_data_dir / "jarvis.db"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.jarvis_data_dir.mkdir(parents=True, exist_ok=True)
    return settings
