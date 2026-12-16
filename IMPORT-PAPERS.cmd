@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS from nodejs.org first. & pause & exit /b 1)
if not exist "incoming-papers" mkdir "incoming-papers"
if not exist "node_modules\yauzl\package.json" (
  call npm ci
  if errorlevel 1 (pause & exit /b 1)
)
call npm run import
if errorlevel 1 (echo Import stopped. Read the error above. No records were added for that failed batch. & pause & exit /b 1)
echo.
echo Review your changes in GitHub Desktop, then commit and push to main.
pause
