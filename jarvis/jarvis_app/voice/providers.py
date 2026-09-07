"""Voice provider interfaces — STT/TTS/WakeWord implementations in Phase 5."""

from __future__ import annotations

from abc import ABC, abstractmethod


class STTProvider(ABC):
    @abstractmethod
    async def transcribe(self, audio_bytes: bytes, language: str | None = None) -> str:
        raise NotImplementedError


class TTSProvider(ABC):
    @abstractmethod
    async def synthesize(self, text: str, language: str = "de") -> bytes:
        raise NotImplementedError


class WakeWordProvider(ABC):
    @abstractmethod
    def enabled(self) -> bool:
        raise NotImplementedError


class MockSTT(STTProvider):
    async def transcribe(self, audio_bytes: bytes, language: str | None = None) -> str:
        return "[mock-stt] voice input placeholder"


class MockTTS(TTSProvider):
    async def synthesize(self, text: str, language: str = "de") -> bytes:
        return text.encode("utf-8")
