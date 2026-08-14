@echo off
title BuildMaster ERP - XAMPP Launcher
echo ========================================================
echo        BuildMaster ERP - XAMPP Startup Launcher
echo ========================================================
echo.

REM 1. Check if XAMPP MySQL is running
echo Checking XAMPP MySQL Status...
netstat -o -n -a | findstr ":3306" > nul
if %ERRORLEVEL% equ 0 (
    echo [OK] XAMPP MySQL server detected on port 3306!
) else (
    echo [WARNING] XAMPP MySQL server is NOT detected on port 3306.
    echo Please make sure XAMPP Control Panel is open and MySQL is Started.
    echo System will attempt to start MySQL or fallback cleanly...
    echo.
)

echo.
echo Starting BuildMaster ERP Node Server...
echo Application URL: http://localhost:3000
echo.

cmd /c npm run dev

pause
