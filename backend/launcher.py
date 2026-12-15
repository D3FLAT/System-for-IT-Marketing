"""Локальный запуск и точка входа для exe: SQLite рядом с программой, интерфейс в браузере."""

import os
import sys
import threading
import webbrowser
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def runtime_dir() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return BACKEND_DIR.parent


def bundled_frontend() -> Path | None:
    if getattr(sys, "frozen", False):
        candidate = Path(getattr(sys, "_MEIPASS")) / "frontend"
    else:
        candidate = BACKEND_DIR.parent / "frontend" / "dist"
    if (candidate / "index.html").is_file():
        return candidate
    return None


def configure() -> Path:
    db_file = runtime_dir() / "marketing.sqlite3"
    os.environ["DATABASE_URL"] = "sqlite:///" + db_file.resolve().as_posix()
    static = bundled_frontend()
    if static is not None:
        os.environ["STATIC_DIR"] = str(static)
    return db_file


def main() -> None:
    db_file = configure()

    from app.db import engine
    from app.schema_sync import ensure_schema
    from app.seed import seed_if_empty

    ensure_schema(engine)
    seed_if_empty()

    import uvicorn

    from app.main import app

    host = "127.0.0.1"
    port = 8000
    url = f"http://{host}:{port}"
    print(f"Система запущена: {url}")
    print(f"База данных: {db_file}")
    print("Остановка: Ctrl+C в этом окне")
    threading.Timer(1.2, lambda: webbrowser.open(url)).start()
    uvicorn.run(app, host=host, port=port, log_level="info")


if __name__ == "__main__":
    main()
