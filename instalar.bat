@echo off
cd /d "%~dp0"
if exist "%~dp0node\node.exe" set "PATH=%~dp0node;%PATH%"
if exist "C:\nvm4w\nodejs\node.exe" set "PATH=C:\nvm4w\nodejs;%PATH%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar.ps1" %*
