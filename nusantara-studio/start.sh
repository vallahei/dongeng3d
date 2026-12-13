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
# Pilih Python 3.10+ (utamakan 3.12-3.14: model kedalaman onnxruntime belum ada untuk 3.15)
PY=""
for v in python3.12 python3.13 python3.14 python3.11 python3.10 python3 python; do
  if command -v "$v" >/dev/null && "$v" -c 'import sys; sys.exit(0 if sys.version_info[:2] >= (3,10) else 1)'; then
    PY=$(command -v "$v"); break
  fi
done
if [ -z "$PY" ]; then echo "Butuh Python 3.10 atau lebih baru (disarankan 3.12): https://www.python.org/downloads/"; exit 1; fi
echo "Memakai: $PY"
[ -d .venv ] || "$PY" -m venv .venv
source .venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt
[ -f .env ] || cp .env.example .env
python run.py
