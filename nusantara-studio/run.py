"""Jalankan server lokal: python run.py"""
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "backend"))

if not shutil.which("ffmpeg"):
    sys.exit("FFmpeg tidak ditemukan. Instal dulu (lihat README.md), lalu jalankan ulang.")

import uvicorn  # noqa: E402

from app import config  # noqa: E402

if __name__ == "__main__":
    print(f"\n  Nusantara 3D Story Studio berjalan di:  http://localhost:{config.PORT}\n")
    uvicorn.run("app.main:app", host="127.0.0.1", port=config.PORT, app_dir=str(Path(__file__).parent / "backend"))
