"""Pembantu pemanggilan FFmpeg / FFprobe."""
import json
import shutil
import subprocess
from pathlib import Path


class FFmpegError(RuntimeError):
    pass


def ensure_ffmpeg() -> str:
    path = shutil.which("ffmpeg")
    if not path or not shutil.which("ffprobe"):
        raise FFmpegError("FFmpeg/FFprobe tidak ditemukan di PATH. Instal FFmpeg terlebih dahulu.")
    return path


def run(args: list, cwd: Path | None = None) -> None:
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *[str(a) for a in args]]
    proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if proc.returncode != 0:
        tail = (proc.stderr or "").strip()[-1500:]
        raise FFmpegError(f"FFmpeg gagal: {tail}")


def duration(path: Path) -> float:
    proc = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)],
        capture_output=True, text=True,
    )
    try:
        return float(json.loads(proc.stdout)["format"]["duration"])
    except Exception as exc:  # noqa: BLE001
        raise FFmpegError(f"Tidak bisa membaca durasi {path.name}") from exc


def ff_path(p: Path) -> str:
    """Escape path untuk dipakai di dalam argumen filter FFmpeg."""
    s = str(Path(p).resolve()).replace("\\", "/")
    return s.replace(":", r"\:").replace("'", r"\'").replace(",", r"\,")
