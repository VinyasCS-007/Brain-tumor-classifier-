@echo off
echo ════════════════════════════════════════════
echo   NeuroScan AI - Frontend Server (React)
echo ════════════════════════════════════════════
echo.

cd /d "%~dp0frontend"

echo [1/2] Installing Node dependencies...
call npm install

echo.
echo [2/2] Starting Vite dev server on http://localhost:3000
echo.
call npm run dev
