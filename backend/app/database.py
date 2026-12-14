import os
import sqlite3
from pathlib import Path
from typing import Generator
from contextlib import contextmanager

# Default database file in the backend root directory
DEFAULT_DB_PATH = str(Path(__file__).resolve().parent.parent / "library.db")


def get_db_path() -> str:
    """Return the database file path from environment or default."""
    return os.getenv("DATABASE_PATH", DEFAULT_DB_PATH)


def create_connection(db_path: str | None = None) -> sqlite3.Connection:
    """
    Create and configure a SQLite connection.
    Enforces foreign key constraints and dictionary-like row access.
    """
    path = db_path or get_db_path()
    conn = sqlite3.connect(path, timeout=15.0)
    conn.row_factory = sqlite3.Row
    # Enforce foreign key constraints on every connection
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def get_db() -> Generator[sqlite3.Connection, None, None]:
    """FastAPI dependency for database connection."""
    conn = create_connection()
    try:
        yield conn
    finally:
        conn.close()


@contextmanager
def transaction(conn: sqlite3.Connection):
    """
    Context manager for atomic database transactions.
    Commits if block finishes without exception, otherwise rolls back.
    """
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
