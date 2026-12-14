import os
import sys
import sqlite3
from pathlib import Path

# Add backend directory to path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.database import get_db_path, create_connection


def format_table(headers, rows):
    """Formats rows into a neat terminal table."""
    if not rows:
        return "No records found.\n"
    
    col_widths = [len(str(h)) for h in headers]
    for row in rows:
        for i, val in enumerate(row):
            col_widths[i] = max(col_widths[i], len(str(val) if val is not None else "NULL"))
    
    # Border & format
    fmt = " | ".join(f"{{:<{w}}}" for w in col_widths)
    separator = "-+-".join("-" * w for w in col_widths)
    
    out = []
    out.append(fmt.format(*headers))
    out.append(separator)
    for row in rows:
        formatted_row = [("NULL" if v is None else str(v)) for v in row]
        out.append(fmt.format(*formatted_row))
    return "\n".join(out) + "\n"


def show_summary(conn: sqlite3.Connection):
    """Displays all tables and current row counts."""
    cursor = conn.cursor()
    cursor.execute("""
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name NOT LIKE 'sqlite_%'
        ORDER BY name;
    """)
    tables = [r[0] for r in cursor.fetchall()]
    
    print("\n" + "=" * 50)
    print("      DATABASE SUMMARY: library.db")
    print("=" * 50)
    
    rows = []
    for table in tables:
        count = conn.execute(f"SELECT COUNT(*) FROM {table};").fetchone()[0]
        rows.append([table, count])
    
    print(format_table(["Table Name", "Total Records"], rows))


def inspect_table_or_query(conn: sqlite3.Connection, target: str):
    """Dumps a specific table or executes custom SQL query."""
    cursor = conn.cursor()
    cleaned = target.strip()
    
    # Check if target is a raw query
    if cleaned.upper().startswith("SELECT") or cleaned.upper().startswith("PRAGMA"):
        query = cleaned
    else:
        # Assume it's a table name
        query = f"SELECT * FROM {cleaned} ORDER BY 1 DESC LIMIT 25;"
    
    try:
        cursor.execute(query)
        headers = [desc[0] for desc in cursor.description] if cursor.description else []
        rows = cursor.fetchall()
        print(f"\nResults for: {query}\n")
        print(format_table(headers, rows))
    except Exception as e:
        print(f"Error executing query: {e}\n")


def interactive_mode(conn: sqlite3.Connection):
    """Interactive CLI menu for database querying."""
    show_summary(conn)
    print("Options:")
    print("  - Type a table name (e.g., 'Book', 'Loan', 'Book_Copy', 'Fine') to view rows.")
    print("  - Type any SQL query (e.g., 'SELECT * FROM Loan WHERE ReturnDate IS NULL;').")
    print("  - Type 'summary' to refresh table counts.")
    print("  - Type 'exit' or 'quit' to quit.")
    print("-" * 50)

    while True:
        try:
            choice = input("library.db > ").strip()
            if not choice:
                continue
            if choice.lower() in ("exit", "quit", "q"):
                print("Exiting inspector.")
                break
            if choice.lower() == "summary":
                show_summary(conn)
            else:
                inspect_table_or_query(conn, choice)
        except (KeyboardInterrupt, EOFError):
            print("\nExiting.")
            break


def main():
    db_file = get_db_path()
    if not os.path.exists(db_file):
        print(f"Database file not found at: {db_file}")
        sys.exit(1)

    conn = create_connection(db_file)
    try:
        if len(sys.argv) > 1:
            arg = " ".join(sys.argv[1:])
            if arg.lower() == "summary":
                show_summary(conn)
            else:
                inspect_table_or_query(conn, arg)
        else:
            interactive_mode(conn)
    finally:
        conn.close()


if __name__ == "__main__":
    main()
