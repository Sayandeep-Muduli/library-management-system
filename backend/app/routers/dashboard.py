import sqlite3
from fastapi import APIRouter, Depends
from app.database import get_db
from app.schemas import DashboardStats
from app import services

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_stats(conn: sqlite3.Connection = Depends(get_db)):
    """
    Get live aggregate library statistics and overview data.
    """
    return services.get_dashboard_stats(conn)
