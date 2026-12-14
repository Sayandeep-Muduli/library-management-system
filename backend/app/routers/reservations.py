import sqlite3
from typing import List
from fastapi import APIRouter, Depends, status
from app.database import get_db
from app.schemas import ReservationCreate, ReservationResponse
from app import services

router = APIRouter(prefix="/reservations", tags=["Reservations"])


@router.get("", response_model=List[ReservationResponse])
def list_reservations(conn: sqlite3.Connection = Depends(get_db)):
    """
    List active book reservations with joined member and book details.
    """
    return services.get_reservations(conn)


@router.post("", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
def create_reservation(data: ReservationCreate, conn: sqlite3.Connection = Depends(get_db)):
    """
    Reserve a book for a member. Rejects duplicate reservations.
    """
    return services.create_reservation(conn, data)


@router.delete("/{member_id}/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_reservation(member_id: int, book_id: int, conn: sqlite3.Connection = Depends(get_db)):
    """
    Cancel an existing reservation for a member and book.
    """
    services.cancel_reservation(conn, member_id, book_id)
    return None
