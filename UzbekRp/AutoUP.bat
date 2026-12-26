@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set "SERVER_EXE=ragemp-server.exe"
set /a RESTART_COUNT=0
set "LAST_ACTION=Waiting"
title AutoUP - RAGE:MP Monitor
color 0A
if not exist "%SERVER_EXE%" (
    echo File not found: %SERVER_EXE% in folder: %cd%
    pause
    exit /b 1
)
:menu
cls
echo ==========================================
echo              AutoUP Monitor
echo ==========================================
echo Folder: %cd%
echo File  : %SERVER_EXE%
echo ------------------------------------------
echo [1] Start monitoring
echo [2] Exit
echo ==========================================
choice /c 12 /n /m "Select: "
if errorlevel 2 exit /b 0
if errorlevel 1 goto loop

:loop
tasklist /FI "IMAGENAME eq %SERVER_EXE%" | find /I "%SERVER_EXE%" >nul
if errorlevel 1 (
    start "" "%cd%\%SERVER_EXE%"
    set /a RESTART_COUNT+=1
    set "LAST_ACTION=Restarted at %time%"
) else (
    set "LAST_ACTION=Server is running (%time%)"
)
cls
echo ==========================================
echo         AutoUP - Monitoring active
echo ==========================================
echo Server      : %SERVER_EXE%
echo Restarts    : %RESTART_COUNT%
echo Status      : %LAST_ACTION%
echo ------------------------------------------
echo [Q] Stop monitoring
echo [R] Refresh screen
echo ==========================================
choice /c QR /n /t 5 /d R >nul
if errorlevel 2 goto loop
if errorlevel 1 goto menu
