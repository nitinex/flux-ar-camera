@echo off
cd /d "%~dp0"
if not exist ".meet\Scripts\python.exe" (
 uv venv .meet --python 3.12
 uv pip install --python .meet\Scripts\python.exe pyvirtualcam==0.15.0 numpy aiohttp pillow
)
.meet\Scripts\python.exe AR\meeting.py --open
if errorlevel 1 pause
