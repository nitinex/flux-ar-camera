@echo off
cd /d "%~dp0"
python camera.py
if errorlevel 1 pause
