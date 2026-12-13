"""Konfigurasi global Nusantara 3D Story Studio."""
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

FRONTEND_DIR = ROOT / "frontend"
ASSETS_DIR = ROOT / "assets"
FONTS_DIR = ASSETS_DIR / "fonts"
MUSIC_DIR = ASSETS_DIR / "music"
UPLOADS_DIR = ROOT / "uploads"
OUTPUT_DIR = ROOT / "output"
for d in (UPLOADS_DIR, OUTPUT_DIR, MUSIC_DIR):
    d.mkdir(parents=True, exist_ok=True)

# 100% gratis: hanya naskah yang memakai kunci (Google Gemini, tier gratis).
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
if GEMINI_API_KEY in ("", "..."):
    GEMINI_API_KEY = ""
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

# Gambar 3D gratis tanpa kunci: Pollinations.ai (model flux), langsung 1080x1920
POLLINATIONS_URL = "https://image.pollinations.ai/prompt/{prompt}"
POLLINATIONS_MODEL = os.getenv("POLLINATIONS_MODEL", "flux").strip()
IMAGE_CONCURRENCY = max(1, int(os.getenv("IMAGE_CONCURRENCY", "1")))  # tier anonim: 1 permintaan sekaligus
IMAGE_RETRIES = max(1, int(os.getenv("IMAGE_RETRIES", "6")))
IMAGE_TIMEOUT = int(os.getenv("IMAGE_TIMEOUT", "180"))

# Efek gerak 2.5D: model kedalaman Depth Anything V2 (ONNX, gratis, diunduh sekali ~27 MB).
# "auto" = pakai jika bisa diunduh, "off" = selalu perkiraan heuristik.
DEPTH_MODEL = os.getenv("DEPTH_MODEL", "auto").strip().lower()
MOTION_WORKERS = max(1, int(os.getenv("MOTION_WORKERS", "2")))  # adegan yang dirender bersamaan
PORT = int(os.getenv("PORT", "8000"))

# Format video terkunci: vertikal 9:16
WIDTH, HEIGHT, FPS = 1080, 1920, 30
SCENE_SECONDS = 5.0
MIN_SCENES, MAX_SCENES = 12, 15

FONT_BLACK = FONTS_DIR / "Inter-Black.otf"
FONT_BOLD = FONTS_DIR / "Inter-Bold.otf"
SUB_FONT_NAME = "Inter Black"
WATERMARK_TEXT = "Visual 3D = Ilustrasi"

# "Art Direction Lock" — gaya visual yang dikunci untuk semua adegan
STYLE_LOCK = (
    "3D stylized cinematic documentary illustration, Unreal Engine 5 render, "
    "Pixar-quality stylized 3D characters, "
    "dramatic moody lighting, rich cultural & tropical forest textures, "
    "9:16 vertical aspect ratio"
)

MOODS = {
    "misteri": {
        "label": "Misteri & Legenda",
        "tone": "misterius, mencekam namun tetap edukatif, seperti narator dokumenter legenda",
        "lighting": "low-key moonlight, volumetric fog, deep teal and amber shadows",
        "music": "misteri-malam",
    },
    "sejarah": {
        "label": "Sejarah & Budaya",
        "tone": "berwibawa, bangga akan budaya Nusantara, informatif dan hangat",
        "lighting": "golden hour god rays, warm amber haze, epic historical atmosphere",
        "music": "gamelan-senja",
    },
    "alam": {
        "label": "Fakta Alam",
        "tone": "takjub, penuh rasa ingin tahu, seperti dokumenter alam liar",
        "lighting": "soft diffused rainforest light, mist, lush emerald greens, dew highlights",
        "music": "hutan-tropis",
    },
}

# Karakter suara narator -> suara Microsoft Edge TTS (gratis, tanpa kunci) + penyesuaian nada/tempo
VOICES = {
    "pria_berwibawa": {"label": "Pria Berwibawa", "voice": "id-ID-ArdiNeural", "pitch": -6, "rate": -4},
    "pria_santai": {"label": "Pria Santai", "voice": "id-ID-ArdiNeural", "pitch": 0, "rate": 4},
    "wanita_hangat": {"label": "Wanita Hangat", "voice": "id-ID-GadisNeural", "pitch": 0, "rate": 0},
    "wanita_misterius": {"label": "Wanita Misterius", "voice": "id-ID-GadisNeural", "pitch": -5, "rate": -8},
}

BUILTIN_MUSIC = {
    "hutan-tropis": "Ambient Hutan Tropis",
    "misteri-malam": "Drone Misteri Malam",
    "gamelan-senja": "Nada Pentatonik Senja",
}


def demo_mode() -> dict:
    """Tanpa GEMINI_API_KEY hanya naskahnya yang berupa contoh; gambar & suara tetap asli (gratis)."""
    return {"gemini": not GEMINI_API_KEY}
