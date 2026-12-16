@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS from nodejs.org first. & pause & exit /b 1)
if not exist "node_modules\puppeteer-core\package.json" (
  call npm ci
  if errorlevel 1 (pause & exit /b 1)
)
set "SITE_URL=http://127.0.0.1:8765"
echo Building the local website and downloadable PDFs...
echo When the server starts, open http://127.0.0.1:8765/ in Chrome.
echo Open http://127.0.0.1:8765/studio/ for the local JSON publishing dashboard.
call npm run dev
pause
