import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from app.main import app

def main():
    print("Testing Central FastAPI application against live library.db...")
    client = TestClient(app)

    # 1. Root
    res = client.get("/")
    assert res.status_code == 200, f"Root failed: {res.text}"
    print("[OK] GET /")

    # 2. Dashboard
    res = client.get("/api/dashboard/stats")
    assert res.status_code == 200, f"Dashboard failed: {res.text}"
    stats = res.json()
    print(f"[OK] GET /api/dashboard/stats (Books: {stats['total_books']}, Copies: {stats['total_copies']}, Members: {stats['total_members']}, Active Loans: {stats['active_loans']}, Overdue: {stats['overdue_loans']})")

    # 3. Books
    res = client.get("/api/books")
    assert res.status_code == 200, f"Books failed: {res.text}"
    books = res.json()
    print(f"[OK] GET /api/books ({len(books)} books catalogued)")

    # 4. Authors
    res = client.get("/api/authors")
    assert res.status_code == 200, f"Authors failed: {res.text}"
    print(f"[OK] GET /api/authors ({len(res.json())} authors)")

    # 5. Publishers
    res = client.get("/api/publishers")
    assert res.status_code == 200, f"Publishers failed: {res.text}"
    print(f"[OK] GET /api/publishers ({len(res.json())} publishers)")

    # 6. Categories
    res = client.get("/api/categories")
    assert res.status_code == 200, f"Categories failed: {res.text}"
    print(f"[OK] GET /api/categories ({len(res.json())} categories)")

    # 7. Physical Copies
    res = client.get("/api/copies")
    assert res.status_code == 200, f"Copies failed: {res.text}"
    print(f"[OK] GET /api/copies ({len(res.json())} copies)")

    # 8. Members
    res = client.get("/api/members")
    assert res.status_code == 200, f"Members failed: {res.text}"
    print(f"[OK] GET /api/members ({len(res.json())} members)")

    # 9. Librarians
    res = client.get("/api/librarians")
    assert res.status_code == 200, f"Librarians failed: {res.text}"
    print(f"[OK] GET /api/librarians ({len(res.json())} librarians)")

    # 10. Loans
    res = client.get("/api/loans")
    assert res.status_code == 200, f"Loans failed: {res.text}"
    print(f"[OK] GET /api/loans ({len(res.json())} loans)")

    # 11. Reservations
    res = client.get("/api/reservations")
    assert res.status_code == 200, f"Reservations failed: {res.text}"
    print(f"[OK] GET /api/reservations ({len(res.json())} reservations)")

    # 12. Fines
    res = client.get("/api/fines")
    assert res.status_code == 200, f"Fines failed: {res.text}"
    print(f"[OK] GET /api/fines ({len(res.json())} fines)")

    print("\nALL BACKEND ENDPOINTS AND DATABASE ACCESS VERIFIED SUCCESSFULLY!")

if __name__ == "__main__":
    main()
