from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from jarvis_app.service import JarvisService
from jarvis_app.voice.wakeword import WakeWordDetector

STATIC_DIR = Path(__file__).resolve().parent.parent / "ui" / "static"


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    session_id: str | None = None


class ApprovalRequestBody(BaseModel):
    request_id: str


class SpeakRequest(BaseModel):
    text: str = Field(min_length=1)


class MemoryRequest(BaseModel):
    content: str
    kind: str = "long"
    tags: str = ""


class ToolRunRequest(BaseModel):
    name: str
    args: dict[str, Any] = Field(default_factory=dict)
    approval_token: str | None = None


class WakeCheckRequest(BaseModel):
    transcript: str


def create_app(service: JarvisService | None = None) -> FastAPI:
    jarvis = service or JarvisService()
    wake = WakeWordDetector()
    app = FastAPI(title="JARVIS Free", version="0.2.0")

    @app.on_event("startup")
    async def _startup() -> None:
        await jarvis.startup()

    @app.get("/api/health")
    async def health() -> dict:
        return {"ok": True, **jarvis.status}

    @app.get("/api/status")
    async def status() -> dict:
        return jarvis.status

    @app.get("/api/agents")
    async def agents() -> dict:
        return {"agents": jarvis.registry.list()}

    @app.get("/api/tools")
    async def tools() -> dict:
        return {"tools": jarvis.tools.list()}

    @app.post("/api/tools/run")
    async def tools_run(body: ToolRunRequest) -> dict:
        """Direct PC/tool execution — HIGH-risk still needs ApprovalGate."""
        try:
            kwargs = dict(body.args)
            if body.approval_token:
                kwargs["approval_token"] = body.approval_token
            result = await jarvis.tools.call(body.name, **kwargs)
            return {"ok": True, "name": body.name, "result": result}
        except KeyError:
            raise HTTPException(status_code=404, detail=f"Unknown tool: {body.name}") from None
        except TypeError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

    @app.get("/api/tasks")
    async def tasks() -> dict:
        return {"tasks": await jarvis.store.list_tasks()}

    @app.get("/api/events")
    async def events() -> dict:
        return {"events": await jarvis.store.recent_events()}

    @app.get("/api/approvals")
    async def approvals() -> dict:
        return {"pending": jarvis.status["approvals_pending"]}

    @app.post("/api/approvals/approve")
    async def approve(body: ApprovalRequestBody) -> dict:
        return await jarvis.approve(body.request_id)

    @app.post("/api/approvals/deny")
    async def deny(body: ApprovalRequestBody) -> dict:
        return await jarvis.deny(body.request_id)

    @app.post("/api/chat")
    async def chat(body: ChatRequest) -> dict:
        try:
            return await jarvis.chat(body.message, session_id=body.session_id)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

    @app.post("/api/speak")
    async def speak(body: SpeakRequest) -> Response:
        try:
            audio = await jarvis.speak(body.text)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        if not audio:
            raise HTTPException(status_code=501, detail="TTS unavailable (install edge-tts)")
        return Response(content=audio, media_type="audio/mpeg")

    @app.post("/api/wake/check")
    async def wake_check(body: WakeCheckRequest) -> dict:
        return wake.detect(body.transcript)

    @app.get("/api/memory/search")
    async def memory_search(q: str) -> dict:
        return {"results": await jarvis.memory.search(q)}

    @app.post("/api/memory")
    async def memory_add(body: MemoryRequest) -> dict:
        mid = await jarvis.memory.add(body.content, kind=body.kind, tags=body.tags)
        return {"ok": True, "id": mid}

    if STATIC_DIR.exists():
        app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

        @app.get("/")
        async def index() -> FileResponse:
            return FileResponse(STATIC_DIR / "index.html")

    app.state.jarvis = jarvis
    return app


app = create_app()
