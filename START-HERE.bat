@echo off
cd /d "%~dp0"
title Study Hub
echo ============================================================
echo   Study Hub - opening the site on this computer
echo   A browser tab will open at http://localhost:8000
echo   To stop the site: close this window.
echo ============================================================
echo.
start "" http://localhost:8000/index.html
python -m http.server 8000 --bind 127.0.0.1 2>nul || py -m http.server 8000 --bind 127.0.0.1
