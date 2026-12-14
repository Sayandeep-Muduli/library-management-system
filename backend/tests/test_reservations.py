def test_create_and_cancel_reservation(client):
    """
    Test 10: Creating and cancelling reservations via the Reserves relationship table.
    """
    member = client.post("/api/members", json={"Name": "Rohan Verma", "Email": "rohan@example.com"}).json()
    book = client.post("/api/books", json={"Title": "Designing Data-Intensive Applications"}).json()

    # Create reservation
    res = client.post("/api/reservations", json={"MemberID": member["MemberID"], "BookID": book["BookID"]})
    assert res.status_code == 201
    assert res.json()["MemberName"] == "Rohan Verma"
    assert res.json()["BookTitle"] == "Designing Data-Intensive Applications"

    # List reservations
    list_res = client.get("/api/reservations")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    # Cancel reservation
    del_res = client.delete(f"/api/reservations/{member['MemberID']}/{book['BookID']}")
    assert del_res.status_code == 204

    # Verify reservation is gone
    list_res2 = client.get("/api/reservations")
    assert len(list_res2.json()) == 0


def test_reject_duplicate_reservation(client):
    """
    Test 11: Rejecting duplicate reservations for the same member and book.
    """
    member = client.post("/api/members", json={"Name": "Sneha Iyer"}).json()
    book = client.post("/api/books", json={"Title": "Database System Concepts"}).json()

    # First reservation
    res1 = client.post("/api/reservations", json={"MemberID": member["MemberID"], "BookID": book["BookID"]})
    assert res1.status_code == 201

    # Duplicate reservation attempt
    res2 = client.post("/api/reservations", json={"MemberID": member["MemberID"], "BookID": book["BookID"]})
    assert res2.status_code == 400
    assert "already reserved" in res2.json()["detail"]
