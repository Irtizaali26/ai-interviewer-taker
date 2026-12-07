# Starts the SmartPrep development stack, each service in its own window:
#   model service (:8000), backend API (:5000), website (:5173).
# MongoDB must already be running (Windows service "MongoDB").
# The Android app is started separately with `flutter run` (it needs a device).
#
# Usage: double-click start-dev.bat, or run  .\start-dev.ps1  from this folder.

$root = $PSScriptRoot

function Test-PortInUse($port) {
    return [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

function Start-Service-Window($title, $folder, $command, $port) {
    if (Test-PortInUse $port) {
        Write-Host "  $title already running on port $port - skipped" -ForegroundColor Yellow
        return
    }
    $dir = Join-Path $root $folder
    Start-Process powershell -ArgumentList @(
        "-NoExit",
        "-Command",
        "`$Host.UI.RawUI.WindowTitle = 'SmartPrep - $title'; Set-Location -LiteralPath '$dir'; $command"
    )
    Write-Host "  $title starting on port $port" -ForegroundColor Green
}

Write-Host "Starting SmartPrep..." -ForegroundColor Cyan

$mongo = Get-Service -Name MongoDB -ErrorAction SilentlyContinue
if (-not $mongo -or $mongo.Status -ne "Running") {
    Write-Host "  MongoDB service is not running - start it first (services.msc > MongoDB)." -ForegroundColor Red
}

Start-Service-Window "Model service" "smartprep-model-service" "python -m uvicorn app.main:app --port 8000" 8000
Start-Service-Window "Backend API"   "interview-buddy-backend"  "npm run dev" 5000
Start-Service-Window "Website"       "interview-buddy-frontend" "npm run dev" 5173

Write-Host ""
Write-Host "Website:  http://localhost:5173" -ForegroundColor Cyan
Write-Host "API:      http://localhost:5000/api/health"
Write-Host "Model:    http://localhost:8000/health  (the model takes about a minute to load)"
Write-Host ""
Write-Host "Close a window to stop that service."
