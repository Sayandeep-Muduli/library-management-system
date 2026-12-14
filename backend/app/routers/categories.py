import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import (
    CategoryCreate,
    CategoryDetailResponse,
    CategoryResponse,
    CategoryUpdate,
)
from app import services

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryResponse])
def list_categories(
    search: Optional[str] = Query(None, description="Search categories by name or description"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_categories(conn, search=search)


@router.get("/{category_id}", response_model=CategoryDetailResponse)
def get_category(category_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_category_by_id(conn, category_id)


@router.post("", response_model=CategoryDetailResponse, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryCreate, conn: sqlite3.Connection = Depends(get_db)):
    return services.create_category(conn, data)


@router.put("/{category_id}", response_model=CategoryDetailResponse)
def update_category(
    category_id: int,
    data: CategoryUpdate,
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.update_category(conn, category_id, data)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, conn: sqlite3.Connection = Depends(get_db)):
    services.delete_category(conn, category_id)
    return None
