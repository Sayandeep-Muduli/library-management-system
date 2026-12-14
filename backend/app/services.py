import sqlite3
from datetime import date
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.schemas import (
    AuthorCreate,
    AuthorUpdate,
    PublisherCreate,
    PublisherUpdate,
    CategoryCreate,
    CategoryUpdate,
    BookCreate,
    BookUpdate,
    CopyCreate,
    CopyStatus,
    MemberCreate,
    MemberUpdate,
    LibrarianCreate,
    LibrarianUpdate,
    LoanCreate,
    ReservationCreate,
    FineCreate,
)


def _row_to_dict(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    if row is None:
        return None
    return dict(row)


def _rows_to_dicts(rows: List[sqlite3.Row]) -> List[Dict[str, Any]]:
    return [dict(row) for row in rows]


# =========================================================================
# AUTHORS SERVICE
# =========================================================================
def get_authors(conn: sqlite3.Connection, search: Optional[str] = None) -> List[Dict[str, Any]]:
    query = """
        SELECT a.AuthorID, a.AuthorName, a.Phone, a.DateOfBirth,
               COUNT(ba.BookID) AS book_count
        FROM Author a
        LEFT JOIN Book_Author ba ON a.AuthorID = ba.AuthorID
    """
    params: List[Any] = []
    if search:
        query += " WHERE a.AuthorName LIKE ? OR a.Phone LIKE ?"
        params.extend([f"%{search}%", f"%{search}%"])
    query += " GROUP BY a.AuthorID ORDER BY a.AuthorName ASC"
    cursor = conn.execute(query, params)
    return _rows_to_dicts(cursor.fetchall())


def get_author_by_id(conn: sqlite3.Connection, author_id: int) -> Dict[str, Any]:
    cursor = conn.execute(
        """
        SELECT a.AuthorID, a.AuthorName, a.Phone, a.DateOfBirth,
               COUNT(ba.BookID) AS book_count
        FROM Author a
        LEFT JOIN Book_Author ba ON a.AuthorID = ba.AuthorID
        WHERE a.AuthorID = ?
        GROUP BY a.AuthorID
        """,
        (author_id,),
    )
    author = _row_to_dict(cursor.fetchone())
    if not author:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Author {author_id} not found")

    # Fetch books written by this author
    b_cursor = conn.execute(
        """
        SELECT b.BookID, b.Title, b.ISBN, b.PublicationYear
        FROM Book b
        JOIN Book_Author ba ON b.BookID = ba.BookID
        WHERE ba.AuthorID = ?
        ORDER BY b.Title ASC
        """,
        (author_id,),
    )
    author["books"] = _rows_to_dicts(b_cursor.fetchall())
    return author


def create_author(conn: sqlite3.Connection, data: AuthorCreate) -> Dict[str, Any]:
    cursor = conn.execute(
        "INSERT INTO Author (AuthorName, Phone, DateOfBirth) VALUES (?, ?, ?);",
        (data.AuthorName.strip(), data.Phone, data.DateOfBirth),
    )
    conn.commit()
    return get_author_by_id(conn, cursor.lastrowid)


def update_author(conn: sqlite3.Connection, author_id: int, data: AuthorUpdate) -> Dict[str, Any]:
    # Check exists
    get_author_by_id(conn, author_id)
    conn.execute(
        "UPDATE Author SET AuthorName = ?, Phone = ?, DateOfBirth = ? WHERE AuthorID = ?;",
        (data.AuthorName.strip(), data.Phone, data.DateOfBirth, author_id),
    )
    conn.commit()
    return get_author_by_id(conn, author_id)


def delete_author(conn: sqlite3.Connection, author_id: int) -> None:
    get_author_by_id(conn, author_id)
    # Check if author is linked to books
    cursor = conn.execute("SELECT COUNT(*) AS count FROM Book_Author WHERE AuthorID = ?;", (author_id,))
    if cursor.fetchone()["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete author who has associated books in the library catalogue.",
        )
    conn.execute("DELETE FROM Author WHERE AuthorID = ?;", (author_id,))
    conn.commit()


# =========================================================================
# PUBLISHERS SERVICE
# =========================================================================
def get_publishers(conn: sqlite3.Connection, search: Optional[str] = None) -> List[Dict[str, Any]]:
    query = """
        SELECT p.PublisherID, p.PublisherName, p.Address, p.Phone, p.Email,
               COUNT(b.BookID) AS book_count
        FROM Publisher p
        LEFT JOIN Book b ON p.PublisherID = b.PublisherID
    """
    params: List[Any] = []
    if search:
        query += " WHERE p.PublisherName LIKE ? OR p.Email LIKE ?"
        params.extend([f"%{search}%", f"%{search}%"])
    query += " GROUP BY p.PublisherID ORDER BY p.PublisherName ASC"
    cursor = conn.execute(query, params)
    return _rows_to_dicts(cursor.fetchall())


def get_publisher_by_id(conn: sqlite3.Connection, publisher_id: int) -> Dict[str, Any]:
    cursor = conn.execute(
        """
        SELECT p.PublisherID, p.PublisherName, p.Address, p.Phone, p.Email,
               COUNT(b.BookID) AS book_count
        FROM Publisher p
        LEFT JOIN Book b ON p.PublisherID = b.PublisherID
        WHERE p.PublisherID = ?
        GROUP BY p.PublisherID
        """,
        (publisher_id,),
    )
    publisher = _row_to_dict(cursor.fetchone())
    if not publisher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Publisher {publisher_id} not found")

    b_cursor = conn.execute(
        "SELECT BookID, Title, ISBN, PublicationYear FROM Book WHERE PublisherID = ? ORDER BY Title ASC;",
        (publisher_id,),
    )
    publisher["books"] = _rows_to_dicts(b_cursor.fetchall())
    return publisher


def create_publisher(conn: sqlite3.Connection, data: PublisherCreate) -> Dict[str, Any]:
    cursor = conn.execute(
        "INSERT INTO Publisher (PublisherName, Address, Phone, Email) VALUES (?, ?, ?, ?);",
        (data.PublisherName.strip(), data.Address, data.Phone, data.Email),
    )
    conn.commit()
    return get_publisher_by_id(conn, cursor.lastrowid)


def update_publisher(conn: sqlite3.Connection, publisher_id: int, data: PublisherUpdate) -> Dict[str, Any]:
    get_publisher_by_id(conn, publisher_id)
    conn.execute(
        "UPDATE Publisher SET PublisherName = ?, Address = ?, Phone = ?, Email = ? WHERE PublisherID = ?;",
        (data.PublisherName.strip(), data.Address, data.Phone, data.Email, publisher_id),
    )
    conn.commit()
    return get_publisher_by_id(conn, publisher_id)


def delete_publisher(conn: sqlite3.Connection, publisher_id: int) -> None:
    get_publisher_by_id(conn, publisher_id)
    cursor = conn.execute("SELECT COUNT(*) AS count FROM Book WHERE PublisherID = ?;", (publisher_id,))
    if cursor.fetchone()["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete publisher with published books in the library.",
        )
    conn.execute("DELETE FROM Publisher WHERE PublisherID = ?;", (publisher_id,))
    conn.commit()


# =========================================================================
# CATEGORIES SERVICE
# =========================================================================
def get_categories(conn: sqlite3.Connection, search: Optional[str] = None) -> List[Dict[str, Any]]:
    query = """
        SELECT c.CategoryID, c.CategoryName, c.Description,
               COUNT(b.BookID) AS book_count
        FROM Category c
        LEFT JOIN Book b ON c.CategoryID = b.CategoryID
    """
    params: List[Any] = []
    if search:
        query += " WHERE c.CategoryName LIKE ? OR c.Description LIKE ?"
        params.extend([f"%{search}%", f"%{search}%"])
    query += " GROUP BY c.CategoryID ORDER BY c.CategoryName ASC"
    cursor = conn.execute(query, params)
    return _rows_to_dicts(cursor.fetchall())


def get_category_by_id(conn: sqlite3.Connection, category_id: int) -> Dict[str, Any]:
    cursor = conn.execute(
        """
        SELECT c.CategoryID, c.CategoryName, c.Description,
               COUNT(b.BookID) AS book_count
        FROM Category c
        LEFT JOIN Book b ON c.CategoryID = b.CategoryID
        WHERE c.CategoryID = ?
        GROUP BY c.CategoryID
        """,
        (category_id,),
    )
    category = _row_to_dict(cursor.fetchone())
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Category {category_id} not found")

    b_cursor = conn.execute(
        "SELECT BookID, Title, ISBN, PublicationYear FROM Book WHERE CategoryID = ? ORDER BY Title ASC;",
        (category_id,),
    )
    category["books"] = _rows_to_dicts(b_cursor.fetchall())
    return category


def create_category(conn: sqlite3.Connection, data: CategoryCreate) -> Dict[str, Any]:
    # Check unique CategoryName
    existing = conn.execute("SELECT CategoryID FROM Category WHERE CategoryName = ?;", (data.CategoryName.strip(),)).fetchone()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Category '{data.CategoryName}' already exists")

    cursor = conn.execute(
        "INSERT INTO Category (CategoryName, Description) VALUES (?, ?);",
        (data.CategoryName.strip(), data.Description),
    )
    conn.commit()
    return get_category_by_id(conn, cursor.lastrowid)


def update_category(conn: sqlite3.Connection, category_id: int, data: CategoryCreate) -> Dict[str, Any]:
    get_category_by_id(conn, category_id)
    # Check name duplicate on other category
    dup = conn.execute(
        "SELECT CategoryID FROM Category WHERE CategoryName = ? AND CategoryID != ?;",
        (data.CategoryName.strip(), category_id),
    ).fetchone()
    if dup:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Category '{data.CategoryName}' already exists")

    conn.execute(
        "UPDATE Category SET CategoryName = ?, Description = ? WHERE CategoryID = ?;",
        (data.CategoryName.strip(), data.Description, category_id),
    )
    conn.commit()
    return get_category_by_id(conn, category_id)


def delete_category(conn: sqlite3.Connection, category_id: int) -> None:
    get_category_by_id(conn, category_id)
    cursor = conn.execute("SELECT COUNT(*) AS count FROM Book WHERE CategoryID = ?;", (category_id,))
    if cursor.fetchone()["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category containing books in the library.",
        )
    conn.execute("DELETE FROM Category WHERE CategoryID = ?;", (category_id,))
    conn.commit()


# =========================================================================
# BOOKS SERVICE
# =========================================================================
def get_books(
    conn: sqlite3.Connection,
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    available_only: bool = False,
) -> List[Dict[str, Any]]:
    query = """
        SELECT b.BookID, b.Title, b.ISBN, b.Language, b.PublicationYear, b.Edition,
               b.PublisherID, p.PublisherName,
               b.CategoryID, c.CategoryName,
               COUNT(bc.CopyID) AS total_copies,
               SUM(CASE WHEN bc.Status = 'Available' THEN 1 ELSE 0 END) AS available_copies
        FROM Book b
        LEFT JOIN Publisher p ON b.PublisherID = p.PublisherID
        LEFT JOIN Category c ON b.CategoryID = c.CategoryID
        LEFT JOIN Book_Copy bc ON b.BookID = bc.BookID
    """
    where_clauses: List[str] = []
    params: List[Any] = []

    if category_id:
        where_clauses.append("b.CategoryID = ?")
        params.append(category_id)

    if search:
        search_pattern = f"%{search}%"
        where_clauses.append("""
            (b.Title LIKE ? OR b.ISBN LIKE ? OR b.BookID IN (
                SELECT ba.BookID FROM Book_Author ba
                JOIN Author a ON ba.AuthorID = a.AuthorID
                WHERE a.AuthorName LIKE ?
            ))
        """)
        params.extend([search_pattern, search_pattern, search_pattern])

    if where_clauses:
        query += " WHERE " + " AND ".join(where_clauses)

    query += " GROUP BY b.BookID"

    if available_only:
        query += " HAVING available_copies > 0"

    query += " ORDER BY b.BookID DESC"

    cursor = conn.execute(query, params)
    books = _rows_to_dicts(cursor.fetchall())

    # Attach authors for each book
    for book in books:
        book["available_copies"] = book["available_copies"] or 0
        a_cursor = conn.execute(
            """
            SELECT a.AuthorID, a.AuthorName
            FROM Author a
            JOIN Book_Author ba ON a.AuthorID = ba.AuthorID
            WHERE ba.BookID = ?
            ORDER BY a.AuthorName ASC
            """,
            (book["BookID"],),
        )
        book["authors"] = _rows_to_dicts(a_cursor.fetchall())

    return books


def get_book_by_id(conn: sqlite3.Connection, book_id: int) -> Dict[str, Any]:
    cursor = conn.execute(
        """
        SELECT b.BookID, b.Title, b.ISBN, b.Language, b.PublicationYear, b.Edition,
               b.PublisherID, p.PublisherName,
               b.CategoryID, c.CategoryName,
               COUNT(bc.CopyID) AS total_copies,
               SUM(CASE WHEN bc.Status = 'Available' THEN 1 ELSE 0 END) AS available_copies
        FROM Book b
        LEFT JOIN Publisher p ON b.PublisherID = p.PublisherID
        LEFT JOIN Category c ON b.CategoryID = c.CategoryID
        LEFT JOIN Book_Copy bc ON b.BookID = bc.BookID
        WHERE b.BookID = ?
        GROUP BY b.BookID
        """,
        (book_id,),
    )
    book = _row_to_dict(cursor.fetchone())
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Book {book_id} not found")

    book["available_copies"] = book["available_copies"] or 0

    # Authors
    a_cursor = conn.execute(
        """
        SELECT a.AuthorID, a.AuthorName
        FROM Author a
        JOIN Book_Author ba ON a.AuthorID = ba.AuthorID
        WHERE ba.BookID = ?
        ORDER BY a.AuthorName ASC
        """,
        (book_id,),
    )
    book["authors"] = _rows_to_dicts(a_cursor.fetchall())

    # Copies
    c_cursor = conn.execute(
        """
        SELECT bc.BookID, bc.CopyID, bc.Barcode, bc.Status, b.Title AS BookTitle, b.ISBN
        FROM Book_Copy bc
        JOIN Book b ON bc.BookID = b.BookID
        WHERE bc.BookID = ?
        ORDER BY bc.CopyID ASC
        """,
        (book_id,),
    )
    book["copies"] = _rows_to_dicts(c_cursor.fetchall())

    # Active reservations count
    r_cursor = conn.execute("SELECT COUNT(*) AS count FROM Reserves WHERE BookID = ?;", (book_id,))
    book["reservation_count"] = r_cursor.fetchone()["count"]

    return book


def create_book(conn: sqlite3.Connection, data: BookCreate) -> Dict[str, Any]:
    # Check ISBN uniqueness if provided
    if data.ISBN and data.ISBN.strip():
        dup = conn.execute("SELECT BookID FROM Book WHERE ISBN = ?;", (data.ISBN.strip(),)).fetchone()
        if dup:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Book with ISBN '{data.ISBN}' already exists")

    # Validate foreign keys if provided
    if data.PublisherID:
        pub = conn.execute("SELECT PublisherID FROM Publisher WHERE PublisherID = ?;", (data.PublisherID,)).fetchone()
        if not pub:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Publisher ID {data.PublisherID} does not exist")

    if data.CategoryID:
        cat = conn.execute("SELECT CategoryID FROM Category WHERE CategoryID = ?;", (data.CategoryID,)).fetchone()
        if not cat:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Category ID {data.CategoryID} does not exist")

    # Validate author IDs
    for aid in data.author_ids:
        auth = conn.execute("SELECT AuthorID FROM Author WHERE AuthorID = ?;", (aid,)).fetchone()
        if not auth:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Author ID {aid} does not exist")

    # Atomic transaction
    try:
        cursor = conn.execute(
            """
            INSERT INTO Book (Title, ISBN, Language, PublicationYear, Edition, PublisherID, CategoryID)
            VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (
                data.Title.strip(),
                data.ISBN.strip() if data.ISBN else None,
                data.Language,
                data.PublicationYear,
                data.Edition,
                data.PublisherID,
                data.CategoryID,
            ),
        )
        book_id = cursor.lastrowid

        # Insert authors into Book_Author
        for aid in set(data.author_ids):
            conn.execute("INSERT INTO Book_Author (AuthorID, BookID) VALUES (?, ?);", (aid, book_id))

        # Create initial copies if requested
        for i in range(1, data.initial_copies + 1):
            barcode = f"BC-{book_id:04d}-{i:02d}"
            conn.execute(
                "INSERT INTO Book_Copy (BookID, CopyID, Barcode, Status) VALUES (?, ?, ?, 'Available');",
                (book_id, i, barcode),
            )

        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to create book: {str(e)}")

    return get_book_by_id(conn, book_id)


def update_book(conn: sqlite3.Connection, book_id: int, data: BookUpdate) -> Dict[str, Any]:
    get_book_by_id(conn, book_id)

    # Check ISBN uniqueness
    if data.ISBN and data.ISBN.strip():
        dup = conn.execute("SELECT BookID FROM Book WHERE ISBN = ? AND BookID != ?;", (data.ISBN.strip(), book_id)).fetchone()
        if dup:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"ISBN '{data.ISBN}' is already in use by another book")

    # Validate Publisher & Category
    if data.PublisherID:
        pub = conn.execute("SELECT PublisherID FROM Publisher WHERE PublisherID = ?;", (data.PublisherID,)).fetchone()
        if not pub:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Publisher ID {data.PublisherID} does not exist")

    if data.CategoryID:
        cat = conn.execute("SELECT CategoryID FROM Category WHERE CategoryID = ?;", (data.CategoryID,)).fetchone()
        if not cat:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Category ID {data.CategoryID} does not exist")

    try:
        conn.execute(
            """
            UPDATE Book
            SET Title = ?, ISBN = ?, Language = ?, PublicationYear = ?, Edition = ?, PublisherID = ?, CategoryID = ?
            WHERE BookID = ?;
            """,
            (
                data.Title.strip(),
                data.ISBN.strip() if data.ISBN else None,
                data.Language,
                data.PublicationYear,
                data.Edition,
                data.PublisherID,
                data.CategoryID,
                book_id,
            ),
        )

        # Update authors if provided
        if data.author_ids is not None:
            # Validate all author IDs
            for aid in data.author_ids:
                if not conn.execute("SELECT AuthorID FROM Author WHERE AuthorID = ?;", (aid,)).fetchone():
                    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Author ID {aid} not found")
            conn.execute("DELETE FROM Book_Author WHERE BookID = ?;", (book_id,))
            for aid in set(data.author_ids):
                conn.execute("INSERT INTO Book_Author (AuthorID, BookID) VALUES (?, ?);", (aid, book_id))

        conn.commit()
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to update book: {str(e)}")

    return get_book_by_id(conn, book_id)


def delete_book(conn: sqlite3.Connection, book_id: int) -> None:
    get_book_by_id(conn, book_id)

    # Check for active or historical loans on this book
    loan_cursor = conn.execute("SELECT COUNT(*) AS count FROM Loan WHERE BookID = ?;", (book_id,))
    if loan_cursor.fetchone()["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete book because active or historical loan records exist for its physical copies.",
        )

    # Check for reservations
    res_cursor = conn.execute("SELECT COUNT(*) AS count FROM Reserves WHERE BookID = ?;", (book_id,))
    if res_cursor.fetchone()["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete book because active member reservations exist for it.",
        )

    try:
        # Delete physical copies first, then authors, then book
        conn.execute("DELETE FROM Book_Copy WHERE BookID = ?;", (book_id,))
        conn.execute("DELETE FROM Book_Author WHERE BookID = ?;", (book_id,))
        conn.execute("DELETE FROM Book WHERE BookID = ?;", (book_id,))
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to delete book: {str(e)}")


# =========================================================================
# PHYSICAL COPIES SERVICE
# =========================================================================
def get_copies(
    conn: sqlite3.Connection,
    book_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    barcode: Optional[str] = None,
) -> List[Dict[str, Any]]:
    query = """
        SELECT bc.BookID, bc.CopyID, bc.Barcode, bc.Status,
               b.Title AS BookTitle, b.ISBN
        FROM Book_Copy bc
        JOIN Book b ON bc.BookID = b.BookID
    """
    where_clauses: List[str] = []
    params: List[Any] = []

    if book_id:
        where_clauses.append("bc.BookID = ?")
        params.append(book_id)

    if status_filter:
        where_clauses.append("bc.Status = ?")
        params.append(status_filter)

    if barcode:
        where_clauses.append("bc.Barcode LIKE ?")
        params.append(f"%{barcode}%")

    if where_clauses:
        query += " WHERE " + " AND ".join(where_clauses)

    query += " ORDER BY bc.BookID ASC, bc.CopyID ASC"
    cursor = conn.execute(query, params)
    return _rows_to_dicts(cursor.fetchall())


def get_copy_by_id(conn: sqlite3.Connection, book_id: int, copy_id: int) -> Dict[str, Any]:
    cursor = conn.execute(
        """
        SELECT bc.BookID, bc.CopyID, bc.Barcode, bc.Status,
               b.Title AS BookTitle, b.ISBN
        FROM Book_Copy bc
        JOIN Book b ON bc.BookID = b.BookID
        WHERE bc.BookID = ? AND bc.CopyID = ?
        """,
        (book_id, copy_id),
    )
    copy = _row_to_dict(cursor.fetchone())
    if not copy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Copy {copy_id} of Book {book_id} not found",
        )
    return copy


def create_copy(conn: sqlite3.Connection, data: CopyCreate) -> Dict[str, Any]:
    # Validate book exists
    book = conn.execute("SELECT BookID FROM Book WHERE BookID = ?;", (data.BookID,)).fetchone()
    if not book:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Book ID {data.BookID} does not exist")

    # Generate sequential CopyID within book weak entity
    cursor = conn.execute("SELECT COALESCE(MAX(CopyID), 0) + 1 AS next_id FROM Book_Copy WHERE BookID = ?;", (data.BookID,))
    next_copy_id = cursor.fetchone()["next_id"]

    # Barcode check
    barcode = data.Barcode.strip() if data.Barcode else f"BC-{data.BookID:04d}-{next_copy_id:02d}"
    dup_barcode = conn.execute("SELECT BookID, CopyID FROM Book_Copy WHERE Barcode = ?;", (barcode,)).fetchone()
    if dup_barcode:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Barcode '{barcode}' is already assigned")

    conn.execute(
        "INSERT INTO Book_Copy (BookID, CopyID, Barcode, Status) VALUES (?, ?, ?, ?);",
        (data.BookID, next_copy_id, barcode, data.Status),
    )
    conn.commit()
    return get_copy_by_id(conn, data.BookID, next_copy_id)


def update_copy_status(conn: sqlite3.Connection, book_id: int, copy_id: int, new_status: CopyStatus) -> Dict[str, Any]:
    copy = get_copy_by_id(conn, book_id, copy_id)

    # Check if active loan exists
    active_loan = conn.execute(
        "SELECT LoanID FROM Loan WHERE BookID = ? AND CopyID = ? AND ReturnDate IS NULL;",
        (book_id, copy_id),
    ).fetchone()

    if active_loan:
        if new_status == "Available":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot manually mark a copy as Available while an active loan is ongoing. Process return via Loans.",
            )
        if new_status == "Maintenance":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot move a currently loaned copy to Maintenance without resolving the active loan.",
            )

    if new_status == "Loaned" and not active_loan:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="To mark a copy as Loaned, please issue a loan through the Loan service.",
        )

    conn.execute(
        "UPDATE Book_Copy SET Status = ? WHERE BookID = ? AND CopyID = ?;",
        (new_status, book_id, copy_id),
    )
    conn.commit()
    return get_copy_by_id(conn, book_id, copy_id)


def delete_copy(conn: sqlite3.Connection, book_id: int, copy_id: int) -> None:
    get_copy_by_id(conn, book_id, copy_id)

    # Check if copy has any active loan
    active_loan = conn.execute(
        "SELECT LoanID FROM Loan WHERE BookID = ? AND CopyID = ? AND ReturnDate IS NULL;",
        (book_id, copy_id),
    ).fetchone()
    if active_loan:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete physical copy with an active loan.",
        )

    # Check if copy is referenced by historical loans (preserve audit trail)
    hist_loan = conn.execute(
        "SELECT COUNT(*) AS count FROM Loan WHERE BookID = ? AND CopyID = ?;",
        (book_id, copy_id),
    ).fetchone()
    if hist_loan["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete physical copy because historical loan records depend on it.",
        )

    conn.execute("DELETE FROM Book_Copy WHERE BookID = ? AND CopyID = ?;", (book_id, copy_id))
    conn.commit()


# =========================================================================
# MEMBERS SERVICE
# =========================================================================
def get_members(conn: sqlite3.Connection, search: Optional[str] = None) -> List[Dict[str, Any]]:
    today = date.today().isoformat()
    query = """
        SELECT m.MemberID, m.Name, m.Email, m.Phone, m.Address,
               COUNT(DISTINCT CASE WHEN l.ReturnDate IS NULL THEN l.LoanID END) AS active_loans_count,
               COALESCE(SUM(CASE WHEN f.PaymentDate IS NULL THEN f.Amount ELSE 0 END), 0) AS unpaid_fines_amount
        FROM Member m
        LEFT JOIN Loan l ON m.MemberID = l.MemberID
        LEFT JOIN Fine f ON l.LoanID = f.LoanID
    """
    params: List[Any] = []
    if search:
        query += " WHERE m.Name LIKE ? OR m.Email LIKE ? OR m.Phone LIKE ?"
        params.extend([f"%{search}%", f"%{search}%", f"%{search}%"])

    query += " GROUP BY m.MemberID ORDER BY m.Name ASC"
    cursor = conn.execute(query, params)
    return _rows_to_dicts(cursor.fetchall())


def get_member_by_id(conn: sqlite3.Connection, member_id: int) -> Dict[str, Any]:
    today = date.today().isoformat()
    cursor = conn.execute(
        """
        SELECT m.MemberID, m.Name, m.Email, m.Phone, m.Address,
               COUNT(DISTINCT CASE WHEN l.ReturnDate IS NULL THEN l.LoanID END) AS active_loans_count,
               COALESCE(SUM(CASE WHEN f.PaymentDate IS NULL THEN f.Amount ELSE 0 END), 0) AS unpaid_fines_amount
        FROM Member m
        LEFT JOIN Loan l ON m.MemberID = l.MemberID
        LEFT JOIN Fine f ON l.LoanID = f.LoanID
        WHERE m.MemberID = ?
        GROUP BY m.MemberID
        """,
        (member_id,),
    )
    member = _row_to_dict(cursor.fetchone())
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Member {member_id} not found")

    # Loans
    loan_cursor = conn.execute(
        """
        SELECT l.LoanID, l.IssueDate, l.DueDate, l.ReturnDate,
               l.MemberID, m.Name AS MemberName,
               l.BookID, b.Title AS BookTitle,
               l.CopyID, bc.Barcode,
               l.LibrarianID, lib.Name AS LibrarianName,
               f.Amount AS fine_amount,
               (f.PaymentDate IS NOT NULL) AS fine_paid
        FROM Loan l
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
        JOIN Book_Copy bc ON l.BookID = bc.BookID AND l.CopyID = bc.CopyID
        JOIN Librarian lib ON l.LibrarianID = lib.LibrarianID
        LEFT JOIN Fine f ON l.LoanID = f.LoanID
        WHERE l.MemberID = ?
        ORDER BY l.LoanID DESC
        """,
        (member_id,),
    )
    all_loans = _rows_to_dicts(loan_cursor.fetchall())
    for loan in all_loans:
        loan["is_active"] = loan["ReturnDate"] is None
        loan["is_overdue"] = loan["is_active"] and (loan["DueDate"] < today)

    member["active_loans"] = [l for l in all_loans if l["is_active"]]
    member["loan_history"] = [l for l in all_loans if not l["is_active"]]

    # Reservations
    res_cursor = conn.execute(
        """
        SELECT r.MemberID, m.Name AS MemberName, m.Email AS MemberEmail,
               r.BookID, b.Title AS BookTitle, b.ISBN
        FROM Reserves r
        JOIN Member m ON r.MemberID = m.MemberID
        JOIN Book b ON r.BookID = b.BookID
        WHERE r.MemberID = ?
        ORDER BY b.Title ASC
        """,
        (member_id,),
    )
    member["reservations"] = _rows_to_dicts(res_cursor.fetchall())

    # Unpaid fines
    fines_cursor = conn.execute(
        """
        SELECT f.FineID, f.Amount, f.FineDate, f.PaymentDate, f.LoanID,
               m.MemberID, m.Name AS MemberName,
               b.BookID, b.Title AS BookTitle,
               l.CopyID, l.DueDate, l.ReturnDate
        FROM Fine f
        JOIN Loan l ON f.LoanID = l.LoanID
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
        WHERE m.MemberID = ? AND f.PaymentDate IS NULL
        ORDER BY f.FineDate DESC
        """,
        (member_id,),
    )
    unpaid = _rows_to_dicts(fines_cursor.fetchall())
    for f in unpaid:
        f["is_paid"] = False
    member["unpaid_fines"] = unpaid

    return member


def create_member(conn: sqlite3.Connection, data: MemberCreate) -> Dict[str, Any]:
    cursor = conn.execute(
        "INSERT INTO Member (Name, Email, Phone, Address) VALUES (?, ?, ?, ?);",
        (data.Name.strip(), data.Email, data.Phone, data.Address),
    )
    conn.commit()
    return get_member_by_id(conn, cursor.lastrowid)


def update_member(conn: sqlite3.Connection, member_id: int, data: MemberUpdate) -> Dict[str, Any]:
    get_member_by_id(conn, member_id)
    conn.execute(
        "UPDATE Member SET Name = ?, Email = ?, Phone = ?, Address = ? WHERE MemberID = ?;",
        (data.Name.strip(), data.Email, data.Phone, data.Address, member_id),
    )
    conn.commit()
    return get_member_by_id(conn, member_id)


def delete_member(conn: sqlite3.Connection, member_id: int) -> None:
    get_member_by_id(conn, member_id)

    # Check active loans
    active = conn.execute(
        "SELECT COUNT(*) AS count FROM Loan WHERE MemberID = ? AND ReturnDate IS NULL;",
        (member_id,),
    ).fetchone()
    if active["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete member with active loans.",
        )

    # Check historical loans
    history = conn.execute("SELECT COUNT(*) AS count FROM Loan WHERE MemberID = ?;", (member_id,)).fetchone()
    if history["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete member who has historical loan records. Database records must be preserved for audit.",
        )

    # Check reservations
    res = conn.execute("SELECT COUNT(*) AS count FROM Reserves WHERE MemberID = ?;", (member_id,)).fetchone()
    if res["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete member who has active book reservations. Cancel reservations first.",
        )

    conn.execute("DELETE FROM Member WHERE MemberID = ?;", (member_id,))
    conn.commit()


# =========================================================================
# LIBRARIANS SERVICE
# =========================================================================
def get_librarians(conn: sqlite3.Connection, search: Optional[str] = None) -> List[Dict[str, Any]]:
    query = """
        SELECT lib.LibrarianID, lib.Name, lib.Email, lib.Phone,
               COUNT(l.LoanID) AS loans_issued_count
        FROM Librarian lib
        LEFT JOIN Loan l ON lib.LibrarianID = l.LibrarianID
    """
    params: List[Any] = []
    if search:
        query += " WHERE lib.Name LIKE ? OR lib.Email LIKE ?"
        params.extend([f"%{search}%", f"%{search}%"])
    query += " GROUP BY lib.LibrarianID ORDER BY lib.Name ASC"
    cursor = conn.execute(query, params)
    return _rows_to_dicts(cursor.fetchall())


def get_librarian_by_id(conn: sqlite3.Connection, librarian_id: int) -> Dict[str, Any]:
    today = date.today().isoformat()
    cursor = conn.execute(
        """
        SELECT lib.LibrarianID, lib.Name, lib.Email, lib.Phone,
               COUNT(l.LoanID) AS loans_issued_count
        FROM Librarian lib
        LEFT JOIN Loan l ON lib.LibrarianID = l.LibrarianID
        WHERE lib.LibrarianID = ?
        GROUP BY lib.LibrarianID
        """,
        (librarian_id,),
    )
    librarian = _row_to_dict(cursor.fetchone())
    if not librarian:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Librarian {librarian_id} not found")

    # Recent issued loans
    loans_cursor = conn.execute(
        """
        SELECT l.LoanID, l.IssueDate, l.DueDate, l.ReturnDate,
               l.MemberID, m.Name AS MemberName,
               l.BookID, b.Title AS BookTitle,
               l.CopyID, bc.Barcode,
               l.LibrarianID, lib.Name AS LibrarianName
        FROM Loan l
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
        JOIN Book_Copy bc ON l.BookID = bc.BookID AND l.CopyID = bc.CopyID
        JOIN Librarian lib ON l.LibrarianID = lib.LibrarianID
        WHERE l.LibrarianID = ?
        ORDER BY l.LoanID DESC LIMIT 20
        """,
        (librarian_id,),
    )
    recent = _rows_to_dicts(loans_cursor.fetchall())
    for r in recent:
        r["is_active"] = r["ReturnDate"] is None
        r["is_overdue"] = r["is_active"] and (r["DueDate"] < today)
    librarian["recent_issued_loans"] = recent
    return librarian


def create_librarian(conn: sqlite3.Connection, data: LibrarianCreate) -> Dict[str, Any]:
    cursor = conn.execute(
        "INSERT INTO Librarian (Name, Email, Phone) VALUES (?, ?, ?);",
        (data.Name.strip(), data.Email, data.Phone),
    )
    conn.commit()
    return get_librarian_by_id(conn, cursor.lastrowid)


def update_librarian(conn: sqlite3.Connection, librarian_id: int, data: LibrarianUpdate) -> Dict[str, Any]:
    get_librarian_by_id(conn, librarian_id)
    conn.execute(
        "UPDATE Librarian SET Name = ?, Email = ?, Phone = ? WHERE LibrarianID = ?;",
        (data.Name.strip(), data.Email, data.Phone, librarian_id),
    )
    conn.commit()
    return get_librarian_by_id(conn, librarian_id)


def delete_librarian(conn: sqlite3.Connection, librarian_id: int) -> None:
    get_librarian_by_id(conn, librarian_id)
    cursor = conn.execute("SELECT COUNT(*) AS count FROM Loan WHERE LibrarianID = ?;", (librarian_id,))
    if cursor.fetchone()["count"] > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete librarian referenced by historical or active loans.",
        )
    conn.execute("DELETE FROM Librarian WHERE LibrarianID = ?;", (librarian_id,))
    conn.commit()


# =========================================================================
# LOANS SERVICE
# =========================================================================
def get_loans(
    conn: sqlite3.Connection,
    member_id: Optional[int] = None,
    book_id: Optional[int] = None,
    status_filter: Optional[str] = None,  # 'active', 'returned', 'overdue'
    overdue_only: bool = False,
) -> List[Dict[str, Any]]:
    today = date.today().isoformat()
    query = """
        SELECT l.LoanID, l.IssueDate, l.DueDate, l.ReturnDate,
               l.MemberID, m.Name AS MemberName,
               l.BookID, b.Title AS BookTitle,
               l.CopyID, bc.Barcode,
               l.LibrarianID, lib.Name AS LibrarianName,
               f.Amount AS fine_amount,
               (f.PaymentDate IS NOT NULL) AS fine_paid
        FROM Loan l
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
        JOIN Book_Copy bc ON l.BookID = bc.BookID AND l.CopyID = bc.CopyID
        JOIN Librarian lib ON l.LibrarianID = lib.LibrarianID
        LEFT JOIN Fine f ON l.LoanID = f.LoanID
    """
    where_clauses: List[str] = []
    params: List[Any] = []

    if member_id:
        where_clauses.append("l.MemberID = ?")
        params.append(member_id)

    if book_id:
        where_clauses.append("l.BookID = ?")
        params.append(book_id)

    if status_filter == "active":
        where_clauses.append("l.ReturnDate IS NULL")
    elif status_filter == "returned":
        where_clauses.append("l.ReturnDate IS NOT NULL")
    elif status_filter == "overdue" or overdue_only:
        where_clauses.append("l.ReturnDate IS NULL AND l.DueDate < ?")
        params.append(today)

    if where_clauses:
        query += " WHERE " + " AND ".join(where_clauses)

    query += " ORDER BY l.LoanID DESC"
    cursor = conn.execute(query, params)
    loans = _rows_to_dicts(cursor.fetchall())

    for loan in loans:
        loan["is_active"] = loan["ReturnDate"] is None
        loan["is_overdue"] = loan["is_active"] and (loan["DueDate"] < today)

    return loans


def get_loan_by_id(conn: sqlite3.Connection, loan_id: int) -> Dict[str, Any]:
    today = date.today().isoformat()
    cursor = conn.execute(
        """
        SELECT l.LoanID, l.IssueDate, l.DueDate, l.ReturnDate,
               l.MemberID, m.Name AS MemberName,
               l.BookID, b.Title AS BookTitle,
               l.CopyID, bc.Barcode,
               l.LibrarianID, lib.Name AS LibrarianName,
               f.Amount AS fine_amount,
               (f.PaymentDate IS NOT NULL) AS fine_paid
        FROM Loan l
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
        JOIN Book_Copy bc ON l.BookID = bc.BookID AND l.CopyID = bc.CopyID
        JOIN Librarian lib ON l.LibrarianID = lib.LibrarianID
        LEFT JOIN Fine f ON l.LoanID = f.LoanID
        WHERE l.LoanID = ?
        """,
        (loan_id,),
    )
    loan = _row_to_dict(cursor.fetchone())
    if not loan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Loan {loan_id} not found")

    loan["is_active"] = loan["ReturnDate"] is None
    loan["is_overdue"] = loan["is_active"] and (loan["DueDate"] < today)
    return loan


def create_loan(conn: sqlite3.Connection, data: LoanCreate) -> Dict[str, Any]:
    issue_date = data.IssueDate or date.today().isoformat()
    due_date = data.DueDate

    # Validation: Due date cannot be earlier than issue date
    if due_date < issue_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Due date cannot be earlier than issue date.",
        )

    # 1. Check member
    member = conn.execute("SELECT MemberID FROM Member WHERE MemberID = ?;", (data.MemberID,)).fetchone()
    if not member:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Member ID {data.MemberID} not found")

    # 2. Check librarian
    librarian = conn.execute("SELECT LibrarianID FROM Librarian WHERE LibrarianID = ?;", (data.LibrarianID,)).fetchone()
    if not librarian:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Librarian ID {data.LibrarianID} not found")

    # 3. Check copy and status
    copy = conn.execute(
        "SELECT Status FROM Book_Copy WHERE BookID = ? AND CopyID = ?;",
        (data.BookID, data.CopyID),
    ).fetchone()
    if not copy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Physical copy (BookID: {data.BookID}, CopyID: {data.CopyID}) not found",
        )

    if copy["Status"] == "Loaned":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This copy is already loaned out. Cannot issue an already loaned copy.",
        )
    if copy["Status"] == "Maintenance":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This copy is currently under maintenance and cannot be issued.",
        )

    # 4. Check for existing active loan on this copy (extra safeguard against race conditions)
    active = conn.execute(
        "SELECT LoanID FROM Loan WHERE BookID = ? AND CopyID = ? AND ReturnDate IS NULL;",
        (data.BookID, data.CopyID),
    ).fetchone()
    if active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An active loan (ID {active['LoanID']}) already exists for this physical copy.",
        )

    # Atomic transaction
    try:
        cursor = conn.execute(
            """
            INSERT INTO Loan (IssueDate, DueDate, ReturnDate, MemberID, BookID, CopyID, LibrarianID)
            VALUES (?, ?, NULL, ?, ?, ?, ?);
            """,
            (issue_date, due_date, data.MemberID, data.BookID, data.CopyID, data.LibrarianID),
        )
        loan_id = cursor.lastrowid

        # Update physical copy status to Loaned
        conn.execute(
            "UPDATE Book_Copy SET Status = 'Loaned' WHERE BookID = ? AND CopyID = ?;",
            (data.BookID, data.CopyID),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to issue loan: {str(e)}")

    return get_loan_by_id(conn, loan_id)


def return_loan(conn: sqlite3.Connection, loan_id: int, return_date: Optional[str] = None) -> Dict[str, Any]:
    ret_date = return_date or date.today().isoformat()
    loan = get_loan_by_id(conn, loan_id)

    if loan["ReturnDate"] is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Loan {loan_id} has already been returned on {loan['ReturnDate']}.",
        )

    # Validate return date >= issue date
    if ret_date < loan["IssueDate"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Return date cannot be earlier than issue date.",
        )

    book_id = loan["BookID"]
    copy_id = loan["CopyID"]

    try:
        # 1. Update loan record
        conn.execute("UPDATE Loan SET ReturnDate = ? WHERE LoanID = ?;", (ret_date, loan_id))

        # 2. Update copy status to Available UNLESS it is marked under Maintenance
        curr_copy = conn.execute(
            "SELECT Status FROM Book_Copy WHERE BookID = ? AND CopyID = ?;",
            (book_id, copy_id),
        ).fetchone()

        if curr_copy and curr_copy["Status"] != "Maintenance":
            conn.execute(
                "UPDATE Book_Copy SET Status = 'Available' WHERE BookID = ? AND CopyID = ?;",
                (book_id, copy_id),
            )

        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to return loan: {str(e)}")

    return get_loan_by_id(conn, loan_id)


# =========================================================================
# RESERVATIONS SERVICE
# =========================================================================
def get_reservations(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    cursor = conn.execute(
        """
        SELECT r.MemberID, m.Name AS MemberName, m.Email AS MemberEmail,
               r.BookID, b.Title AS BookTitle, b.ISBN
        FROM Reserves r
        JOIN Member m ON r.MemberID = m.MemberID
        JOIN Book b ON r.BookID = b.BookID
        ORDER BY b.Title ASC, m.Name ASC
        """
    )
    return _rows_to_dicts(cursor.fetchall())


def create_reservation(conn: sqlite3.Connection, data: ReservationCreate) -> Dict[str, Any]:
    # Validate member exists
    member = conn.execute("SELECT MemberID, Name, Email FROM Member WHERE MemberID = ?;", (data.MemberID,)).fetchone()
    if not member:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Member ID {data.MemberID} not found")

    # Validate book exists
    book = conn.execute("SELECT BookID, Title, ISBN FROM Book WHERE BookID = ?;", (data.BookID,)).fetchone()
    if not book:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Book ID {data.BookID} not found")

    # Check duplicate
    dup = conn.execute(
        "SELECT MemberID, BookID FROM Reserves WHERE MemberID = ? AND BookID = ?;",
        (data.MemberID, data.BookID),
    ).fetchone()
    if dup:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Member '{member['Name']}' has already reserved book '{book['Title']}'.",
        )

    conn.execute("INSERT INTO Reserves (MemberID, BookID) VALUES (?, ?);", (data.MemberID, data.BookID))
    conn.commit()

    return {
        "MemberID": data.MemberID,
        "MemberName": member["Name"],
        "MemberEmail": member["Email"],
        "BookID": data.BookID,
        "BookTitle": book["Title"],
        "ISBN": book["ISBN"],
    }


def cancel_reservation(conn: sqlite3.Connection, member_id: int, book_id: int) -> None:
    res = conn.execute(
        "SELECT MemberID, BookID FROM Reserves WHERE MemberID = ? AND BookID = ?;",
        (member_id, book_id),
    ).fetchone()
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reservation for Member {member_id} and Book {book_id} does not exist.",
        )
    conn.execute("DELETE FROM Reserves WHERE MemberID = ? AND BookID = ?;", (member_id, book_id))
    conn.commit()


# =========================================================================
# FINES SERVICE
# =========================================================================
def get_fines(
    conn: sqlite3.Connection,
    member_id: Optional[int] = None,
    paid_status: Optional[str] = None,  # 'paid', 'unpaid'
) -> List[Dict[str, Any]]:
    query = """
        SELECT f.FineID, f.Amount, f.FineDate, f.PaymentDate, f.LoanID,
               m.MemberID, m.Name AS MemberName,
               b.BookID, b.Title AS BookTitle,
               l.CopyID, l.DueDate, l.ReturnDate
        FROM Fine f
        JOIN Loan l ON f.LoanID = l.LoanID
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
    """
    where_clauses: List[str] = []
    params: List[Any] = []

    if member_id:
        where_clauses.append("m.MemberID = ?")
        params.append(member_id)

    if paid_status == "paid":
        where_clauses.append("f.PaymentDate IS NOT NULL")
    elif paid_status == "unpaid":
        where_clauses.append("f.PaymentDate IS NULL")

    if where_clauses:
        query += " WHERE " + " AND ".join(where_clauses)

    query += " ORDER BY f.FineID DESC"
    cursor = conn.execute(query, params)
    fines = _rows_to_dicts(cursor.fetchall())
    for f in fines:
        f["is_paid"] = f["PaymentDate"] is not None
    return fines


def get_fine_by_id(conn: sqlite3.Connection, fine_id: int) -> Dict[str, Any]:
    cursor = conn.execute(
        """
        SELECT f.FineID, f.Amount, f.FineDate, f.PaymentDate, f.LoanID,
               m.MemberID, m.Name AS MemberName,
               b.BookID, b.Title AS BookTitle,
               l.CopyID, l.DueDate, l.ReturnDate
        FROM Fine f
        JOIN Loan l ON f.LoanID = l.LoanID
        JOIN Member m ON l.MemberID = m.MemberID
        JOIN Book b ON l.BookID = b.BookID
        WHERE f.FineID = ?
        """,
        (fine_id,),
    )
    fine = _row_to_dict(cursor.fetchone())
    if not fine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Fine {fine_id} not found")
    fine["is_paid"] = fine["PaymentDate"] is not None
    return fine


def create_fine(conn: sqlite3.Connection, data: FineCreate) -> Dict[str, Any]:
    if data.Amount < 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Fine amount cannot be negative.")

    # 1. Validate loan exists
    loan = conn.execute("SELECT LoanID FROM Loan WHERE LoanID = ?;", (data.LoanID,)).fetchone()
    if not loan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Loan ID {data.LoanID} not found")

    # 2. Check at most one fine per loan
    existing = conn.execute("SELECT FineID FROM Fine WHERE LoanID = ?;", (data.LoanID,)).fetchone()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A fine (ID {existing['FineID']}) has already been recorded for Loan {data.LoanID}.",
        )

    fine_date = data.FineDate or date.today().isoformat()
    cursor = conn.execute(
        "INSERT INTO Fine (Amount, FineDate, PaymentDate, LoanID) VALUES (?, ?, NULL, ?);",
        (data.Amount, fine_date, data.LoanID),
    )
    conn.commit()
    return get_fine_by_id(conn, cursor.lastrowid)


def pay_fine(conn: sqlite3.Connection, fine_id: int, payment_date: Optional[str] = None) -> Dict[str, Any]:
    fine = get_fine_by_id(conn, fine_id)
    if fine["is_paid"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Fine {fine_id} was already paid on {fine['PaymentDate']}.",
        )

    pay_date = payment_date or date.today().isoformat()
    conn.execute("UPDATE Fine SET PaymentDate = ? WHERE FineID = ?;", (pay_date, fine_id))
    conn.commit()
    return get_fine_by_id(conn, fine_id)


# =========================================================================
# DASHBOARD SERVICE
# =========================================================================
def get_dashboard_stats(conn: sqlite3.Connection) -> Dict[str, Any]:
    today = date.today().isoformat()

    # Books count
    total_books = conn.execute("SELECT COUNT(*) AS c FROM Book;").fetchone()["c"]

    # Physical copies breakdown
    copies_row = conn.execute(
        """
        SELECT 
            COUNT(*) AS total_copies,
            SUM(CASE WHEN Status = 'Available' THEN 1 ELSE 0 END) AS available_copies,
            SUM(CASE WHEN Status = 'Loaned' THEN 1 ELSE 0 END) AS loaned_copies,
            SUM(CASE WHEN Status = 'Maintenance' THEN 1 ELSE 0 END) AS maintenance_copies
        FROM Book_Copy;
        """
    ).fetchone()
    total_copies = copies_row["total_copies"] or 0
    available_copies = copies_row["available_copies"] or 0
    loaned_copies = copies_row["loaned_copies"] or 0
    maintenance_copies = copies_row["maintenance_copies"] or 0

    # Members & Authors
    total_members = conn.execute("SELECT COUNT(*) AS c FROM Member;").fetchone()["c"]
    total_authors = conn.execute("SELECT COUNT(*) AS c FROM Author;").fetchone()["c"]

    # Active and overdue loans
    loans_row = conn.execute(
        """
        SELECT 
            COUNT(CASE WHEN ReturnDate IS NULL THEN 1 END) AS active_loans,
            COUNT(CASE WHEN ReturnDate IS NULL AND DueDate < ? THEN 1 END) AS overdue_loans
        FROM Loan;
        """,
        (today,),
    ).fetchone()
    active_loans = loans_row["active_loans"] or 0
    overdue_loans = loans_row["overdue_loans"] or 0

    # Fines stats
    fines_row = conn.execute(
        """
        SELECT 
            COUNT(*) AS total_fines,
            COUNT(CASE WHEN PaymentDate IS NULL THEN 1 END) AS unpaid_fines_count,
            COALESCE(SUM(CASE WHEN PaymentDate IS NULL THEN Amount ELSE 0 END), 0.0) AS unpaid_fines_amount
        FROM Fine;
        """
    ).fetchone()
    total_fines = fines_row["total_fines"] or 0
    unpaid_fines_count = fines_row["unpaid_fines_count"] or 0
    unpaid_fines_amount = float(fines_row["unpaid_fines_amount"] or 0.0)

    # Recent loans (up to 5)
    recent_loans = get_loans(conn)[:5]

    # Overdue loans list (all active overdue)
    overdue_loans_list = get_loans(conn, overdue_only=True)

    return {
        "total_books": total_books,
        "total_copies": total_copies,
        "available_copies": available_copies,
        "loaned_copies": loaned_copies,
        "maintenance_copies": maintenance_copies,
        "total_members": total_members,
        "total_authors": total_authors,
        "active_loans": active_loans,
        "overdue_loans": overdue_loans,
        "total_fines": total_fines,
        "unpaid_fines_count": unpaid_fines_count,
        "unpaid_fines_amount": unpaid_fines_amount,
        "recent_loans": recent_loans,
        "overdue_loans_list": overdue_loans_list,
    }
