@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0"
if exist "runtime\python.exe" (
    "runtime\python.exe" -I -B -X utf8 "launch.py" %*
) else (
    where py.exe >nul 2>nul
    if not errorlevel 1 (
        py.exe -3 -I -B -X utf8 "launch.py" %*
    ) else (
        python.exe -I -B -X utf8 "launch.py" %*
    )
)
set "result=%errorlevel%"
if not "%result%"=="0" pause
popd
exit /b %result%
