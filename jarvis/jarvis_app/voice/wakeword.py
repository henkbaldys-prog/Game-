from __future__ import annotations

"""Optional free wake-word helper.

Full offline Porcupine/openWakeWord models are optional downloads.
This module provides a zero-cost keyword detector on transcribed text
(e.g. from browser Web Speech API or Vosk STT).
"""

DEFAULT_WAKE_WORDS = ("jarvis", "hey jarvis", "ok jarvis", "hallo jarvis")


class WakeWordDetector:
    def __init__(self, phrases: tuple[str, ...] = DEFAULT_WAKE_WORDS) -> None:
        self.phrases = tuple(p.lower() for p in phrases)

    def detect(self, transcript: str) -> dict:
        text = (transcript or "").strip().lower()
        if not text:
            return {"detected": False, "command": ""}
        for phrase in self.phrases:
            if phrase in text:
                command = text.split(phrase, 1)[-1].strip(" .,!?:;")
                return {"detected": True, "phrase": phrase, "command": command, "raw": transcript}
        return {"detected": False, "command": "", "raw": transcript}
