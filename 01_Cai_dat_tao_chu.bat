@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========== KZORO - CAI DAT VA TAO CHU ==========
py -m pip install -r requirements.txt
if errorlevel 1 goto :err
py server.py setup-admin
if errorlevel 1 goto :err
echo Hoan tat. Hay chay file 02_Chay_Kzoro.bat
pause
exit /b 0
:err
echo Co loi. Kiem tra Python da duoc cai dat chua.
pause
exit /b 1
