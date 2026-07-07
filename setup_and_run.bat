@echo off
setlocal
echo =======================================================
echo          AutoVal Project Setup and Run Script
echo =======================================================
echo.

:: Check prerequisites
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Git is not installed. Please install Git from https://git-scm.com/
    pause
    exit /b
)

where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed. Please install Python from https://www.python.org/
    pause
    exit /b
)

where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed. Please install Node.js from https://nodejs.org/
    pause
    exit /b
)

set REPO_URL=https://github.com/M02lsayed/Graduation-project.git
set FOLDER_NAME=Graduation-project

if not exist "%FOLDER_NAME%" (
    echo [1/4] Downloading project from GitHub...
    git clone %REPO_URL%
) else (
    echo [1/4] Project folder already exists. Updating...
    cd %FOLDER_NAME%
    git pull
    cd ..
)

cd %FOLDER_NAME%

echo.
echo [2/4] Setting up Python backend environment...
if not exist ".venv" (
    python -m venv .venv
)
call .venv\Scripts\activate.bat
cd server
if exist "requirements.txt" (
    pip install -r requirements.txt
)
cd ..

echo.
echo [3/4] Setting up React frontend environment...
cd client
call npm install
cd ..

echo.
echo [4/4] Starting the application...
call run_server.bat

echo.
echo Installation and startup complete!
pause
