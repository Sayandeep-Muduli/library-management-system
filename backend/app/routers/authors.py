import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import AuthorCreate, AuthorDetailResponse, AuthorResponse, AuthorUpdate
from app import services

router = APIRouter(prefix="/authors", tags=["Authors"])


@router.get("", response_model=List[AuthorResponse])
def list_authors(
    search: Optional[str] = Query(None, description="Search authors by name or phone"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_authors(conn, search=search)


@router.get("/{author_id}", response_model=AuthorDetailResponse)
def get_author(author_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_author_by_id(conn, author_id)


@router.post("", response_model=AuthorDetailResponse, status_code=status.HTTP_201_CREATED)
def create_author(data: AuthorCreate, conn: sqlite3.Connection = Depends(get_db)):
    return services.create_author(conn, data)


@router.put("/{author_id}", response_model=AuthorDetailResponse)
def update_author(author_id: int, data: AuthorUpdate, conn: sqlite3.Connection = Depends(get_db)):
    return services.update_author(conn, author_id, data)


@router.delete("/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_author(author_id: int, conn: sqlite3.Connection = Depends(get_db)):
    services.delete_author(conn, author_id)
    return None
