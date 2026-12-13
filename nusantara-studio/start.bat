@echo off
REM Instal (sekali) lalu jalankan Nusantara 3D Story Studio — Windows
cd /d "%~dp0"

REM --- Pilih Python 3.10-3.13 (library video belum mendukung 3.14/3.15) ---
set "PY="
for %%V in (3.12 3.13 3.11 3.10) do (
  if not defined PY (
    py -%%V -c "import sys" >nul 2>nul && set "PY=py -%%V"
  )
)
if not defined PY (
  python -c "import sys; sys.exit(0 if (3,10) <= sys.version_info[:2] <= (3,13) else 1)" >nul 2>nul && set "PY=python"
)
if not defined PY (
  echo.
  echo Python 3.10 - 3.13 tidak ditemukan. Versi Python terbaru belum didukung library video.
  echo Ketik perintah berikut di Command Prompt, lalu jalankan start.bat lagi:
  echo.
  echo     py install 3.12
  echo.
  pause
  exit /b
)
echo Memakai: %PY%

where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo FFmpeg belum terpasang. Mencoba memasang lewat winget...
  winget install -e --id Gyan.FFmpeg
  echo Tutup jendela ini, lalu jalankan start.bat sekali lagi agar FFmpeg terbaca.
  pause
  exit /b
)

if not exist .venv ( %PY% -m venv .venv )
call .venv\Scripts\activate.bat
python -m pip install -q --upgrade pip
pip install -q -r requirements.txt
if errorlevel 1 (
  echo.
  echo Gagal memasang library. Hapus folder .venv lalu jalankan start.bat lagi.
  pause
  exit /b
)
if not exist .env copy .env.example .env
python run.py
pause
