"""Tahap 2 & 3 — Gambar 3D (Fal.ai Flux) lalu Image-to-Video (Kling / Luma via Fal.ai).

Bila FAL_KEY kosong atau sebuah klip gagal dibuat, sistem memakai fallback
animasi kamera "Ken Burns" (push/pan halus) dengan FFmpeg agar video tetap jadi.
"""
import logging
import math
import random
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from .. import config
from .artlock import image_prompt, motion_prompt
from .ffmpeg_utils import run

log = logging.getLogger("studio.visuals")


def _download(url: str, dest: Path) -> Path:
    with requests.get(url, stream=True, timeout=300) as r:
        r.raise_for_status()
        with open(dest, "wb") as f:
            for chunk in r.iter_content(1 << 16):
                f.write(chunk)
    return dest


# ---------------------------------------------------------------- gambar 3D
def generate_image(lock: dict, scene: dict, out_dir: Path) -> dict:
    dest = out_dir / f"scene_{scene['index']:02d}.png"
    prompt = image_prompt(lock, scene)
    if not config.FAL_KEY:
        _placeholder_image(scene, lock, dest)
        return {"path": dest, "url": None, "prompt": prompt}

    import fal_client

    result = fal_client.subscribe(
        config.FAL_IMAGE_MODEL,
        arguments={
            "prompt": prompt,
            "image_size": "portrait_16_9",
            "num_inference_steps": 28,
            "guidance_scale": 3.5,
            "seed": lock["seed"],
            "num_images": 1,
            "enable_safety_checker": True,
            "output_format": "png",
        },
    )
    url = result["images"][0]["url"]
    _download(url, dest)
    return {"path": dest, "url": url, "prompt": prompt}


# ---------------------------------------------------------------- video
def generate_clip(lock: dict, scene: dict, image: dict, out_dir: Path) -> dict:
    dest = out_dir / f"clip_{scene['index']:02d}.mp4"
    if config.FAL_KEY and image.get("url"):
        try:
            import fal_client

            model = config.FAL_VIDEO_MODEL
            args = {"prompt": motion_prompt(lock, scene), "image_url": image["url"]}
            if "kling" in model:
                args.update({"duration": "5", "negative_prompt": "blur, distort, low quality, text, watermark",
                             "cfg_scale": 0.5})
            elif "luma" in model:
                args.update({"aspect_ratio": "9:16"})
            result = fal_client.subscribe(model, arguments=args)
            _download(result["video"]["url"], dest)
            return {"path": dest, "engine": model.split("/")[1] if "/" in model else model}
        except Exception as exc:  # noqa: BLE001
            log.warning("Image-to-video gagal untuk adegan %s (%s); memakai Ken Burns.", scene["index"], exc)
    ken_burns(image["path"], dest, scene.get("camera", "slow push in"), config.SCENE_SECONDS, scene["index"])
    return {"path": dest, "engine": "ken-burns"}


def ken_burns(img: Path, dest: Path, camera: str, seconds: float, idx: int = 0) -> None:
    W, H, fps = config.WIDTH, config.HEIGHT, config.FPS
    frames = int(round(seconds * fps))
    d = max(frames - 1, 1)
    p = f"(on/{d})"
    zin = f"1+0.14*{p}"
    cam = camera.lower()
    if "pull" in cam:
        z, x, y = f"1.14-0.14*{p}", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    elif "left" in cam:
        z, x, y = "1.12", f"(iw-iw/zoom)*(1-{p})", "ih/2-(ih/zoom/2)"
    elif "right" in cam:
        z, x, y = "1.12", f"(iw-iw/zoom)*{p}", "ih/2-(ih/zoom/2)"
    elif "tilt" in cam:
        z, x, y = "1.12", "iw/2-(iw/zoom/2)", f"(ih-ih/zoom)*(1-{p})"
    else:
        z, x, y = zin, "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    vf = (f"scale={W * 2}:{H * 2}:force_original_aspect_ratio=increase,crop={W * 2}:{H * 2},"
          f"zoompan=z='{z}':x='{x}':y='{y}':d={frames}:s={W}x{H}:fps={fps},format=yuv420p")
    run(["-loop", "1", "-i", img, "-vf", vf, "-frames:v", frames, "-c:v", "libx264",
         "-preset", "veryfast", "-crf", "20", dest])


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
