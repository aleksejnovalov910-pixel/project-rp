@echo off
setlocal
cd /d "%~dp0dotnet\resources"
echo Building NeptuneEvo from %CD%...
dotnet build NeptuneEvo.sln -c Debug -p:Platform=x64
if errorlevel 1 goto fail

set DLL=%~dp0dotnet\resources\NeptuneEvo\bin\x64\Debug\netcoreapp3.1\NeptuneEvo.dll
if not exist "%DLL%" goto nodll

echo.
echo SUCCESS
echo DLL: %DLL%
dir "%DLL%" | findstr /i NeptuneEvo.dll
echo.
echo Restart NeptuneEvo resource on server.
pause
exit /b 0

:fail
echo BUILD FAILED - fix errors above
pause
exit /b 1

:nodll
echo BUILD OK but DLL not found at expected path:
echo %DLL%
pause
exit /b 1
