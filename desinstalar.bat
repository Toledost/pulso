@echo off
set PULSO_CARPETA=%~dp0
cd /d "%USERPROFILE%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%PULSO_CARPETA%desinstalar.ps1" -Carpeta "%PULSO_CARPETA%"
