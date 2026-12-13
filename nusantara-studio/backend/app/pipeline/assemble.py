"""Tahap 5 — Penggabungan akhir dengan FFmpeg: klip 9:16 + audio + subtitle burn-in + watermark."""
import os
import shutil
from pathlib import Path

from .. import config
from .ffmpeg_utils import run

def concat_clips(clips: list[Path], dest: Path) -> None:
    lst = dest.with_suffix(".txt")
    lst.write_text("".join(f"file '{c.resolve().as_posix()}'\n" for c in clips), encoding="utf-8")
    run(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", dest])


def _link_fonts(job_dir: Path) -> None:
    fonts = job_dir / "fonts"
    if fonts.exists():
        return
    try:
        os.symlink(config.FONTS_DIR, fonts, target_is_directory=True)
    except OSError:
        shutil.copytree(config.FONTS_DIR, fonts)


def final_render(job_dir: Path, video: Path, audio: Path, ass: Path, dest: Path) -> None:
    _link_fonts(job_dir)
    (job_dir / "watermark.txt").write_text(config.WATERMARK_TEXT, encoding="utf-8")
    vf = (
        f"ass={ass.name}:fontsdir=fonts,"
        "drawtext=fontfile=fonts/Inter-Bold.otf:textfile=watermark.txt:"
        "fontsize=30:fontcolor=white@0.88:x=44:y=150:"
        "box=1:boxcolor=black@0.38:boxborderw=12:shadowcolor=black@0.6:shadowx=2:shadowy=2"
    )
    run(["-i", video.name, "-i", audio.name, "-vf", vf, "-map", "0:v", "-map", "1:a",
         "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-profile:v", "high", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", dest.name], cwd=job_dir)
