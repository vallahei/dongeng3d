"""Tahap 2 & 4 — Gambar 3D (OpenAI Images API) dan animasi kamera sinematik (FFmpeg).

Gambar dibuat dengan dall-e-3 (1024x1792, 9:16) atau gpt-image-1 (1024x1536, dipotong ke 9:16).
Setiap gambar lalu dihidupkan dengan gerakan kamera halus (zoom-in, pan, zoom-out bergantian)
yang durasinya mengikuti panjang narasi adegan masing-masing.
"""
import base64
import logging
import math
import random
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from .. import config
from .artlock import image_prompt, simple_prompt

log = logging.getLogger("studio.visuals")

IMAGE_SIZES = {"dall-e-3": "1024x1792"}  # model lain (gpt-image-1, dst.) memakai 1024x1536
DEFAULT_QUALITY = {"dall-e-3": "hd", "gpt-image-1": "high"}


# ---------------------------------------------------------------- gambar 3D
def generate_image(lock: dict, scene: dict, out_dir: Path) -> dict:
    dest = out_dir / f"scene_{scene['index']:02d}.png"
    prompt = image_prompt(lock, scene)
    if not config.OPENAI_API_KEY:
        _placeholder_image(scene, lock, dest)
        return {"path": dest, "prompt": prompt, "engine": "placeholder"}

    from openai import BadRequestError, OpenAI

    client = OpenAI(api_key=config.OPENAI_API_KEY)
    model = config.OPENAI_IMAGE_MODEL
    try:
        revised = _openai_image(client, model, prompt, dest)
    except BadRequestError as exc:
        # Biasanya karena filter konten: coba lagi dengan prompt yang lebih sederhana
        log.warning("Gambar adegan %s ditolak (%s); mencoba prompt sederhana.", scene["index"], exc)
        prompt = simple_prompt(lock, scene)
        try:
            revised = _openai_image(client, model, prompt, dest)
        except BadRequestError as exc2:
            log.warning("Adegan %s tetap ditolak (%s); memakai placeholder.", scene["index"], exc2)
            _placeholder_image(scene, lock, dest)
            return {"path": dest, "prompt": prompt, "engine": "placeholder"}
    return {"path": dest, "prompt": prompt, "revised_prompt": revised, "engine": model}


def _openai_image(client, model: str, prompt: str, dest: Path) -> str | None:
    kwargs = {
        "model": model,
        "prompt": prompt[:3900],
        "size": IMAGE_SIZES.get(model, "1024x1536"),
        "n": 1,
    }
    quality = config.OPENAI_IMAGE_QUALITY or DEFAULT_QUALITY.get(model)
    if quality:
        kwargs["quality"] = quality
    if model == "dall-e-3":
        kwargs["style"] = "vivid"
        kwargs["response_format"] = "b64_json"
    resp = client.images.generate(**kwargs)
    item = resp.data[0]
    if getattr(item, "b64_json", None):
        dest.write_bytes(base64.b64decode(item.b64_json))
    elif getattr(item, "url", None):
        r = requests.get(item.url, timeout=120)
        r.raise_for_status()
        dest.write_bytes(r.content)
    else:
        raise RuntimeError("OpenAI Images tidak mengembalikan gambar.")
    return getattr(item, "revised_prompt", None)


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
    """Ilustrasi placeholder bergaya siluet hutan tropis (mode demo)."""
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
    d.text((W / 2, 400), "mode demo · gambar placeholder", font=f_small, fill=(230, 230, 230), anchor="mm",
           stroke_width=3, stroke_fill=(0, 0, 0))
    img.save(dest)
