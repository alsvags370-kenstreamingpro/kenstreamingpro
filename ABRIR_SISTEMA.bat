@echo off
title Servidor KenStore Pro (No cerrar mientras uses el sistema)
cd /d "%~dp0"
start "" /min powershell -NoProfile -Command "Start-Sleep -Seconds 1; Start-Process 'http://localhost:8095/'"
python -m http.server 8095
pause
