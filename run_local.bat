@echo off
TITLE Sahayog AI - Local Server Launcher
COLOR 0B
cls
echo ===============================================================================
echo                SAHAYOG AI - NEPAL CRISIS INTELLIGENCE
echo                  Second Year Project - LMU / IIC
echo ===============================================================================
echo.
echo [1/2] Launching Python FastAPI Backend on port 8000...
start "Sahayog AI - FastAPI Backend (Port 8000)" cmd /k "cd /d %~dp0backend && .\venv\Scripts\activate.bat && python -m uvicorn app.main:app --reload --port 8000 --host 127.0.0.1"

echo [2/2] Launching Next.js Frontend on port 3000...
start "Sahayog AI - Next.js Frontend (Port 3000)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ===============================================================================
echo Servers are booting in separate terminal windows!
echo.
echo  * Web Application : http://localhost:3000
echo  * Login Page      : http://localhost:3000/login
echo  * Interactive API : http://localhost:8000/docs
echo.
echo DEMO CREDENTIALS:
echo  - Administrator  : admin@sahayog.test      / SahayogAdmin2026!
echo  - Coordinator    : coordinator@sahayog.test / CoordinatorPass2026!
echo  - Volunteer      : volunteer@sahayog.test   / VolunteerPass2026!
echo  - Citizen        : citizen@sahayog.test     / CitizenPass2026!
echo ===============================================================================
echo Keep the launched terminal windows open while testing. Press any key to exit launcher.
pause >nul
