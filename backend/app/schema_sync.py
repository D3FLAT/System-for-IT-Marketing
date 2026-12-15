"""Добавляет новые таблицы и столбцы в уже существующую SQLite-базу exe."""

from sqlalchemy import inspect, text

from . import models  # noqa: F401
from .db import Base

_COLUMNS = {
    "strategies": {
        "money_limit": "FLOAT NOT NULL DEFAULT 0",
        "people_limit": "FLOAT NOT NULL DEFAULT 0",
        "time_limit": "FLOAT NOT NULL DEFAULT 0",
    },
    "projects": {
        "money": "FLOAT NOT NULL DEFAULT 0",
        "people": "FLOAT NOT NULL DEFAULT 0",
        "duration": "FLOAT NOT NULL DEFAULT 0",
        "decision": "VARCHAR(20) NOT NULL DEFAULT 'pending'",
    },
}


def ensure_schema(engine) -> None:
    Base.metadata.create_all(engine)
    inspector = inspect(engine)
    with engine.begin() as conn:
        for table, columns in _COLUMNS.items():
            if not inspector.has_table(table):
                continue
            existing = {column["name"] for column in inspector.get_columns(table)}
            for name, ddl in columns.items():
                if name not in existing:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}"))
