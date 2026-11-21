@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Dang khoi dong Kzoro Studio: http://127.0.0.1:8000
py server.py run
pause
