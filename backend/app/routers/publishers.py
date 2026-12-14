import sqlite3
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.database import get_db
from app.schemas import (
    PublisherCreate,
    PublisherDetailResponse,
    PublisherResponse,
    PublisherUpdate,
)
from app import services

router = APIRouter(prefix="/publishers", tags=["Publishers"])


@router.get("", response_model=List[PublisherResponse])
def list_publishers(
    search: Optional[str] = Query(None, description="Search publishers by name or email"),
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.get_publishers(conn, search=search)


@router.get("/{publisher_id}", response_model=PublisherDetailResponse)
def get_publisher(publisher_id: int, conn: sqlite3.Connection = Depends(get_db)):
    return services.get_publisher_by_id(conn, publisher_id)


@router.post("", response_model=PublisherDetailResponse, status_code=status.HTTP_201_CREATED)
def create_publisher(data: PublisherCreate, conn: sqlite3.Connection = Depends(get_db)):
    return services.create_publisher(conn, data)


@router.put("/{publisher_id}", response_model=PublisherDetailResponse)
def update_publisher(
    publisher_id: int,
    data: PublisherUpdate,
    conn: sqlite3.Connection = Depends(get_db),
):
    return services.update_publisher(conn, publisher_id, data)


@router.delete("/{publisher_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_publisher(publisher_id: int, conn: sqlite3.Connection = Depends(get_db)):
    services.delete_publisher(conn, publisher_id)
    return None
