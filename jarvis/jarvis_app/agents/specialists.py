from __future__ import annotations

import json
import re
from typing import Any

from jarvis_app.agents.base import AgentContext, AgentId, AgentResult, BaseAgent
from jarvis_app.brains.providers.base import ChatMessage, LLMProvider
from jarvis_app.tools.manager import ToolManager


ALLOWED: dict[AgentId, set[str]] = {
    AgentId.GENERAL: {"web_search", "fetch_url", "read_file", "list_dir"},
    AgentId.RESEARCH: {"web_search", "fetch_url", "read_file", "list_dir"},
    AgentId.CODING: {"read_file", "write_file", "list_dir", "run_terminal"},
    AgentId.WRITER: {"read_file", "write_file", "web_search"},
    AgentId.BROWSER: {"web_search", "fetch_url", "open_url"},
    AgentId.COMPUTER: {
        "open_app",
        "open_url",
        "type_text",
        "press_key",
        "hotkey",
        "move_mouse",
        "click",
        "scroll",
        "screenshot",
        "run_terminal",
        "list_dir",
        "read_file",
        "write_file",
        "delete_file",
    },
    AgentId.BUSINESS: {"web_search", "fetch_url", "read_file", "write_file"},
    AgentId.SOCIAL: {"web_search", "fetch_url", "read_file", "write_file"},
    AgentId.VERIFIER: {"read_file", "web_search", "fetch_url"},
}


class ToolAgent(BaseAgent):
    """Specialist agent that can call allowlisted free tools, then summarize via LLM."""

    def __init__(
        self,
        *,
        agent_id: AgentId,
        label: str,
        description: str,
        llm: LLMProvider,
        tools: ToolManager,
        system_prompt: str,
    ) -> None:
        self.id = agent_id
        self.label = label
        self.description = description
        self.llm = llm
        self.tools = tools
        self.system_prompt = system_prompt

    async def run(self, ctx: AgentContext) -> AgentResult:
        allow = ALLOWED.get(self.id, set())
        tool_notes: list[str] = []
        artifacts: dict[str, Any] = {"tool_calls": []}

        # Heuristic tool use (free, deterministic) — LLM then summarizes
        goal_l = ctx.goal.lower()
        try:
            if "web_search" in allow and any(
                k in goal_l for k in ("recherch", "research", "suche", "search", "kunden", "lead", "website", "analyse")
            ):
                out = await self.tools.call("web_search", query=ctx.goal[:200], limit=5)
                artifacts["tool_calls"].append({"tool": "web_search", "ok": out.get("ok")})
                tool_notes.append("WEB_SEARCH:\n" + json.dumps(out, ensure_ascii=False)[:3500])

            if "fetch_url" in allow:
                urls = [w for w in ctx.goal.split() if w.startswith("http")]
                for url in urls[:2]:
                    out = await self.tools.call("fetch_url", url=url)
                    artifacts["tool_calls"].append({"tool": "fetch_url", "ok": out.get("ok"), "url": url})
                    tool_notes.append(f"FETCH {url}:\n" + str(out.get("content") or out.get("error"))[:3500])

            if "list_dir" in allow and any(k in goal_l for k in ("datei", "ordner", "folder", "directory", "list")):
                out = await self.tools.call("list_dir", path=".")
                artifacts["tool_calls"].append({"tool": "list_dir", "ok": out.get("ok")})
                tool_notes.append("LIST_DIR:\n" + json.dumps(out, ensure_ascii=False)[:2500])

            if self.id == AgentId.COMPUTER and "screenshot" in allow and "screenshot" in goal_l:
                out = await self.tools.call("screenshot")
                artifacts["tool_calls"].append({"tool": "screenshot", "result": out})
                tool_notes.append("SCREENSHOT:\n" + json.dumps(out, ensure_ascii=False))

            if self.id in {AgentId.COMPUTER, AgentId.BROWSER} and "open_url" in allow:
                urls = [w for w in ctx.goal.split() if w.startswith("http")]
                for url in urls[:1]:
                    out = await self.tools.call("open_url", url=url)
                    artifacts["tool_calls"].append({"tool": "open_url", "result": out})
                    tool_notes.append("OPEN_URL:\n" + json.dumps(out, ensure_ascii=False))

            if self.id == AgentId.COMPUTER and any(k in goal_l for k in ("öffne", "open ", "starte", "launch")):
                # Prefer URL open if present; else app name extraction
                if not any(w.startswith("http") for w in ctx.goal.split()):
                    app = ctx.goal
                    for prefix in ("öffne", "open", "starte", "launch", "start"):
                        if prefix in goal_l:
                            app = ctx.goal.lower().split(prefix, 1)[-1].strip(" :")
                            break
                    out = await self.tools.call("open_app", name_or_cmd=app.split()[0] if app else "xdg-open")
                    artifacts["tool_calls"].append({"tool": "open_app", "result": out})
                    tool_notes.append("OPEN_APP:\n" + json.dumps(out, ensure_ascii=False))

            if self.id == AgentId.COMPUTER and "type_text" in allow and any(
                k in goal_l for k in ("tippe", "schreibe", "type ", "eingabe")
            ):
                # Extract quoted text if present
                m = re.search(r"[\"'](.+?)[\"']", ctx.goal)
                text = m.group(1) if m else ctx.goal
                out = await self.tools.call("type_text", text=text[:500])
                artifacts["tool_calls"].append({"tool": "type_text", "result": out})
                tool_notes.append("TYPE_TEXT:\n" + json.dumps(out, ensure_ascii=False))
        except Exception as exc:
            tool_notes.append(f"TOOL_ERROR: {exc}")

        messages = [
            ChatMessage(role="system", content=self.system_prompt),
            *[ChatMessage(role=m["role"], content=m["content"]) for m in ctx.history[-8:]],
            ChatMessage(
                role="user",
                content=(
                    f"Aufgabe: {ctx.goal}\n\n"
                    f"Tool-Ergebnisse (falls vorhanden):\n{chr(10).join(tool_notes) or '(keine)'}\n\n"
                    "Antworte klar, strukturiert, auf Deutsch falls die Aufgabe deutsch ist. "
                    "Erfinde keine Fakten außerhalb der Tool-Ergebnisse."
                ),
            ),
        ]
        response = await self.llm.complete(messages)
        artifacts.update({"model": response.model, "provider": response.provider, "usage": response.usage})
        return AgentResult(agent_id=self.id, content=response.content, artifacts=artifacts)


def build_specialists(llm: LLMProvider, tools: ToolManager) -> list[ToolAgent]:
    return [
        ToolAgent(
            agent_id=AgentId.RESEARCH,
            label="Research",
            description="Web-Recherche und Quellenanalyse (kostenlos via DuckDuckGo)",
            llm=llm,
            tools=tools,
            system_prompt="Du bist der Research Agent von Jarvis. Nutze nur Tool-Ergebnisse. Keine Halluzinationen.",
        ),
        ToolAgent(
            agent_id=AgentId.CODING,
            label="Coding",
            description="Code lesen/schreiben, Bugs finden, Terminal (mit Permissions)",
            llm=llm,
            tools=tools,
            system_prompt="Du bist der Coding Agent. Sei präzise, zeige Diffs/Schritte, erfinde keine Dateiinhalte.",
        ),
        ToolAgent(
            agent_id=AgentId.WRITER,
            label="Writer",
            description="E-Mails, Nachrichten, Dokumente, Skripte",
            llm=llm,
            tools=tools,
            system_prompt="Du bist der Writer Agent. Schreibe klare, individuelle Texte. Kein Absenden ohne Approval.",
        ),
        ToolAgent(
            agent_id=AgentId.BROWSER,
            label="Browser",
            description="Webseiten laden und analysieren",
            llm=llm,
            tools=tools,
            system_prompt="Du bist der Browser Agent. Analysiere Seiteninhalte aus fetch_url.",
        ),
        ToolAgent(
            agent_id=AgentId.COMPUTER,
            label="Computer",
            description="PC bedienen: Apps, Maus/Tastatur, Screenshot, Dateien",
            llm=llm,
            tools=tools,
            system_prompt=(
                "Du bist der Computer Agent mit lokalem PC-Zugriff. "
                "HIGH-Risk Aktionen brauchen User-Approval. Erkläre was du getan hast."
            ),
        ),
        ToolAgent(
            agent_id=AgentId.BUSINESS,
            label="Business",
            description="Leads, Sales, Marketing, Geschäftsanalysen",
            llm=llm,
            tools=tools,
            system_prompt="Du bist der Business Agent. Liefere actionable Business-Outputs aus Recherche.",
        ),
        ToolAgent(
            agent_id=AgentId.SOCIAL,
            label="Social",
            description="Social-Media-Recherche und Contentplanung (Metricool optional später)",
            llm=llm,
            tools=tools,
            system_prompt="Du bist der Social Media Agent. Plane Content; Metricool ist optional und nicht Pflicht.",
        ),
        ToolAgent(
            agent_id=AgentId.VERIFIER,
            label="Verifier",
            description="Prüft Vollständigkeit und Widersprüche vor Final Result",
            llm=llm,
            tools=tools,
            system_prompt=(
                "Du bist der Verifier. Prüfe ob die Aufgabe erfüllt wurde. "
                "Nenne Lücken klar. Antworte mit VERIFIED oder NEEDS_WORK."
            ),
        ),
    ]
