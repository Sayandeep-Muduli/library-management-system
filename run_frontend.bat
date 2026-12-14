@echo off
title Library Management System - Frontend
cd /d "%~dp0frontend"
echo Starting Vite React Frontend Development Server on http://localhost:5173...
echo.
call "C:\Program Files\nodejs\npm.cmd" run dev
pause
