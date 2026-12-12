#!/usr/bin/env bash
# Instal (sekali) lalu jalankan Nusantara 3D Story Studio — macOS / Linux
set -e
cd "$(dirname "$0")"
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "FFmpeg belum terpasang. Mencoba memasang..."
  if command -v brew >/dev/null; then brew install ffmpeg
  elif command -v apt-get >/dev/null; then sudo apt-get update && sudo apt-get install -y ffmpeg
  elif command -v dnf >/dev/null; then sudo dnf install -y ffmpeg
  else echo "Pasang FFmpeg secara manual: https://ffmpeg.org/download.html"; exit 1; fi
fi
PY=$(command -v python3 || command -v python)
[ -d .venv ] || "$PY" -m venv .venv
source .venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt
[ -f .env ] || cp .env.example .env
python run.py
