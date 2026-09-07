from __future__ import annotations

import json
from typing import Any

import aiosqlite

from pathlib import Path


MEMORY_SCHEMA = """
CREATE TABLE IF NOT EXISTS memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,           -- short | long | preference | project
  content TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
  content, tags, content='memories', content_rowid='id'
);
CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
  INSERT INTO memories_fts(rowid, content, tags) VALUES (new.id, new.content, new.tags);
END;
"""


class MemoryStore:
    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    async def init(self) -> None:
        async with aiosqlite.connect(self.db_path) as db:
            await db.executescript(MEMORY_SCHEMA)
            await db.commit()

    async def add(self, content: str, *, kind: str = "long", tags: str = "") -> int:
        # Don't store every message — caller decides
        async with aiosqlite.connect(self.db_path) as db:
            cur = await db.execute(
                "INSERT INTO memories(kind, content, tags, created_at) VALUES(?, ?, ?, datetime('now'))",
                (kind, content, tags),
            )
            await db.commit()
            return int(cur.lastrowid or 0)

    async def search(self, query: str, limit: int = 8) -> list[dict[str, Any]]:
        q = query.strip().replace('"', "")
        if not q:
            return []
        async with aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            try:
                cur = await db.execute(
                    """
                    SELECT m.id, m.kind, m.content, m.tags, m.created_at
                    FROM memories_fts f
                    JOIN memories m ON m.id = f.rowid
                    WHERE memories_fts MATCH ?
                    ORDER BY rank
                    LIMIT ?
                    """,
                    (q, limit),
                )
                rows = await cur.fetchall()
            except Exception:
                cur = await db.execute(
                    """
                    SELECT id, kind, content, tags, created_at FROM memories
                    WHERE content LIKE ? ORDER BY id DESC LIMIT ?
                    """,
                    (f"%{q}%", limit),
                )
                rows = await cur.fetchall()
        return [dict(r) for r in rows]

    async def remember_preference(self, text: str) -> None:
        await self.add(text, kind="preference", tags="preference")

    async def maybe_store_long_term(self, user_text: str, assistant_text: str) -> None:
        """Heuristic: store only decision-like or preference-like exchanges."""
        keys = ("merkte dir", "remember", "präferenz", "preference", "projekt", "entscheid")
        blob = (user_text + " " + assistant_text).lower()
        if any(k in blob for k in keys) or len(user_text) > 180:
            await self.add(
                json.dumps({"user": user_text, "assistant": assistant_text[:1000]}, ensure_ascii=False),
                kind="long",
                tags="conversation",
            )
