import os
import sys
import tempfile
from pathlib import Path
from typing import Generator
import pytest
from fastapi.testclient import TestClient

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.database import create_connection, get_db
from app.main import app
from scripts.init_db import init_database


@pytest.fixture(scope="function")
def test_db_path(tmp_path) -> str:
    """Create a temporary SQLite database file for testing."""
    db_file = tmp_path / "test_library.db"
    db_str = str(db_file)
    init_database(db_str)
    return db_str


@pytest.fixture(scope="function")
def test_db_conn(test_db_path: str):
    """Provide a connection to the temporary database."""
    conn = create_connection(test_db_path)
    try:
        yield conn
    finally:
        conn.close()


@pytest.fixture(scope="function")
def client(test_db_path: str) -> Generator[TestClient, None, None]:
    """Test client using the temporary database."""
    def override_get_db():
        conn = create_connection(test_db_path)
        try:
            yield conn
        finally:
            conn.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
