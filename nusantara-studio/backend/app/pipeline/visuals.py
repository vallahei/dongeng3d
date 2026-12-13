"""Tahap 2 & 4 — Gambar 3D gratis (Pollinations.ai, model flux) dan animasi kamera sinematik (FFmpeg).

Gambar diunduh langsung dalam ukuran 1080x1920 (9:16) tanpa API key. Bila server sibuk,
unduhan diulang otomatis dengan jeda bertahap. Setiap gambar lalu dinormalisasi ke 1080x1920
dan dihidupkan dengan gerakan kamera halus (zoom-in, pan, zoom-out bergantian) yang durasinya
mengikuti panjang narasi adegan masing-masing.
"""
import io
import logging
import math
import random
import time
import urllib.parse
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from .. import config
from .artlock import image_prompt, simple_prompt

log = logging.getLogger("studio.visuals")
_last_request = [0.0]
_service_down = [False]  # pemutus sirkuit: jika satu adegan gagal total, adegan lain cukup dicoba sekali
MIN_GAP = 2.0  # detik antar permintaan agar ramah terhadap tier gratis


# ---------------------------------------------------------------- gambar 3D
def pollinations_url(prompt: str, seed: int) -> str:
    q = urllib.parse.quote(prompt, safe="")
    params = urllib.parse.urlencode({
        "width": config.WIDTH, "height": config.HEIGHT, "model": config.POLLINATIONS_MODEL,
        "nologo": "true", "seed": seed, "private": "true",
    })
    return config.POLLINATIONS_URL.format(prompt=q) + "?" + params


def generate_image(lock: dict, scene: dict, out_dir: Path) -> dict:
    dest = out_dir / f"scene_{scene['index']:02d}.png"
    prompt = image_prompt(lock, scene)
    attempts = 1 if _service_down[0] else config.IMAGE_RETRIES
    for attempt in range(attempts):
        # Dua percobaan terakhir memakai prompt lebih sederhana (bila prompt panjang ditolak/timeout)
        use = prompt if attempt < max(2, attempts - 2) else simple_prompt(lock, scene)
        try:
            _download_image(pollinations_url(use, lock["seed"]), dest)
            _service_down[0] = False
            return {"path": dest, "prompt": use, "engine": f"pollinations/{config.POLLINATIONS_MODEL}"}
        except _Retry as exc:
            if attempt == attempts - 1:
                break
            wait = min(exc.wait or 5 * 2 ** attempt, 45)
            log.warning("Pollinations sibuk untuk adegan %s (%s); coba lagi %s/%s dalam %ss.",
                        scene["index"] + 1, exc, attempt + 1, attempts, wait)
            time.sleep(wait)
    _service_down[0] = True
    log.warning("Adegan %s gagal diunduh setelah %s percobaan; memakai gambar cadangan.", scene["index"] + 1, attempts)
    _placeholder_image(scene, lock, dest)
    return {"path": dest, "prompt": prompt, "engine": "placeholder"}


class _Retry(Exception):
    def __init__(self, msg: str, wait: float | None = None):
        super().__init__(msg)
        self.wait = wait


def _download_image(url: str, dest: Path) -> None:
    gap = time.time() - _last_request[0]
    if gap < MIN_GAP:
        time.sleep(MIN_GAP - gap)
    _last_request[0] = time.time()
    try:
        r = requests.get(url, timeout=config.IMAGE_TIMEOUT, headers={"User-Agent": "NusantaraStoryStudio/1.0"})
    except requests.RequestException as exc:
        raise _Retry(type(exc).__name__) from exc
    if r.status_code != 200:
        retry_after = r.headers.get("Retry-After")
        wait = float(retry_after) if retry_after and retry_after.isdigit() else None
        raise _Retry(f"HTTP {r.status_code}", wait)
    if not r.headers.get("Content-Type", "").startswith("image/"):
        raise _Retry(f"bukan gambar ({r.headers.get('Content-Type')})")
    try:
        img = Image.open(io.BytesIO(r.content)).convert("RGB")
    except Exception as exc:  # noqa: BLE001
        raise _Retry("gambar rusak") from exc
    if min(img.size) < 256:
        raise _Retry(f"gambar terlalu kecil {img.size}")
    img.save(dest)


# ---------------------------------------------------------------- gerakan kamera
CAMERA_MOVES = ["zoom-in", "pan-right", "zoom-out", "pan-left"]


def camera_move_for(index: int) -> str:
    """Gerakan kamera bergantian per adegan agar video terasa dinamis."""
    return CAMERA_MOVES[index % len(CAMERA_MOVES)]


def _ease(t: float) -> float:
    """Kurva ease-in-out (sinus) agar kamera mulai & berhenti dengan lembut."""
    return (1 - math.cos(math.pi * min(max(t, 0.0), 1.0))) / 2


def _camera_path(move: str, t: float) -> tuple[float, float, float]:
    """(zoom, posisi_x 0..1, posisi_y 0..1) pada waktu t (0..1)."""
    e = _ease(t)
    if move == "zoom-out":
        return 1.18 - 0.18 * e, 0.5, 0.5
    if move == "pan-right":
        return 1.14 + 0.03 * e, 0.08 + 0.84 * e, 0.5
    if move == "pan-left":
        return 1.14 + 0.03 * e, 0.92 - 0.84 * e, 0.5
    return 1.0 + 0.18 * e, 0.5, 0.45 + 0.05 * e  # zoom-in, sedikit turun ke subjek


def camera_motion(img: Path, dest: Path, move: str, seconds: float) -> None:
    """Hidupkan gambar diam dengan gerakan kamera sinematik halus selama `seconds` (= durasi narasi).

    Setiap frame dirender dengan transformasi sub-piksel (Pillow, sumber di-upscale Lanczos) lalu dialirkan ke FFmpeg,
    sehingga zoom/pan benar-benar mulus tanpa getaran pembulatan piksel ala filter zoompan.
    """
    import subprocess

    W, H, fps = config.WIDTH, config.HEIGHT, config.FPS
    frames = max(int(round(seconds * fps)), 2)
    src = Image.open(img).convert("RGB")
    # Area dasar: potongan 9:16 terbesar dari gambar sumber (gpt-image-1 = 2:3 -> dipotong ke 9:16)
    sw, sh = src.size
    if sw / sh > W / H:
        bw, bh = sh * W / H, float(sh)
    else:
        bw, bh = float(sw), sw * H / W
    # Upscale sekali ke resolusi lebih tinggi agar detail tetap tajam saat zoom
    scale = max(1.0, 1.25 * W / bw)
    if scale > 1.0:
        src = src.resize((round(sw * scale), round(sh * scale)), Image.LANCZOS)
        sw, sh, bw, bh = src.size[0], src.size[1], bw * scale, bh * scale
    ox, oy = (sw - bw) / 2, (sh - bh) / 2

    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", "18", "-pix_fmt", "yuv420p", str(dest)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        for n in range(frames):
            z, px, py = _camera_path(move, n / (frames - 1))
            cw, ch = bw / z, bh / z
            x0 = ox + (bw - cw) * px
            y0 = oy + (bh - ch) * py
            frame = src.transform((W, H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), Image.BILINEAR)
            proc.stdin.write(frame.tobytes())
        proc.stdin.close()
    except BrokenPipeError:
        pass
    err = proc.stderr.read().decode(errors="ignore")
    if proc.wait() != 0:
        raise RuntimeError(f"FFmpeg gagal membuat animasi kamera: {err[-800:]}")


# ---------------------------------------------------------------- placeholder demo
_PALETTES = {
    "misteri": [(8, 18, 30), (22, 52, 62), (196, 140, 60)],
    "sejarah": [(30, 16, 8), (120, 62, 20), (240, 180, 90)],
    "alam": [(6, 28, 18), (24, 96, 60), (190, 230, 160)],
}


def _placeholder_image(scene: dict, lock: dict, dest: Path) -> None:
    """Ilustrasi cadangan bergaya siluet hutan tropis (dipakai bila Pollinations tidak bisa diakses)."""
    W, H = 1080, 1920
    mood = next((k for k, v in config.MOODS.items() if v["lighting"] == lock["lighting"]), "alam")
    top, mid, glow = _PALETTES[mood]
    rnd = random.Random(lock["seed"] + scene["index"] * 97)
    img = Image.new("RGB", (W, H))
    px = ImageDraw.Draw(img)
    for yy in range(H):
        t = yy / H
        c = tuple(int(top[i] + (mid[i] - top[i]) * math.sin(t * math.pi / 2)) for i in range(3))
        px.line([(0, yy), (W, yy)], fill=c)
    # bulan / matahari
    glow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow_layer)
    cx, cy, r = rnd.randint(250, 830), rnd.randint(350, 700), rnd.randint(90, 150)
    for k in range(8, 0, -1):
        g.ellipse([cx - r * k / 3, cy - r * k / 3, cx + r * k / 3, cy + r * k / 3], fill=(*glow, 18))
    g.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*glow, 230))
    img.paste(glow_layer.filter(ImageFilter.GaussianBlur(6)), (0, 0), glow_layer.filter(ImageFilter.GaussianBlur(6)))
    # lapisan siluet pepohonan
    for layer in range(4):
        shade = tuple(int(top[i] * (0.9 - layer * 0.2)) for i in range(3))
        base = int(H * (0.55 + layer * 0.1))
        pts = [(0, H)]
        x = 0
        while x <= W:
            pts.append((x, base - rnd.randint(40, 260 - layer * 40)))
            x += rnd.randint(40, 120)
        pts += [(W, H)]
        px.polygon(pts, fill=shade)
        for _ in range(3 + layer):
            tx = rnd.randint(0, W)
            th = rnd.randint(300, 700)
            px.rectangle([tx - 10 - layer * 4, base - th, tx + 10 + layer * 4, H], fill=shade)
            px.ellipse([tx - 160, base - th - 120, tx + 160, base - th + 120], fill=shade)
    img = img.filter(ImageFilter.GaussianBlur(1.2))
    d = ImageDraw.Draw(img)
    try:
        f_big = ImageFont.truetype(str(config.FONT_BLACK), 64)
        f_small = ImageFont.truetype(str(config.FONT_BOLD), 34)
    except OSError:
        f_big = f_small = ImageFont.load_default()
    d.text((W / 2, 330), f"ADEGAN {scene['index'] + 1}", font=f_big, fill=(255, 255, 255), anchor="mm",
           stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W / 2, 400), "gambar cadangan · server gambar sibuk", font=f_small, fill=(230, 230, 230), anchor="mm",
           stroke_width=3, stroke_fill=(0, 0, 0))
    img.save(dest)
