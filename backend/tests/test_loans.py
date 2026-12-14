from datetime import date, timedelta


def setup_library_data(client):
    """Helper to setup initial member, librarian, book, and copy."""
    member = client.post("/api/members", json={"Name": "Aarav Sharma", "Email": "aarav@example.com"}).json()
    librarian = client.post("/api/librarians", json={"Name": "Sunita Deshmukh", "Email": "sunita@library.org"}).json()
    book = client.post("/api/books", json={"Title": "Clean Code", "initial_copies": 2}).json()
    return member["MemberID"], librarian["LibrarianID"], book["BookID"]


def test_issuing_an_available_copy(client):
    """
    Test 6: Issuing an available copy changes its status to Loaned atomically.
    """
    member_id, librarian_id, book_id = setup_library_data(client)
    today = date.today().isoformat()
    due = (date.today() + timedelta(days=14)).isoformat()

    loan_res = client.post(
        "/api/loans",
        json={
            "MemberID": member_id,
            "BookID": book_id,
            "CopyID": 1,
            "LibrarianID": librarian_id,
            "IssueDate": today,
            "DueDate": due,
        },
    )
    assert loan_res.status_code == 201
    loan = loan_res.json()
    assert loan["MemberID"] == member_id
    assert loan["BookID"] == book_id
    assert loan["CopyID"] == 1
    assert loan["is_active"] is True

    # Verify copy status is now Loaned
    copy_res = client.get(f"/api/copies/{book_id}/1")
    assert copy_res.status_code == 200
    assert copy_res.json()["Status"] == "Loaned"


def test_rejecting_issue_already_loaned_copy(client):
    """
    Test 7: Rejecting an attempt to issue an already loaned copy.
    """
    member_id, librarian_id, book_id = setup_library_data(client)
    today = date.today().isoformat()
    due = (date.today() + timedelta(days=14)).isoformat()

    # Issue copy 1 first
    client.post(
        "/api/loans",
        json={
            "MemberID": member_id,
            "BookID": book_id,
            "CopyID": 1,
            "LibrarianID": librarian_id,
            "DueDate": due,
        },
    )

    # Attempt to issue copy 1 again to another member
    member2 = client.post("/api/members", json={"Name": "Priya Patel"}).json()["MemberID"]
    res = client.post(
        "/api/loans",
        json={
            "MemberID": member2,
            "BookID": book_id,
            "CopyID": 1,
            "LibrarianID": librarian_id,
            "DueDate": due,
        },
    )
    assert res.status_code == 400
    assert "already loaned out" in res.json()["detail"]


def test_returning_loan_updates_copy_status(client):
    """
    Test 8: Returning a loan records return date and makes copy Available.
    """
    member_id, librarian_id, book_id = setup_library_data(client)
    due = (date.today() + timedelta(days=14)).isoformat()

    loan = client.post(
        "/api/loans",
        json={
            "MemberID": member_id,
            "BookID": book_id,
            "CopyID": 1,
            "LibrarianID": librarian_id,
            "DueDate": due,
        },
    ).json()

    loan_id = loan["LoanID"]
    ret_res = client.post(f"/api/loans/{loan_id}/return", json={})
    assert ret_res.status_code == 200
    ret_loan = ret_res.json()
    assert ret_loan["ReturnDate"] is not None
    assert ret_loan["is_active"] is False

    # Check copy status restored to Available
    copy = client.get(f"/api/copies/{book_id}/1").json()
    assert copy["Status"] == "Available"

    # Returning an already returned loan must fail
    second_ret = client.post(f"/api/loans/{loan_id}/return", json={})
    assert second_ret.status_code == 400
    assert "already been returned" in second_ret.json()["detail"]


def test_preventing_duplicate_active_loans(client, test_db_conn):
    """
    Test 9: Database partial unique index strictly prevents duplicate active loans.
    """
    member_id, librarian_id, book_id = setup_library_data(client)
    due = (date.today() + timedelta(days=14)).isoformat()

    # Create active loan via API
    client.post(
        "/api/loans",
        json={
            "MemberID": member_id,
            "BookID": book_id,
            "CopyID": 1,
            "LibrarianID": librarian_id,
            "DueDate": due,
        },
    )

    # Try raw SQL insert on same (BookID, CopyID) with ReturnDate IS NULL to test the partial unique index
    import sqlite3
    import pytest

    with pytest.raises(sqlite3.IntegrityError):
        test_db_conn.execute(
            """
            INSERT INTO Loan (IssueDate, DueDate, ReturnDate, MemberID, BookID, CopyID, LibrarianID)
            VALUES ('2026-01-01', '2026-01-15', NULL, ?, ?, ?, ?);
            """,
            (member_id, book_id, 1, librarian_id),
        )


def test_dashboard_statistics(client):
    """
    Test 15: Calculating dashboard statistics correctly from live SQL queries.
    """
    member_id, librarian_id, book_id = setup_library_data(client)
    today = date.today()
    past_due = (today - timedelta(days=3)).isoformat()
    issue_past = (today - timedelta(days=17)).isoformat()

    # Create an overdue loan on copy 1
    overdue_loan = client.post(
        "/api/loans",
        json={
            "MemberID": member_id,
            "BookID": book_id,
            "CopyID": 1,
            "LibrarianID": librarian_id,
            "IssueDate": issue_past,
            "DueDate": past_due,
        },
    ).json()

    # Query dashboard stats
    stats_res = client.get("/api/dashboard/stats")
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_books"] == 1
    assert stats["total_copies"] == 2
    assert stats["available_copies"] == 1
    assert stats["loaned_copies"] == 1
    assert stats["active_loans"] == 1
    assert stats["overdue_loans"] == 1
