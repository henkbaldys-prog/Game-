from __future__ import annotations

import uvicorn

from jarvis_app.config import get_settings


def main() -> None:
    settings = get_settings()
    uvicorn.run(
        "jarvis_app.main:app",
        host=settings.jarvis_host,
        port=settings.jarvis_port,
        reload=False,
    )


if __name__ == "__main__":
    main()
