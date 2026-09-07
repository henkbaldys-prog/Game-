from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from jarvis_app.service import JarvisService

STATIC_DIR = Path(__file__).resolve().parent.parent / "ui" / "static"


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    session_id: str | None = None


def create_app(service: JarvisService | None = None) -> FastAPI:
    jarvis = service or JarvisService()
    app = FastAPI(title="JARVIS", version="0.1.0")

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

    @app.get("/api/tasks")
    async def tasks() -> dict:
        return {"tasks": await jarvis.store.list_tasks()}

    @app.get("/api/events")
    async def events() -> dict:
        return {"events": await jarvis.store.recent_events()}

    @app.post("/api/chat")
    async def chat(body: ChatRequest) -> dict:
        try:
            return await jarvis.chat(body.message, session_id=body.session_id)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

    if STATIC_DIR.exists():
        app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

        @app.get("/")
        async def index() -> FileResponse:
            return FileResponse(STATIC_DIR / "index.html")

    app.state.jarvis = jarvis
    return app


app = create_app()
