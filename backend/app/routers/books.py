import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import BookCreate, BookDetailResponse, BookResponse, BookUpdate
from app import services

router = APIRouter(prefix="/books", tags=["Books"])


@router.get("", response_model=List[BookResponse])
def list_books(
    search: Optional[str] = Query(None, description="Search by title, ISBN, or author name"),
    category_id: Optional[int] = Query(None, description="Filter by category ID"),
    available_only: bool = Query(False, description="Filter to only books with available physical copies"),
    conn: sqlite3.Connection = Depends(get_db),
):
    """
    List all books with details including publisher, category, authors,
    total copies count, and available copies count.
    """
    return services.get_books(
        conn,
        search=search,
        category_id=category_id,
        available_only=available_only,
    )


@router.get("/{book_id}", response_model=BookDetailResponse)
def get_book(book_id: int, conn: sqlite3.Connection = Depends(get_db)):
    """
    Get full book details including physical copies and reservations count.
    """
    return services.get_book_by_id(conn, book_id)


@router.post("", response_model=BookDetailResponse, status_code=status.HTTP_201_CREATED)
def create_book(data: BookCreate, conn: sqlite3.Connection = Depends(get_db)):
    """
    Create a new book with optional author associations and initial physical copies.
    """
    return services.create_book(conn, data)


@router.put("/{book_id}", response_model=BookDetailResponse)
def update_book(book_id: int, data: BookUpdate, conn: sqlite3.Connection = Depends(get_db)):
    """
    Update book details and author associations.
    """
    return services.update_book(conn, book_id, data)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: int, conn: sqlite3.Connection = Depends(get_db)):
    """
    Delete a book only if it has no active or historical loans and no active reservations.
    """
    services.delete_book(conn, book_id)
    return None
