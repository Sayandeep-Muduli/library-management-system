import sqlite3
import pytest


def test_database_initialization_and_fk_enforcement(test_db_conn):
    """
    Test 1: Verify PRAGMA foreign_keys = ON is enforced and blocks invalid foreign key inserts directly.
    """
    cursor = test_db_conn.cursor()
    # Check pragma
    cursor.execute("PRAGMA foreign_keys;")
    assert cursor.fetchone()[0] == 1

    # Attempting to insert a book with non-existent PublisherID and CategoryID must raise IntegrityError
    with pytest.raises(sqlite3.IntegrityError):
        cursor.execute(
            "INSERT INTO Book (Title, PublisherID, CategoryID) VALUES ('Illegal Book', 9999, 9999);"
        )


def test_create_and_list_books(client):
    """
    Test 2: Create a publisher, category, author, and book; verify book listing.
    """
    # 1. Create Publisher
    pub_res = client.post("/api/publishers", json={"PublisherName": "O'Reilly Media"})
    assert pub_res.status_code == 201
    pub_id = pub_res.json()["PublisherID"]

    # 2. Create Category
    cat_res = client.post("/api/categories", json={"CategoryName": "Computer Science"})
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["CategoryID"]

    # 3. Create Author
    auth_res = client.post("/api/authors", json={"AuthorName": "Martin Fowler"})
    assert auth_res.status_code == 201
    auth_id = auth_res.json()["AuthorID"]

    # 4. Create Book
    book_res = client.post(
        "/api/books",
        json={
            "Title": "Refactoring",
            "ISBN": "978-0201485677",
            "Language": "English",
            "PublicationYear": 1999,
            "Edition": "2nd",
            "PublisherID": pub_id,
            "CategoryID": cat_id,
            "author_ids": [auth_id],
            "initial_copies": 2,
        },
    )
    assert book_res.status_code == 201
    book_data = book_res.json()
    assert book_data["Title"] == "Refactoring"
    assert book_data["total_copies"] == 2
    assert book_data["available_copies"] == 2
    assert len(book_data["authors"]) == 1
    assert book_data["authors"][0]["AuthorName"] == "Martin Fowler"

    # 5. List Books
    list_res = client.get("/api/books")
    assert list_res.status_code == 200
    books = list_res.json()
    assert len(books) == 1
    assert books[0]["Title"] == "Refactoring"


def test_multiple_authors_associated_with_one_book(client):
    """
    Test 3: Associating multiple authors with one book (e.g. Pragmatic Programmer by Hunt and Thomas).
    """
    # Create Authors
    a1 = client.post("/api/authors", json={"AuthorName": "Andrew Hunt"}).json()["AuthorID"]
    a2 = client.post("/api/authors", json={"AuthorName": "David Thomas"}).json()["AuthorID"]

    # Create Book with multiple authors
    res = client.post(
        "/api/books",
        json={
            "Title": "The Pragmatic Programmer",
            "ISBN": "978-0201616224",
            "author_ids": [a1, a2],
            "initial_copies": 1,
        },
    )
    assert res.status_code == 201
    data = res.json()
    author_names = {a["AuthorName"] for a in data["authors"]}
    assert "Andrew Hunt" in author_names
    assert "David Thomas" in author_names
    assert len(author_names) == 2


def test_creating_multiple_copies_of_a_book(client):
    """
    Test 4: Creating multiple copies of a book, verifying weak entity (BookID, CopyID).
    """
    book = client.post("/api/books", json={"Title": "Clean Code", "initial_copies": 2}).json()
    book_id = book["BookID"]
    assert book["total_copies"] == 2

    # Add a third copy manually via /api/copies
    copy3 = client.post("/api/copies", json={"BookID": book_id, "Barcode": "CC-CUSTOM-03"}).json()
    assert copy3["BookID"] == book_id
    assert copy3["CopyID"] == 3
    assert copy3["Status"] == "Available"

    # Verify book copies endpoint
    copies_res = client.get(f"/api/copies?book_id={book_id}")
    assert copies_res.status_code == 200
    assert len(copies_res.json()) == 3


def test_rejecting_invalid_foreign_keys(client):
    """
    Test 5: Rejecting invalid foreign keys via the API.
    """
    # Non-existent publisher
    res = client.post("/api/books", json={"Title": "Invalid Book", "PublisherID": 9999})
    assert res.status_code == 400
    assert "Publisher ID 9999 does not exist" in res.json()["detail"]

    # Non-existent category
    res2 = client.post("/api/books", json={"Title": "Invalid Book", "CategoryID": 9999})
    assert res2.status_code == 400
    assert "Category ID 9999 does not exist" in res2.json()["detail"]

    # Non-existent author
    res3 = client.post("/api/books", json={"Title": "Invalid Book", "author_ids": [9999]})
    assert res3.status_code == 400
    assert "Author ID 9999 does not exist" in res3.json()["detail"]
