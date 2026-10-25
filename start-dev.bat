@echo off
rem Double-click to start the SmartPrep model service, backend and website.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-dev.ps1"
pause
