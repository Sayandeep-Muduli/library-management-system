import os
import sqlite3
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from app.database import get_db_path
from app.scripts_runner import ensure_database_initialized
from app.routers import (
    authors,
    books,
    categories,
    copies,
    dashboard,
    fines,
    librarians,
    loans,
    members,
    publishers,
    reservations,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema exists on application startup
    ensure_database_initialized()
    yield


app = FastAPI(
    title="Library Management System API",
    description="A relational database-backed API for complete Library Management using SQLite and FastAPI.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS configuration
raw_cors = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000")
origins = [origin.strip() for origin in raw_cors.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global exception handler for uncaught internal errors (prevents leaking raw stack traces)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # If it's already an HTTPException, FastAPI handles it natively.
    # For unexpected Python exceptions:
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A server error occurred while processing your request. Please try again or check the inputs."},
    )


# Include API Routers under /api
api_prefix = "/api"
app.include_router(dashboard.router, prefix=api_prefix)
app.include_router(books.router, prefix=api_prefix)
app.include_router(authors.router, prefix=api_prefix)
app.include_router(publishers.router, prefix=api_prefix)
app.include_router(categories.router, prefix=api_prefix)
app.include_router(copies.router, prefix=api_prefix)
app.include_router(members.router, prefix=api_prefix)
app.include_router(librarians.router, prefix=api_prefix)
app.include_router(loans.router, prefix=api_prefix)
app.include_router(reservations.router, prefix=api_prefix)
app.include_router(fines.router, prefix=api_prefix)


@app.get("/")
def root():
    return {
        "message": "Library Management System API is running",
        "docs": "/docs",
        "endpoints": f"{api_prefix}/...",
    }
