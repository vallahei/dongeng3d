"""Efek gerak 2.5D gratis (tanpa AI video, jalan di CPU mana saja).

Setiap gambar adegan dihidupkan dengan beberapa lapisan gerak:

1. Peta kedalaman: dari model Depth Anything V2 (ONNX, ~27 MB, diunduh sekali dan opsional).
   Bila model tidak tersedia, peta kedalaman diperkirakan secara heuristik.
2. Kamera 3D parallax: objek dekat bergeser dan membesar lebih cepat daripada latar,
   sehingga gambar terasa punya ruang (zoom-in, pan, dan zoom-out bergantian).
3. Angin: daun/latar jauh bergoyang pelan (distorsi gelombang lembut).
4. Atmosfer sesuai nuansa: kabut yang mengalir, partikel (kunang-kunang, debu emas, serbuk sari,
   daun gugur), berkas cahaya yang bergerak, kerlip obor, dan vinyet.
"""
from __future__ import annotations

import logging
import math
import subprocess
import threading
from pathlib import Path

import cv2
import numpy as np
import requests
from PIL import Image

from .. import config

log = logging.getLogger("studio.motion")

DEPTH_URL = ("https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/"
             "onnx/model_quantized.onnx")
DEPTH_PATH = config.ASSETS_DIR / "models" / "depth_anything_v2_small_q.onnx"
_depth_lock = threading.Lock()
_depth_session = [None, False]  # [session, sudah dicoba]

OVERSCAN = 1.14  # ruang ekstra di sekeliling frame untuk parallax
LEAF_COLOR = np.array([0.20, 0.30, 0.10], np.float32)

MOOD_FX = {
    "misteri": {"fog": (150, 175, 190), "fog_amt": 0.32, "particles": "fireflies", "rays": 0.0,
                "flicker": 0.06, "vignette": 0.55},
    "sejarah": {"fog": (215, 185, 140), "fog_amt": 0.18, "particles": "dust", "rays": 0.22,
                "flicker": 0.035, "vignette": 0.45},
    "alam": {"fog": (205, 225, 215), "fog_amt": 0.24, "particles": "pollen", "rays": 0.16,
             "flicker": 0.0, "vignette": 0.40},
}


# ------------------------------------------------------------------ kedalaman
def _get_depth_session():
    with _depth_lock:
        if _depth_session[1]:
            return _depth_session[0]
        _depth_session[1] = True
        if config.DEPTH_MODEL == "off":
            return None
        try:
            import onnxruntime as ort

            if not DEPTH_PATH.exists():
                log.info("Mengunduh model kedalaman Depth Anything V2 (sekali saja)…")
                DEPTH_PATH.parent.mkdir(parents=True, exist_ok=True)
                tmp = DEPTH_PATH.with_suffix(".part")
                with requests.get(DEPTH_URL, stream=True, timeout=120) as r:
                    r.raise_for_status()
                    with open(tmp, "wb") as f:
                        for chunk in r.iter_content(1 << 16):
                            f.write(chunk)
                tmp.replace(DEPTH_PATH)
            opts = ort.SessionOptions()
            opts.intra_op_num_threads = 2
            _depth_session[0] = ort.InferenceSession(str(DEPTH_PATH), opts, providers=["CPUExecutionProvider"])
            log.info("Model kedalaman aktif.")
        except Exception as exc:  # noqa: BLE001
            log.warning("Model kedalaman tidak tersedia (%s); memakai perkiraan heuristik.", exc)
            _depth_session[0] = None
        return _depth_session[0]


def _depth_model(rgb: np.ndarray, sess) -> np.ndarray:
    inp = sess.get_inputs()[0]
    size = 518
    x = cv2.resize(rgb, (size, size), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
    x = x.transpose(2, 0, 1)[None]
    out = sess.run(None, {inp.name: x})[0]
    d = np.squeeze(out).astype(np.float32)  # disparitas relatif: besar = dekat
    return cv2.resize(d, (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_CUBIC)


def _depth_heuristic(rgb: np.ndarray) -> np.ndarray:
    """Perkiraan kasar: bagian bawah & area penuh detail = dekat, langit/atas & area halus = jauh."""
    h, w = rgb.shape[:2]
    small = cv2.resize(rgb, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32)
    edges = np.abs(cv2.Laplacian(gray, cv2.CV_32F, ksize=3))
    edges = cv2.GaussianBlur(edges, (0, 0), 12)
    edges /= max(float(np.percentile(edges, 98)), 1e-6)
    yy = np.linspace(0, 1, small.shape[0], dtype=np.float32)[:, None] ** 1.3
    d = 0.62 * np.repeat(yy, small.shape[1], axis=1) + 0.38 * np.clip(edges, 0, 1)
    return cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)


def estimate_depth(rgb: np.ndarray) -> tuple[np.ndarray, str]:
    sess = _get_depth_session()
    src = "heuristik"
    d = None
    if sess is not None:
        try:
            d = _depth_model(rgb, sess)
            src = "depth-anything-v2"
        except Exception as exc:  # noqa: BLE001
            log.warning("Estimasi kedalaman gagal (%s); memakai heuristik.", exc)
    if d is None:
        d = _depth_heuristic(rgb)
    lo, hi = np.percentile(d, 2), np.percentile(d, 98)
    d = np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)
    # haluskan agar tidak ada sobekan di tepi objek saat parallax
    d = cv2.GaussianBlur(d, (0, 0), max(rgb.shape[1] / 160, 3))
    return d.astype(np.float32), src


# ------------------------------------------------------------------ tekstur atmosfer
def _noise_texture(w: int, h: int, rng: np.random.Generator, scale: float) -> np.ndarray:
    """Tekstur kabut lembut (fraktal sederhana), nilai 0..1."""
    acc = np.zeros((h, w), np.float32)
    amp, total = 1.0, 0.0
    for octave in range(4):
        sw, sh = max(2, int(w / (scale / 2 ** octave))), max(2, int(h / (scale / 2 ** octave)))
        n = rng.random((sh, sw), dtype=np.float32)
        acc += amp * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
        total += amp
        amp *= 0.5
    acc /= total
    acc = cv2.GaussianBlur(acc, (0, 0), 6)
    lo, hi = np.percentile(acc, 5), np.percentile(acc, 95)
    return np.clip((acc - lo) / max(hi - lo, 1e-6), 0, 1)


def _rays_texture(w: int, h: int, rng: np.random.Generator) -> np.ndarray:
    """Berkas cahaya diagonal dari kiri/kanan atas."""
    tex = np.zeros((h, w), np.float32)
    for _ in range(7):
        x = rng.uniform(-0.2, 1.2) * w
        width = rng.uniform(0.02, 0.07) * w
        cv2.line(tex, (int(x), -10), (int(x - 0.55 * h), h + 10), float(rng.uniform(0.4, 1.0)), int(width))
    tex = cv2.GaussianBlur(tex, (0, 0), w / 40)
    fade = np.linspace(1.0, 0.15, h, dtype=np.float32)[:, None]
    return tex * fade


def _vignette(w: int, h: int, strength: float) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    v = 1 - strength * np.clip((r - 0.55) / 0.85, 0, 1) ** 1.6
    return v[..., None].astype(np.float32)


class _Particles:
    def __init__(self, kind: str, w: int, h: int, rng: np.random.Generator):
        self.kind, self.w, self.h, self.rng = kind, w, h, rng
        n = {"fireflies": 38, "dust": 70, "pollen": 55}.get(kind, 40)
        self.p = rng.random((n, 2)).astype(np.float32) * np.array([w, h], np.float32)
        self.phase = rng.random(n).astype(np.float32) * 6.283
        self.size = rng.uniform(1.0, 3.2, n).astype(np.float32)
        self.depth = rng.random(n).astype(np.float32)
        if kind == "fireflies":
            self.color = np.array([170, 255, 120], np.float32) / 255
            self.vel = rng.normal(0, 6, (n, 2)).astype(np.float32)
        elif kind == "dust":
            self.color = np.array([255, 225, 160], np.float32) / 255
            self.vel = np.stack([rng.normal(6, 3, n), rng.normal(-3, 2, n)], 1).astype(np.float32)
        else:
            self.color = np.array([245, 250, 230], np.float32) / 255
            self.vel = np.stack([rng.normal(4, 3, n), rng.normal(10, 4, n)], 1).astype(np.float32)
        # daun gugur untuk nuansa alam
        self.leaves = None
        if kind == "pollen":
            m = 7
            self.leaves = {
                "p": rng.random((m, 2)).astype(np.float32) * np.array([w, h], np.float32),
                "v": np.stack([rng.normal(10, 4, m), rng.uniform(22, 40, m)], 1).astype(np.float32),
                "ph": rng.random(m).astype(np.float32) * 6.283,
                "s": rng.uniform(5, 9, m).astype(np.float32),
            }

    def render(self, t: float) -> np.ndarray:
        """Lapisan partikel (float 0..1, RGB) pada resolusi kerja kecil."""
        w, h = self.w, self.h
        layer = np.zeros((h, w, 3), np.float32)
        wob = np.stack([np.sin(self.phase + t * 1.3) * 9, np.cos(self.phase * 1.7 + t * 1.1) * 7], 1)
        pos = (self.p + self.vel * t + wob) % np.array([w, h], np.float32)
        if self.kind == "fireflies":
            glow = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(self.phase * 3 + t * (2 + self.depth * 3))) ** 3
        else:
            glow = 0.35 + 0.35 * (0.5 + 0.5 * np.sin(self.phase + t * 0.8))
        for (x, y), s, g in zip(pos, self.size, glow):
            cv2.circle(layer, (int(x), int(y)), max(1, int(round(s))), (self.color * g).tolist(), -1, cv2.LINE_AA)
        if self.kind == "fireflies":
            halo = cv2.GaussianBlur(layer, (0, 0), 5) * 2.2
            layer = layer + halo
        else:
            layer = cv2.GaussianBlur(layer, (0, 0), 0.8)
        return layer

    def render_leaves(self, t: float):
        """Daun gugur (warna, alpha) atau None."""
        if self.leaves is None:
            return None
        w, h, L = self.w, self.h, self.leaves
        alpha = np.zeros((h, w), np.float32)
        lp = (L["p"] + L["v"] * t) % np.array([w, h], np.float32)
        for (x, y), s, ph in zip(lp, L["s"], L["ph"]):
            x += math.sin(ph + t * 1.6) * 14
            ang = math.degrees(math.sin(ph * 2 + t * 2.2)) * 1.5
            cv2.ellipse(alpha, (int(x), int(y)), (int(s), int(s * 0.45)), ang, 0, 360, 0.92, -1, cv2.LINE_AA)
        return alpha


# ------------------------------------------------------------------ kamera
def _ease(t: float) -> float:
    return (1 - math.cos(math.pi * min(max(t, 0.0), 1.0))) / 2


def _camera(move: str, t: float) -> tuple[float, float, float, float]:
    """(zoom, pan_x -1..1, pan_y -1..1, dolly 0..1) pada t (0..1)."""
    e = _ease(t)
    if move == "zoom-out":
        return 1.10 - 0.10 * e, 0.0, 0.0, 1.0 - e
    if move == "pan-right":
        return 1.03, -1 + 2 * e, 0.0, 0.35 * e
    if move == "pan-left":
        return 1.03, 1 - 2 * e, 0.0, 0.35 * e
    return 1.0 + 0.10 * e, 0.0, 0.15 * e, e  # zoom-in (dolly maju)


# ------------------------------------------------------------------ render
def render_scene(img: Path, dest: Path, move: str, seconds: float, mood: str, seed: int = 0) -> str:
    """Render satu adegan bergerak 2.5D ke MP4 1080x1920@30fps. Mengembalikan sumber peta kedalaman."""
    W, H, fps = config.WIDTH, config.HEIGHT, config.FPS
    frames = max(int(round(seconds * fps)), 2)
    fx = MOOD_FX.get(mood, MOOD_FX["alam"])
    rng = np.random.default_rng(seed)

    # Sumber: potong 9:16 lalu perbesar dengan overscan agar parallax tidak menampakkan tepi
    src = np.asarray(Image.open(img).convert("RGB"))
    sh, sw = src.shape[:2]
    if sw / sh > W / H:
        cw = int(sh * W / H)
        src = src[:, (sw - cw) // 2:(sw - cw) // 2 + cw]
    else:
        ch = int(sw * H / W)
        src = src[(sh - ch) // 2:(sh - ch) // 2 + ch]
    Ws, Hs = int(W * OVERSCAN), int(H * OVERSCAN)
    src = cv2.resize(src, (Ws, Hs), interpolation=cv2.INTER_LANCZOS4)
    depth, depth_src = estimate_depth(src)

    # Koordinat keluaran relatif ke pusat
    xs = np.arange(W, dtype=np.float32) - W / 2
    ys = np.arange(H, dtype=np.float32) - H / 2
    cx, cy = Ws / 2, Hs / 2
    margin_x, margin_y = (Ws - W) / 2, (Hs - H) / 2
    # bobot angin: hanya bagian atas (pepohonan/langit) yang bergoyang
    top_w = np.clip(1.1 - (ys + H / 2) / H * 1.3, 0, 1)[:, None].astype(np.float32)
    row_phase = ys / H * 5.0

    # Lapisan atmosfer dihitung pada resolusi 1/2 lalu digabung jadi: hasil = frame * M + A
    w2, h2 = W // 2, H // 2
    fog = _noise_texture(w2 * 2, h2, rng, scale=w2 / 3)
    fog_col = np.array(fx["fog"], np.float32)  # 0..255
    rays = _rays_texture(w2, h2, rng) if fx["rays"] > 0 else None
    ray_col = np.array([255, 235, 190], np.float32) * fx["rays"]
    parts = _Particles(fx["particles"], w2, h2, rng)
    vign = _vignette(w2, h2, fx["vignette"])[..., 0]
    flick_ph = rng.random(3) * 6.283
    leaf_col = LEAF_COLOR * 255

    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", "18", "-pix_fmt", "yuv420p", str(dest)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        for n in range(frames):
            t = n / (frames - 1)
            sec = n / fps
            z, px, py, dolly = _camera(move, t)
            ox, oy = px * margin_x * 0.55, py * margin_y * 0.55
            # pemetaan dasar (tanpa parallax) bersifat affine -> kedalaman per piksel keluaran
            M_aff = np.float32([[1 / z, 0, cx + ox - (W / 2) / z], [0, 1 / z, cy + oy - (H / 2) / z]])
            d = cv2.warpAffine(depth, M_aff, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                               borderMode=cv2.BORDER_REFLECT)
            dc = d - 0.5
            # parallax: objek dekat bergeser berlawanan arah kamera & membesar saat dolly maju
            par = 0.055 * W
            grow = 1.0 - (dolly * 0.07) * d
            bx = (ox + xs / z)[None, :]   # relatif ke pusat sumber
            by = (oy + ys / z)[:, None]
            mx = (bx - (px * par) * dc) * grow + cx
            my = (by - (py * par) * dc) * grow + cy
            # angin: latar jauh bagian atas bergoyang pelan
            sway = (1 - d) * top_w
            mx += sway * (1.6 * np.sin(sec * 1.7 + row_phase))[:, None].astype(np.float32)
            my += sway * (0.6 * np.cos(sec * 1.3 + row_phase * 0.7))[:, None].astype(np.float32)
            frame = cv2.remap(src, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

            # ---- atmosfer pada 1/2 resolusi
            d2 = cv2.resize(d, (w2, h2), interpolation=cv2.INTER_AREA)
            off = int((sec * 11) % w2)
            a = fog[:, off:off + w2] * (fx["fog_amt"] * (0.35 + 0.65 * (1 - d2)))
            Mx = 1 - a                                   # pengali (1 kanal)
            A = a[..., None] * fog_col                   # penambah (RGB)
            if rays is not None:
                shift = int(math.sin(sec * 0.35) * w2 * 0.05)
                r2 = np.roll(rays, shift, axis=1) * (0.75 + 0.25 * math.sin(sec * 0.9))
                A += r2[..., None] * ray_col
            A += parts.render(sec) * 235.0
            leaves = parts.render_leaves(sec)
            if leaves is not None:
                Mx *= 1 - leaves
                A = A * (1 - leaves)[..., None] + leaves[..., None] * leaf_col
            g = vign
            if fx["flicker"]:
                g = g * (1 + fx["flicker"] * (0.6 * math.sin(sec * 7.3 + flick_ph[0])
                                              + 0.4 * math.sin(sec * 13.1 + flick_ph[1])))
            Mx = Mx * g
            A *= g[..., None]
            Mf = cv2.resize(Mx, (W, H), interpolation=cv2.INTER_LINEAR)
            Af = cv2.resize(A, (W, H), interpolation=cv2.INTER_LINEAR)
            out = cv2.add(cv2.multiply(frame.astype(np.float32), cv2.merge([Mf, Mf, Mf])), Af)
            proc.stdin.write(np.clip(out, 0, 255, out=out).astype(np.uint8).tobytes())
        proc.stdin.close()
    except BrokenPipeError:
        pass
    err = proc.stderr.read().decode(errors="ignore")
    if proc.wait() != 0:
        raise RuntimeError(f"FFmpeg gagal merender efek gerak: {err[-800:]}")
    return depth_src
