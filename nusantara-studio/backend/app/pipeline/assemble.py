"""Tahap 5 — Penggabungan akhir dengan FFmpeg: klip 9:16 + audio + subtitle burn-in + watermark."""
import os
import shutil
from pathlib import Path

from .. import config
from .ffmpeg_utils import duration, run

def concat_clips(clips: list[Path], dest: Path, expected: float | None = None) -> None:
    """Sambung semua klip adegan (Adegan 1..15) dan normalisasi ulang ke 1080x1920 @30fps.

    Di-encode ulang (bukan stream copy) dengan timestamp baru agar tidak ada adegan yang
    'macet' / freeze karena perbedaan timebase antar klip.
    """
    W, H, fps = config.WIDTH, config.HEIGHT, config.FPS
    args, parts = [], []
    for i, c in enumerate(clips):
        args += ["-i", c]
        parts.append(f"[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
                     f"fps={fps},setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v{i}]")
    fc = ";".join(parts) + ";" + "".join(f"[v{i}]" for i in range(len(clips))) + \
        f"concat=n={len(clips)}:v=1:a=0[out]"
    run([*args, "-filter_complex", fc, "-map", "[out]", "-r", fps, "-c:v", "libx264", "-preset", "veryfast",
         "-crf", "16", "-pix_fmt", "yuv420p", dest])
    if expected:
        got = duration(dest)
        if abs(got - expected) > 0.5:
            raise RuntimeError(f"Durasi video gabungan {got:.1f}s tidak sesuai narasi {expected:.1f}s")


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
