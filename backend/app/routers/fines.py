import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import FineCreate, FinePayRequest, FineResponse
from app import services

router = APIRouter(prefix="/fines", tags=["Fines"])


@router.get("", response_model=List[FineResponse])
def list_fines(
    member_id: Optional[int] = Query(None, description="Filter fines by member ID"),
    status: Optional[str] = Query(None, description="Filter by status: paid, unpaid"),
    conn: sqlite3.Connection = Depends(get_db),
):
    """
    List fines with joined member, loan, and book details.
    """
    return services.get_fines(conn, member_id=member_id, paid_status=status)


@router.get("/{fine_id}", response_model=FineResponse)
def get_fine(fine_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_fine_by_id(conn, fine_id)


@router.post("", response_model=FineResponse, status_code=status.HTTP_201_CREATED)
def create_fine(data: FineCreate, conn: sqlite3.Connection = Depends(get_db)):
    """
    Create a fine for an overdue or damaged book loan.
    Enforces maximum of one fine per loan.
    """
    return services.create_fine(conn, data)


@router.post("/{fine_id}/pay", response_model=FineResponse)
def pay_fine(
    fine_id: int,
    data: Optional[FinePayRequest] = None,
    conn: sqlite3.Connection = Depends(get_db),
):
    """
    Record payment for an unpaid fine. Prevents paying twice.
    """
    payment_date = data.PaymentDate if data else None
    return services.pay_fine(conn, fine_id, payment_date=payment_date)
