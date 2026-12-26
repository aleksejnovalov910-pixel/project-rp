@echo off
setlocal
cd /d "%~dp0"
title LIFE5RP Server
echo.
echo Stopping previous server (if any)...
taskkill /F /IM ragemp-server.exe >nul 2>&1
timeout /t 3 /nobreak >nul

for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr ":22006"') do taskkill /F /PID %%p >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr ":22005"') do taskkill /F /PID %%p >nul 2>&1
timeout /t 1 /nobreak >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "$p='conf.json'; $t=[IO.File]::ReadAllText($p); $t=[regex]::Replace($t,'(\"announce\"\s*:\s*)(true|false)','${1}true'); $t=[regex]::Replace($t,'(\"create-fastdl-snapshot\"\s*:\s*)(true|false)','${1}false'); $t=[regex]::Replace($t,'(\"disable-client-packages-ram-cache\"\s*:\s*)(true|false)','${1}false'); [IO.File]::WriteAllText($p,$t,(New-Object Text.UTF8Encoding $false))"

echo.
echo Starting server... Keep this window open.
echo Boot uses ~25GB RAM briefly - wait until "ready to accept connections".
echo.
ragemp-server.exe
echo.
echo Server stopped. Code=%ERRORLEVEL%
pause