import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import MemberCreate, MemberDetailResponse, MemberResponse, MemberUpdate
from app import services

router = APIRouter(prefix="/members", tags=["Members"])


@router.get("", response_model=List[MemberResponse])
def list_members(
    search: Optional[str] = Query(None, description="Search members by name, email, or phone"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_members(conn, search=search)


@router.get("/{member_id}", response_model=MemberDetailResponse)
def get_member(member_id: int, conn: sqlite3.Connection = Depends(get_db)):
    """
    Get detailed member information including active loans, borrowing history,
    active reservations, and unpaid fines.
    """
    return services.get_member_by_id(conn, member_id)


@router.post("", response_model=MemberDetailResponse, status_code=status.HTTP_201_CREATED)
def create_member(data: MemberCreate, conn: sqlite3.Connection = Depends(get_db)):
    return services.create_member(conn, data)


@router.put("/{member_id}", response_model=MemberDetailResponse)
def update_member(member_id: int, data: MemberUpdate, conn: sqlite3.Connection = Depends(get_db)):
    return services.update_member(conn, member_id, data)


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_member(member_id: int, conn: sqlite3.Connection = Depends(get_db)):
    """
    Delete a member only if they have no active loans, historical loans, or reservations.
    """
    services.delete_member(conn, member_id)
    return None
