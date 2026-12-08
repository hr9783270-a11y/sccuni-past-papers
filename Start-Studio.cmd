@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS first. & pause & exit /b 1)
py -3 -m pip install "PyMuPDF>=1.26,<2" lxml && py -3 dashboard.py
pause
