import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import LoanCreate, LoanResponse, LoanReturnRequest
from app import services

router = APIRouter(prefix="/loans", tags=["Loans"])


@router.get("", response_model=List[LoanResponse])
def list_loans(
    member_id: Optional[int] = Query(None, description="Filter loans by member ID"),
    book_id: Optional[int] = Query(None, description="Filter loans by book ID"),
    status: Optional[str] = Query(None, description="Filter by status: active, returned, overdue"),
    overdue_only: bool = Query(False, description="Filter to overdue loans only"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_loans(
        conn,
        member_id=member_id,
        book_id=book_id,
        status_filter=status,
        overdue_only=overdue_only,
    )


@router.get("/{loan_id}", response_model=LoanResponse)
def get_loan(loan_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_loan_by_id(conn, loan_id)


@router.post("", response_model=LoanResponse, status_code=status.HTTP_201_CREATED)
def create_loan(data: LoanCreate, conn: sqlite3.Connection = Depends(get_db)):
    """
    Issue a physical book copy to a member atomically.
    Validates member, librarian, copy status (must be Available), and dates.
    Sets copy status to Loaned within transaction.
    """
    return services.create_loan(conn, data)


@router.post("/{loan_id}/return", response_model=LoanResponse)
def return_loan(
    loan_id: int,
    data: Optional[LoanReturnRequest] = None,
    conn: sqlite3.Connection = Depends(get_db),
):
    """
    Record return of an active loan.
    Sets ReturnDate and restores physical copy status to Available (unless under maintenance).
    Preserves historical loan records.
    """
    ret_date = data.ReturnDate if data else None
    return services.return_loan(conn, loan_id, return_date=ret_date)
