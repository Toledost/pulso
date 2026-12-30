@echo off
title Detener Pulso
cd /d "%~dp0"
if exist "%~dp0node\node.exe" set "PATH=%~dp0node;%PATH%"
if exist "C:\nvm4w\nodejs\node.exe" set "PATH=C:\nvm4w\nodejs;%PATH%"
node backend\src\lanzar.js --detener
