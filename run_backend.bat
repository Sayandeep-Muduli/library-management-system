@echo off
title Library Management System - Backend
cd /d "%~dp0backend"
echo Starting FastAPI Backend Server on http://127.0.0.1:8000...
echo Swagger API Documentation available at: http://127.0.0.1:8000/docs
echo.
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
pause
