import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import CopyCreate, CopyResponse, CopyStatusUpdate
from app import services

router = APIRouter(prefix="/copies", tags=["Physical Copies"])


@router.get("", response_model=List[CopyResponse])
def list_copies(
    book_id: Optional[int] = Query(None, description="Filter copies by book ID"),
    status: Optional[str] = Query(None, description="Filter copies by status: Available, Loaned, Maintenance"),
    barcode: Optional[str] = Query(None, description="Search copies by barcode"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_copies(conn, book_id=book_id, status_filter=status, barcode=barcode)


@router.get("/{book_id}/{copy_id}", response_model=CopyResponse)
def get_copy(book_id: int, copy_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_copy_by_id(conn, book_id, copy_id)


@router.post("", response_model=CopyResponse, status_code=status.HTTP_201_CREATED)
def create_copy(data: CopyCreate, conn: sqlite3.Connection = Depends(get_db)):
    return services.create_copy(conn, data)


@router.patch("/{book_id}/{copy_id}/status", response_model=CopyResponse)
def update_copy_status(
    book_id: int,
    copy_id: int,
    data: CopyStatusUpdate,
    conn: sqlite3.Connection = Depends(get_db),
):
    """
    Update copy status. Loaned copies cannot be marked Available or moved to Maintenance
    without returning through the Loans endpoint.
    """
    return services.update_copy_status(conn, book_id, copy_id, data.Status)


@router.delete("/{book_id}/{copy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_copy(book_id: int, copy_id: int, conn: sqlite3.Connection = Depends(get_db)):
    """
    Delete physical copy if it has no active loans and no historical loans.
    """
    services.delete_copy(conn, book_id, copy_id)
    return None
