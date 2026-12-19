@echo off
cd /d "%~dp0"
if not exist ".meet\Scripts\python.exe" uv venv .meet --python 3.12
.meet\Scripts\python.exe -c "import aiohttp, numpy, PIL, pyvirtualcam, imageio_ffmpeg" 2>nul
if errorlevel 1 uv pip install --python .meet\Scripts\python.exe pyvirtualcam==0.15.0 numpy aiohttp pillow imageio-ffmpeg==0.8.2
if errorlevel 1 exit /b 1
start "" ".meet\Scripts\pythonw.exe" "FluxDesktop\desktop.py" %*
if errorlevel 1 pause
