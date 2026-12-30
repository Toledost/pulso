@echo off
cd /d "%~dp0"
set PULSO_CARPETA=%~dp0
powershell -ExecutionPolicy Bypass -File "%~dp0desinstalar.ps1"
