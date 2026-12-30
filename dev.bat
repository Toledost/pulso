@echo off
title Pulso - Dev
cd /d "%~dp0"
if exist "C:\nvm4w\nodejs\node.exe" set "PATH=C:\nvm4w\nodejs;%PATH%"
npm run dev
pause
