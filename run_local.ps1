# Sahayog AI - Development Launcher
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "               SAHAYOG AI - NEPAL CRISIS INTELLIGENCE" -ForegroundColor White
Write-Host "                 Second Year Project - LMU / IIC" -ForegroundColor Yellow
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host ""

$root = $PSScriptRoot

Write-Host "[1/2] Starting FastAPI Backend on port 8000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; .\venv\Scripts\activate; python -m uvicorn app.main:app --reload --port 8000 --host 127.0.0.1"

Write-Host "[2/2] Starting Next.js Frontend on port 3000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"

Write-Host ""
Write-Host "Both servers launched in dedicated terminal windows!" -ForegroundColor Cyan
Write-Host "  * Frontend UI : http://localhost:3000" -ForegroundColor White
Write-Host "  * Login Page  : http://localhost:3000/login" -ForegroundColor White
Write-Host "  * Swagger API : http://localhost:8000/docs" -ForegroundColor White
Write-Host ""
Write-Host "Demo Credentials:" -ForegroundColor Yellow
Write-Host "  - Admin       : admin@sahayog.test      / SahayogAdmin2026!"
Write-Host "  - Coordinator : coordinator@sahayog.test / CoordinatorPass2026!"
Write-Host "  - Volunteer   : volunteer@sahayog.test   / VolunteerPass2026!"
Write-Host "  - Citizen     : citizen@sahayog.test     / CitizenPass2026!"
Write-Host "===============================================================================" -ForegroundColor Cyan
