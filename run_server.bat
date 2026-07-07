@echo off
echo =======================================================
echo          Starting Full Project (Backend + Frontend)
echo =======================================================

echo [1/2] Starting Python FastAPI Backend...
start "Backend Server" cmd /k "call "%~dp0.venv\Scripts\activate.bat" && cd "%~dp0server" && python -m uvicorn main:app --reload --port 8000"

echo Waiting for the backend to be fully ready (Loading AI Models and Data)...
:wait_loop
curl -s http://localhost:8000/api/health >nul 2>&1
if %errorlevel% neq 0 (
    timeout /t 1 /nobreak >nul
    goto wait_loop
)

echo.
echo Backend is 100%% ready!
echo [2/2] Starting React Frontend...
start "Frontend Server" cmd /k "cd "%~dp0client" && npm start"

echo.
echo Both servers have been launched! 
echo The website will automatically open in your browser.
echo You can close this window now.
pause >nul
