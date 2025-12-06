import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BASE_DIR / "cohort.db"


def get_db_path() -> Path:
    env_path = os.getenv("DB_PATH")
    if env_path:
        # Resolve relative paths against BASE_DIR (project root), not CWD
        path = Path(env_path)
        if not path.is_absolute():
            path = BASE_DIR / env_path
        return path.resolve()
    return DEFAULT_DB_PATH


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(get_db_path())
    conn.row_factory = sqlite3.Row
    return conn


def fetch_all(sql: str, params: List[Any]) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        cur = conn.execute(sql, params)
        rows = cur.fetchall()
        return [dict(row) for row in rows]


def fetch_one(sql: str, params: List[Any]) -> Any:
    with get_connection() as conn:
        cur = conn.execute(sql, params)
        row = cur.fetchone()
        return dict(row) if row else None


def fetch_scalar(sql: str, params: List[Any]) -> Any:
    with get_connection() as conn:
        cur = conn.execute(sql, params)
        row = cur.fetchone()
        return row[0] if row else None
