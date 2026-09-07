from __future__ import annotations

import asyncio
from abc import ABC, abstractmethod


class STTProvider(ABC):
    @abstractmethod
    async def transcribe(self, audio_bytes: bytes, language: str | None = None) -> str:
        raise NotImplementedError


class TTSProvider(ABC):
    @abstractmethod
    async def synthesize(self, text: str, language: str = "de") -> bytes:
        raise NotImplementedError


class MockSTT(STTProvider):
    async def transcribe(self, audio_bytes: bytes, language: str | None = None) -> str:
        return ""


class MockTTS(TTSProvider):
    async def synthesize(self, text: str, language: str = "de") -> bytes:
        return b""


class EdgeTTSProvider(TTSProvider):
    """Free cloud TTS via Microsoft Edge voices — no API key, €0."""

    async def synthesize(self, text: str, language: str = "de") -> bytes:
        try:
            import edge_tts
        except ImportError as exc:
            raise RuntimeError("edge-tts not installed") from exc

        voice = "de-DE-ConradNeural" if language.startswith("de") else "en-US-GuyNeural"
        communicate = edge_tts.Communicate(text[:4000], voice)
        chunks: list[bytes] = []

        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                chunks.append(chunk["data"])
        return b"".join(chunks)


class VoskSTT(STTProvider):
    """Optional offline STT. Requires vosk + a downloaded model directory (still €0)."""

    def __init__(self, model_path: str) -> None:
        self.model_path = model_path

    async def transcribe(self, audio_bytes: bytes, language: str | None = None) -> str:
        try:
            from vosk import KaldiRecognizer, Model, SetLogLevel  # type: ignore
        except ImportError:
            return ""

        def _run() -> str:
            SetLogLevel(-1)
            model = Model(self.model_path)
            rec = KaldiRecognizer(model, 16000)
            rec.AcceptWaveform(audio_bytes)
            import json

            result = json.loads(rec.FinalResult())
            return str(result.get("text") or "")

        return await asyncio.to_thread(_run)


def build_tts(name: str) -> TTSProvider:
    name = name.lower()
    if name in {"edge", "edge-tts", "free"}:
        try:
            import edge_tts  # noqa: F401

            return EdgeTTSProvider()
        except ImportError:
            return MockTTS()
    return MockTTS()


def build_stt(name: str, model_path: str | None = None) -> STTProvider:
    name = name.lower()
    if name == "vosk" and model_path:
        return VoskSTT(model_path)
    return MockSTT()
