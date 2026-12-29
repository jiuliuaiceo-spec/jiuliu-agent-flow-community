@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
if not exist "app\studio-sha256.json" goto incomplete
if not exist "launch.py" goto incomplete
if exist "runtime\python.exe" goto embedded
if exist "runtime\" goto damaged

rem Avoid opening the Store or installing anything from a launcher alias.
for %%I in (py.exe) do set "PYLAUNCH=%%~$PATH:I"
if not defined PYLAUNCH goto systempython
if /i not "%PYLAUNCH:\Microsoft\WindowsApps\=%"=="%PYLAUNCH%" goto systempython
"%PYLAUNCH%" -3 -I -B -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>nul
if errorlevel 1 goto systempython
"%PYLAUNCH%" -3 -I -B -X utf8 "launch.py" %*
set "result=%errorlevel%"
if "%result%"=="23" goto systempython
goto finish

:systempython
for %%I in (python.exe) do set "PYTHONLOCAL=%%~$PATH:I"
if not defined PYTHONLOCAL goto prepare
if /i not "%PYTHONLOCAL:\Microsoft\WindowsApps\=%"=="%PYTHONLOCAL%" goto prepare
"%PYTHONLOCAL%" -I -B -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>nul
if errorlevel 1 goto prepare
"%PYTHONLOCAL%" -I -B -X utf8 "launch.py" %*
set "result=%errorlevel%"
if "%result%"=="23" goto prepare
goto finish

:embedded
"runtime\python.exe" -I -B -X utf8 "launch.py" %*
set "result=%errorlevel%"
if "%result%"=="23" goto damaged
goto finish

:prepare
echo 未检测到支持 SQLite FTS5 的 Python 3.11+。可在本文件夹准备运行环境。
echo 准备完成后，请再次双击 Start.cmd。未确认不会下载。
if /i "%~1"=="--check" goto failed
if not exist "Prepare-Windows.cmd" goto incomplete
call ".\Prepare-Windows.cmd"
set "result=%errorlevel%"
if "%result%"=="0" if not exist "runtime\python.exe" set "result=23"
goto done

:incomplete
echo 请将压缩包完整解压到可写目录，再双击 Start.cmd。
goto failed
:damaged
echo 运行环境不完整。请保留原目录和资料，再解压到新的目录运行 Prepare-Windows.cmd。
:failed
set "result=1"
:finish
if not "%result%"=="0" if /i not "%~1"=="--check" pause
:done
popd
exit /b %result%
