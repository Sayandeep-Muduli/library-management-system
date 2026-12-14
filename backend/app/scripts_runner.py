import os
from pathlib import Path
from app.database import get_db_path, create_connection
from scripts.init_db import init_database


def ensure_database_initialized():
    """
    Check if the database schema is initialized without wiping existing data.
    """
    db_file = get_db_path()
    # Always run init_database because CREATE TABLE IF NOT EXISTS is idempotent
    init_database(db_file)
