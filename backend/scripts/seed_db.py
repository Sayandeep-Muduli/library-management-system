import os
import sys
from datetime import date, timedelta
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.database import create_connection, get_db_path, transaction
from scripts.init_db import init_database


def seed_database(db_path: str | None = None, reset: bool = False) -> None:
    """
    Seeds the database with rich, realistic library data.
    Ensures idempotency: checks if data already exists, or resets if requested.
    """
    target_path = db_path or get_db_path()
    init_database(target_path)

    conn = create_connection(target_path)
    try:
        # Check if books already exist
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) AS count FROM Book;")
        count = cursor.fetchone()["count"]

        if count > 0 and not reset:
            print("Database already contains data. Use --reset to re-seed.")
            return

        if reset:
            print("Resetting existing database data...")
            # Delete in reverse foreign key order
            conn.execute("DELETE FROM Fine;")
            conn.execute("DELETE FROM Reserves;")
            conn.execute("DELETE FROM Loan;")
            conn.execute("DELETE FROM Book_Copy;")
            conn.execute("DELETE FROM Book_Author;")
            conn.execute("DELETE FROM Book;")
            conn.execute("DELETE FROM Category;")
            conn.execute("DELETE FROM Publisher;")
            conn.execute("DELETE FROM Author;")
            conn.execute("DELETE FROM Member;")
            conn.execute("DELETE FROM Librarian;")
            conn.commit()

        print("Seeding demo data...")

        with transaction(conn):
            # 1. Authors (>= 5 authors)
            authors = [
                ("Robert C. Martin", "+1-555-0101", "1952-12-05"),
                ("Martin Fowler", "+1-555-0102", "1963-12-18"),
                ("Andrew Hunt", "+1-555-0103", "1964-07-15"),
                ("David Thomas", "+1-555-0104", "1956-11-22"),
                ("Donald Knuth", "+1-555-0105", "1938-01-10"),
                ("Erich Gamma", "+41-555-0106", "1961-03-13"),
                ("Richard Helm", "+61-555-0107", "1960-08-20"),
            ]
            conn.executemany(
                "INSERT INTO Author (AuthorName, Phone, DateOfBirth) VALUES (?, ?, ?);",
                authors,
            )

            # 2. Publishers (>= 3 publishers)
            publishers = [
                ("Prentice Hall", "Upper Saddle River, NJ", "+1-800-555-1111", "contact@prenticehall.com"),
                ("Addison-Wesley", "Boston, MA", "+1-800-555-2222", "info@awprofessional.com"),
                ("O'Reilly Media", "Sebastopol, CA", "+1-800-555-3333", "support@oreilly.com"),
                ("MIT Press", "Cambridge, MA", "+1-800-555-4444", "orders@mitpress.edu"),
            ]
            conn.executemany(
                "INSERT INTO Publisher (PublisherName, Address, Phone, Email) VALUES (?, ?, ?, ?);",
                publishers,
            )

            # 3. Categories (>= 4 categories)
            categories = [
                ("Software Engineering", "Books on software development lifecycle, design, and architecture."),
                ("Computer Science Foundations", "Algorithms, data structures, and theoretical computing."),
                ("Design Patterns", "Architectural patterns and reusable object-oriented design."),
                ("Database Systems", "Relational database concepts, SQL, and query optimization."),
                ("DevOps & Cloud", "Continuous delivery, infrastructure, and distributed systems."),
            ]
            conn.executemany(
                "INSERT INTO Category (CategoryName, Description) VALUES (?, ?);",
                categories,
            )

            # 4. Books (>= 8 books)
            # Books references Publisher (1-based IDs: 1=Prentice, 2=Addison, 3=O'Reilly, 4=MIT)
            # Categories (1=Software Eng, 2=Foundations, 3=Design Patterns, 4=Database Systems, 5=DevOps)
            books = [
                ("Clean Code: A Handbook of Agile Software Craftsmanship", "978-0132350884", "English", 2008, "1st", 1, 1),
                ("Refactoring: Improving the Design of Existing Code", "978-0201485677", "English", 1999, "2nd", 2, 1),
                ("The Pragmatic Programmer", "978-0201616224", "English", 1999, "20th Anniversary", 2, 1),
                ("Design Patterns: Elements of Reusable Object-Oriented Software", "978-0201633610", "English", 1994, "1st", 2, 3),
                ("The Art of Computer Programming, Vol 1", "978-0201896831", "English", 1997, "3rd", 2, 2),
                ("Database System Concepts", "978-0078022159", "English", 2019, "7th", 1, 4),
                ("Designing Data-Intensive Applications", "978-1449373320", "English", 2017, "1st", 3, 4),
                ("Structure and Interpretation of Computer Programs", "978-0262510875", "English", 1996, "2nd", 4, 2),
                ("Continuous Delivery", "978-0321601919", "English", 2010, "1st", 2, 5),
            ]
            conn.executemany(
                """INSERT INTO Book 
                   (Title, ISBN, Language, PublicationYear, Edition, PublisherID, CategoryID) 
                   VALUES (?, ?, ?, ?, ?, ?, ?);""",
                books,
            )

            # 5. Book_Author (Multiple authors for Book 3 (Pragmatic Programmer: Hunt & Thomas) and Book 4 (GoF: Gamma & Helm))
            book_authors = [
                (1, 1),  # Robert C. Martin -> Clean Code
                (2, 2),  # Martin Fowler -> Refactoring
                (3, 3),  # Andrew Hunt -> Pragmatic Programmer
                (4, 3),  # David Thomas -> Pragmatic Programmer (Multiple authors!)
                (6, 4),  # Erich Gamma -> Design Patterns
                (7, 4),  # Richard Helm -> Design Patterns (Multiple authors!)
                (5, 5),  # Donald Knuth -> TAOCP
                (2, 6),  # Fowler / DB Concepts
                (1, 7),  # Martin / DDIA
                (5, 8),  # Knuth / SICP
                (2, 9),  # Fowler / Continuous Delivery
            ]
            conn.executemany(
                "INSERT INTO Book_Author (AuthorID, BookID) VALUES (?, ?);",
                book_authors,
            )

            # 6. Book_Copy (Multiple copies for books, weak entity (BookID, CopyID))
            # Statuses: Available, Loaned, Maintenance
            book_copies = [
                # Clean Code (Book 1) - 3 copies
                (1, 1, "BC-001-01", "Available"),
                (1, 2, "BC-001-02", "Loaned"),
                (1, 3, "BC-001-03", "Maintenance"),
                # Refactoring (Book 2) - 2 copies
                (2, 1, "BC-002-01", "Available"),
                (2, 2, "BC-002-02", "Loaned"),
                # Pragmatic Programmer (Book 3) - 3 copies
                (3, 1, "BC-003-01", "Available"),
                (3, 2, "BC-003-02", "Loaned"),
                (3, 3, "BC-003-03", "Available"),
                # Design Patterns (Book 4) - 2 copies
                (4, 1, "BC-004-01", "Available"),
                (4, 2, "BC-004-02", "Available"),
                # The Art of Computer Programming (Book 5) - 1 copy
                (5, 1, "BC-005-01", "Available"),
                # Database System Concepts (Book 6) - 2 copies
                (6, 1, "BC-006-01", "Loaned"),
                (6, 2, "BC-006-02", "Available"),
                # Designing Data-Intensive Applications (Book 7) - 2 copies
                (7, 1, "BC-007-01", "Loaned"),
                (7, 2, "BC-007-02", "Available"),
                # SICP (Book 8) - 1 copy
                (8, 1, "BC-008-01", "Available"),
                # Continuous Delivery (Book 9) - 1 copy
                (9, 1, "BC-009-01", "Available"),
            ]
            conn.executemany(
                "INSERT INTO Book_Copy (BookID, CopyID, Barcode, Status) VALUES (?, ?, ?, ?);",
                book_copies,
            )

            # 7. Members (>= 6 members)
            members = [
                ("Aarav Sharma", "aarav.sharma@example.edu", "+91-98765-43210", "Flat 402, Green Valley Apts, New Delhi"),
                ("Priya Patel", "priya.patel@example.com", "+91-98765-43211", "12 Lotus Lane, Ahmedabad, Gujarat"),
                ("Rohan Verma", "rohan.verma@example.org", "+91-98765-43212", "78 Sector 14, Gurugram, Haryana"),
                ("Sneha Iyer", "sneha.iyer@example.edu", "+91-98765-43213", "34 Anna Salai, Chennai, Tamil Nadu"),
                ("Vikram Singh", "vikram.singh@example.com", "+91-98765-43214", "55 Park Street, Kolkata, West Bengal"),
                ("Ananya Reddy", "ananya.reddy@example.edu", "+91-98765-43215", "89 Jubilee Hills, Hyderabad, Telangana"),
                ("Kavita Nair", "kavita.nair@example.com", "+91-98765-43216", "23 Marine Drive, Mumbai, Maharashtra"),
            ]
            conn.executemany(
                "INSERT INTO Member (Name, Email, Phone, Address) VALUES (?, ?, ?, ?);",
                members,
            )

            # 8. Librarians (>= 2 librarians)
            librarians = [
                ("Sunita Deshmukh", "sunita.deshmukh@library.org", "+91-98111-22334"),
                ("Rajesh Kulkarni", "rajesh.kulkarni@library.org", "+91-98222-33445"),
            ]
            conn.executemany(
                "INSERT INTO Librarian (Name, Email, Phone) VALUES (?, ?, ?);",
                librarians,
            )

            # 9. Loans (Historical, Active, and Overdue)
            # Use relative dates so active and overdue are always current
            today = date.today()
            date_30_ago = (today - timedelta(days=30)).isoformat()
            date_16_ago = (today - timedelta(days=16)).isoformat()
            date_14_ago = (today - timedelta(days=14)).isoformat()
            date_10_ago = (today - timedelta(days=10)).isoformat()
            date_7_ago = (today - timedelta(days=7)).isoformat()
            date_3_ago = (today - timedelta(days=3)).isoformat()
            date_due_overdue = (today - timedelta(days=2)).isoformat()
            date_due_future = (today + timedelta(days=14)).isoformat()
            date_due_far = (today + timedelta(days=21)).isoformat()

            loans = [
                # Historical returned loans (ReturnDate is not null)
                # Loan 1: Returned on time
                (date_30_ago, date_16_ago, date_16_ago, 1, 1, 1, 1),
                # Loan 2: Returned late (had overdue return)
                (date_30_ago, date_16_ago, date_10_ago, 2, 2, 1, 2),
                # Loan 3: Returned on time
                (date_14_ago, date_3_ago, date_7_ago, 3, 3, 1, 1),

                # Active loans (ReturnDate IS NULL)
                # Loan 4: Active loan (Clean Code copy 2) - Due in future
                (date_7_ago, date_due_future, None, 1, 1, 2, 1),
                # Loan 5: Active loan (Refactoring copy 2) - Due in future
                (date_3_ago, date_due_far, None, 4, 2, 2, 2),
                # Loan 6: Active loan (Pragmatic Programmer copy 2) - OVERDUE!
                # Issued 16 days ago, due 2 days ago, not yet returned
                (date_16_ago, date_due_overdue, None, 5, 3, 2, 1),
                # Loan 7: Active loan (DB Concepts copy 1) - Due in future
                (date_3_ago, date_due_future, None, 6, 6, 1, 2),
                # Loan 8: Active loan (DDIA copy 1) - Due in future
                (date_7_ago, date_due_future, None, 2, 7, 1, 1),
            ]
            conn.executemany(
                """INSERT INTO Loan 
                   (IssueDate, DueDate, ReturnDate, MemberID, BookID, CopyID, LibrarianID) 
                   VALUES (?, ?, ?, ?, ?, ?, ?);""",
                loans,
            )

            # 10. Reservations (Reserves junction table: MemberID, BookID)
            # Member 2 reserved Book 1 (Clean Code)
            # Member 3 reserved Book 7 (DDIA)
            # Member 4 reserved Book 6 (Database Systems)
            reservations = [
                (2, 1),
                (3, 7),
                (4, 6),
            ]
            conn.executemany(
                "INSERT INTO Reserves (MemberID, BookID) VALUES (?, ?);",
                reservations,
            )

            # 11. Fines (At least one paid, one unpaid; amounts in INR)
            # Loan 2 was returned 6 days late -> Paid fine
            # Loan 6 is currently overdue -> Unpaid fine
            fines = [
                # Fine 1: Paid fine for historical late return (Loan 2)
                (60.00, date_10_ago, date_7_ago, 2),
                # Fine 2: Unpaid fine for currently overdue Loan 6
                (50.00, today.isoformat(), None, 6),
            ]
            conn.executemany(
                "INSERT INTO Fine (Amount, FineDate, PaymentDate, LoanID) VALUES (?, ?, ?, ?);",
                fines,
            )

        print("Database successfully seeded with realistic demonstration records!")
    finally:
        conn.close()


if __name__ == "__main__":
    should_reset = "--reset" in sys.argv
    seed_database(reset=should_reset)
