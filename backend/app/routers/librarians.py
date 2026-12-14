import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import (
    LibrarianCreate,
    LibrarianDetailResponse,
    LibrarianResponse,
    LibrarianUpdate,
)
from app import services

router = APIRouter(prefix="/librarians", tags=["Librarians"])


@router.get("", response_model=List[LibrarianResponse])
def list_librarians(
    search: Optional[str] = Query(None, description="Search librarians by name or email"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_librarians(conn, search=search)


@router.get("/{librarian_id}", response_model=LibrarianDetailResponse)
def get_librarian(librarian_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_librarian_by_id(conn, librarian_id)


@router.post("", response_model=LibrarianDetailResponse, status_code=status.HTTP_201_CREATED)
def create_librarian(data: LibrarianCreate, conn: sqlite3.Connection = Depends(get_db)):
    return services.create_librarian(conn, data)


@router.put("/{librarian_id}", response_model=LibrarianDetailResponse)
def update_librarian(
    librarian_id: int,
    data: LibrarianUpdate,
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.update_librarian(conn, librarian_id, data)


@router.delete("/{librarian_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_librarian(librarian_id: int, conn: sqlite3.Connection = Depends(get_db)):
    services.delete_librarian(conn, librarian_id)
    return None
