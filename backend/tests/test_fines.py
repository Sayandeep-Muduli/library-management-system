from datetime import date, timedelta


def test_fines_lifecycle(client):
    """
    Tests 12, 13, 14: Creating a fine, rejecting duplicate fines for a loan, and recording payment.
    """
    member = client.post("/api/members", json={"Name": "Ananya Reddy"}).json()
    librarian = client.post("/api/librarians", json={"Name": "Rajesh Kulkarni"}).json()
    book = client.post("/api/books", json={"Title": "Operating Systems", "initial_copies": 1}).json()

    loan = client.post(
        "/api/loans",
        json={
            "MemberID": member["MemberID"],
            "BookID": book["BookID"],
            "CopyID": 1,
            "LibrarianID": librarian["LibrarianID"],
            "DueDate": (date.today() + timedelta(days=7)).isoformat(),
        },
    ).json()
    loan_id = loan["LoanID"]

    # 12. Create a fine
    fine_res = client.post("/api/fines", json={"LoanID": loan_id, "Amount": 75.50})
    assert fine_res.status_code == 201
    fine = fine_res.json()
    assert fine["Amount"] == 75.50
    assert fine["is_paid"] is False
    assert fine["PaymentDate"] is None
    fine_id = fine["FineID"]

    # 13. Reject duplicate fines for the same loan
    dup_fine = client.post("/api/fines", json={"LoanID": loan_id, "Amount": 50.00})
    assert dup_fine.status_code == 400
    assert "already been recorded" in dup_fine.json()["detail"]

    # 14. Record fine payment
    pay_res = client.post(f"/api/fines/{fine_id}/pay", json={})
    assert pay_res.status_code == 200
    paid_fine = pay_res.json()
    assert paid_fine["is_paid"] is True
    assert paid_fine["PaymentDate"] is not None

    # Paying an already paid fine must fail
    second_pay = client.post(f"/api/fines/{fine_id}/pay", json={})
    assert second_pay.status_code == 400
    assert "already paid" in second_pay.json()["detail"]
