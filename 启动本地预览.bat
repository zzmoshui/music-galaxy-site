@echo off
set PORT=8090
cd /d "%~dp0"
echo ================================================
echo   Music Style Galaxy - Local Preview Server
echo   Opening: http://localhost:%PORT%/
echo   Keep this window OPEN. Close it to stop.
echo ================================================
set PY=
where python >nul 2>nul && set PY=python
if not defined PY ( where py >nul 2>nul && set PY=py )
if not defined PY ( where python3 >nul 2>nul && set PY=python3 )
if not defined PY (
  echo [ERROR] Python not found. Install Python and tick "Add python.exe to PATH".
  pause
  exit /b
)
start "" "http://localhost:%PORT%/"
%PY% -m http.server %PORT%
