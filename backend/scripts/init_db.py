import os
import sys
from pathlib import Path

# Add backend directory to sys.path so scripts can import app modules
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.database import create_connection, get_db_path


SCHEMA_SQL = """
-- Enable Foreign Key constraints
PRAGMA foreign_keys = ON;

-- 3.1 Author
CREATE TABLE IF NOT EXISTS Author (
    AuthorID INTEGER PRIMARY KEY AUTOINCREMENT,
    AuthorName TEXT NOT NULL,
    Phone TEXT,
    DateOfBirth TEXT
);

-- 3.2 Publisher
CREATE TABLE IF NOT EXISTS Publisher (
    PublisherID INTEGER PRIMARY KEY AUTOINCREMENT,
    PublisherName TEXT NOT NULL,
    Address TEXT,
    Phone TEXT,
    Email TEXT
);

-- 3.3 Category
CREATE TABLE IF NOT EXISTS Category (
    CategoryID INTEGER PRIMARY KEY AUTOINCREMENT,
    CategoryName TEXT NOT NULL UNIQUE,
    Description TEXT
);

-- 3.4 Book
CREATE TABLE IF NOT EXISTS Book (
    BookID INTEGER PRIMARY KEY AUTOINCREMENT,
    Title TEXT NOT NULL,
    ISBN TEXT UNIQUE,
    Language TEXT,
    PublicationYear INTEGER,
    Edition TEXT,
    PublisherID INTEGER,
    CategoryID INTEGER,
    FOREIGN KEY (PublisherID) REFERENCES Publisher(PublisherID) ON DELETE RESTRICT,
    FOREIGN KEY (CategoryID) REFERENCES Category(CategoryID) ON DELETE RESTRICT
);

-- 3.5 Book_Author (Many-to-many Writes relationship)
CREATE TABLE IF NOT EXISTS Book_Author (
    AuthorID INTEGER NOT NULL,
    BookID INTEGER NOT NULL,
    PRIMARY KEY (AuthorID, BookID),
    FOREIGN KEY (AuthorID) REFERENCES Author(AuthorID) ON DELETE RESTRICT,
    FOREIGN KEY (BookID) REFERENCES Book(BookID) ON DELETE CASCADE
);

-- 3.6 Book_Copy (Weak entity identified by BookID and CopyID)
CREATE TABLE IF NOT EXISTS Book_Copy (
    BookID INTEGER NOT NULL,
    CopyID INTEGER NOT NULL,
    Barcode TEXT UNIQUE,
    Status TEXT NOT NULL CHECK (Status IN ('Available', 'Loaned', 'Maintenance')),
    PRIMARY KEY (BookID, CopyID),
    FOREIGN KEY (BookID) REFERENCES Book(BookID) ON DELETE RESTRICT
);

-- 3.7 Member
CREATE TABLE IF NOT EXISTS Member (
    MemberID INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Email TEXT,
    Phone TEXT,
    Address TEXT
);

-- 3.8 Librarian
CREATE TABLE IF NOT EXISTS Librarian (
    LibrarianID INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Email TEXT,
    Phone TEXT
);

-- 3.9 Loan
CREATE TABLE IF NOT EXISTS Loan (
    LoanID INTEGER PRIMARY KEY AUTOINCREMENT,
    IssueDate TEXT NOT NULL,
    DueDate TEXT NOT NULL,
    ReturnDate TEXT,
    MemberID INTEGER NOT NULL,
    BookID INTEGER NOT NULL,
    CopyID INTEGER NOT NULL,
    LibrarianID INTEGER NOT NULL,
    CHECK (DueDate >= IssueDate),
    FOREIGN KEY (MemberID) REFERENCES Member(MemberID) ON DELETE RESTRICT,
    FOREIGN KEY (LibrarianID) REFERENCES Librarian(LibrarianID) ON DELETE RESTRICT,
    FOREIGN KEY (BookID, CopyID) REFERENCES Book_Copy(BookID, CopyID) ON DELETE RESTRICT
);

-- Partial unique index to strictly prevent multiple active loans on the same physical copy
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_copy_loan 
ON Loan(BookID, CopyID) 
WHERE ReturnDate IS NULL;

-- 3.10 Reservation (Reserves junction table)
CREATE TABLE IF NOT EXISTS Reserves (
    MemberID INTEGER NOT NULL,
    BookID INTEGER NOT NULL,
    PRIMARY KEY (MemberID, BookID),
    FOREIGN KEY (MemberID) REFERENCES Member(MemberID) ON DELETE RESTRICT,
    FOREIGN KEY (BookID) REFERENCES Book(BookID) ON DELETE RESTRICT
);

-- 3.11 Fine
CREATE TABLE IF NOT EXISTS Fine (
    FineID INTEGER PRIMARY KEY AUTOINCREMENT,
    Amount REAL NOT NULL CHECK (Amount >= 0),
    FineDate TEXT NOT NULL,
    PaymentDate TEXT,
    LoanID INTEGER NOT NULL UNIQUE,
    FOREIGN KEY (LoanID) REFERENCES Loan(LoanID) ON DELETE RESTRICT
);

-- Additional indexes for performance and search
CREATE INDEX IF NOT EXISTS idx_book_title ON Book(Title);
CREATE INDEX IF NOT EXISTS idx_book_isbn ON Book(ISBN);
CREATE INDEX IF NOT EXISTS idx_loan_member ON Loan(MemberID);
CREATE INDEX IF NOT EXISTS idx_loan_due ON Loan(DueDate);
CREATE INDEX IF NOT EXISTS idx_fine_loan ON Fine(LoanID);
"""


def init_database(db_path: str | None = None) -> None:
    """Initialize database schema."""
    target_path = db_path or get_db_path()
    print(f"Initializing database at: {target_path}")
    conn = create_connection(target_path)
    try:
        conn.executescript(SCHEMA_SQL)
        conn.commit()
        print("Database schema successfully created/verified.")
    finally:
        conn.close()


if __name__ == "__main__":
    init_database()
