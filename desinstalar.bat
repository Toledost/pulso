@echo off
set PULSO_CARPETA=%~dp0
set PULSO_CARPETA=%PULSO_CARPETA:~0,-1%
cd /d "%USERPROFILE%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%PULSO_CARPETA%\desinstalar.ps1" -Carpeta "%PULSO_CARPETA%"
