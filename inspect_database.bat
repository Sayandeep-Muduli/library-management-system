@echo off
title Library Management System - Database Inspector
cd /d "%~dp0backend"
.\.venv\Scripts\python.exe -m scripts.inspect_db
pause
