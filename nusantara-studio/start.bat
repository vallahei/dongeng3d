@echo off
REM Instal (sekali) lalu jalankan Nusantara 3D Story Studio — Windows
cd /d "%~dp0"
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo FFmpeg belum terpasang. Mencoba memasang lewat winget...
  winget install -e --id Gyan.FFmpeg
  echo Tutup jendela ini, buka lagi, lalu jalankan start.bat sekali lagi agar PATH FFmpeg terbaca.
  pause
  exit /b
)
if not exist .venv ( python -m venv .venv )
call .venv\Scripts\activate.bat
python -m pip install -q --upgrade pip
pip install -q -r requirements.txt
if not exist .env copy .env.example .env
python run.py
pause
