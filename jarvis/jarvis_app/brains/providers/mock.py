from __future__ import annotations

from jarvis_app.brains.providers.base import ChatMessage, LLMProvider, LLMResponse


class MockProvider(LLMProvider):
    """Offline brain for demos and tests — no API key required."""

    name = "mock"

    async def complete(
        self,
        messages: list[ChatMessage],
        *,
        model: str | None = None,
        temperature: float = 0.4,
    ) -> LLMResponse:
        user = next((m.content for m in reversed(messages) if m.role == "user"), "")
        lower = user.lower()

        if any(k in lower for k in ("plan", "recherch", "research", "kunden", "leads")):
            content = (
                "Verstanden. Ich erstelle einen Plan:\n"
                "1. Aufgabe verstehen und Ziel klären\n"
                "2. Subtasks zerlegen (Recherche, Analyse, Schreiben)\n"
                "3. Research- und Writer-Agenten parallel einplanen\n"
                "4. Ergebnisse zusammenführen und prüfen\n"
                "5. Dir das Ergebnis präsentieren\n\n"
                "(Phase-1-Core: Ausführung der Spezial-Agenten folgt in Phase 2.)"
            )
        elif any(k in lower for k in ("hallo", "hi", "hey", "jarvis")):
            content = (
                "Hallo. Ich bin Jarvis — online und bereit. "
                "Sag mir, was erledigt werden soll."
            )
        else:
            content = (
                f"Ich habe deine Anfrage verstanden: „{user[:240]}“. "
                "Im Core-Modus plane und orchestriere ich Aufgaben. "
                "Spezialisierte Agenten und Computer-Control kommen in den nächsten Phasen."
            )

        return LLMResponse(
            content=content,
            model=model or "jarvis-mock",
            provider=self.name,
            usage={"prompt_tokens": 0, "completion_tokens": len(content.split())},
        )
