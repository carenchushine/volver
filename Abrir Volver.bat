@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Falta Node.js. Se instala gratis desde https://nodejs.org
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4170"
node servidor.mjs
pause
