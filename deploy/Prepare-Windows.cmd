@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -File "%~dp0Prepare-Windows.ps1"
set "result=%errorlevel%"
if not "%result%"=="0" echo Preparation stopped. If script execution is restricted, consult your administrator.
pause
exit /b %result%
