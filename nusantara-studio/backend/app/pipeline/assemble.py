"""Tahap 5 — Penggabungan akhir dengan FFmpeg: klip 9:16 + audio + subtitle burn-in + watermark."""
import os
import shutil
from pathlib import Path

from .. import config
from .ffmpeg_utils import duration, run

MAX_SLOWDOWN = 1.6  # klip diperlambat halus maksimal 1.6x, sisanya freeze frame terakhir


def normalize_clip(src: Path, length: float, dest: Path) -> None:
    W, H, fps = config.WIDTH, config.HEIGHT, config.FPS
    d = duration(src)
    factor = min(max(length / d, 0.5), MAX_SLOWDOWN) if d > 0 else 1.0
    vf = (f"setpts={factor:.4f}*PTS,scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,"
          f"crop={W}:{H},fps={fps},tpad=stop_mode=clone:stop_duration={length:.2f},"
          f"trim=duration={length:.3f},setpts=PTS-STARTPTS,setsar=1,format=yuv420p")
    run(["-i", src, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
         "-r", fps, dest])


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
