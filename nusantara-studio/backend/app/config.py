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

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
FAL_KEY = os.getenv("FAL_KEY", "").strip()
if OPENAI_API_KEY.startswith("sk-...") or OPENAI_API_KEY == "":
    OPENAI_API_KEY = ""
if FAL_KEY in ("", "..."):
    FAL_KEY = ""
else:
    os.environ["FAL_KEY"] = FAL_KEY  # dibaca oleh fal-client

OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o")
OPENAI_TTS_MODEL = os.getenv("OPENAI_TTS_MODEL", "gpt-4o-mini-tts")
FAL_IMAGE_MODEL = os.getenv("FAL_IMAGE_MODEL", "fal-ai/flux/dev")
FAL_VIDEO_MODEL = os.getenv("FAL_VIDEO_MODEL", "fal-ai/kling-video/v2.1/standard/image-to-video")
FAL_CONCURRENCY = max(1, int(os.getenv("FAL_CONCURRENCY", "4")))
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

# Karakter suara narator -> voice OpenAI TTS + instruksi gaya
VOICES = {
    "pria_berwibawa": {"label": "Pria Berwibawa", "voice": "onyx",
                        "instructions": "Narator dokumenter pria yang dalam, berwibawa, tenang dan meyakinkan. Bahasa Indonesia."},
    "pria_santai": {"label": "Pria Santai", "voice": "ash",
                     "instructions": "Narator pria muda yang santai, akrab, seperti kreator TikTok bercerita. Bahasa Indonesia."},
    "wanita_hangat": {"label": "Wanita Hangat", "voice": "nova",
                       "instructions": "Narator wanita yang hangat, lembut dan bersahabat, seperti mendongeng. Bahasa Indonesia."},
    "wanita_misterius": {"label": "Wanita Misterius", "voice": "shimmer",
                          "instructions": "Narator wanita berbisik misterius, pelan, penuh ketegangan. Bahasa Indonesia."},
}

BUILTIN_MUSIC = {
    "hutan-tropis": "Ambient Hutan Tropis",
    "misteri-malam": "Drone Misteri Malam",
    "gamelan-senja": "Nada Pentatonik Senja",
}


def demo_mode() -> dict:
    return {"openai": not OPENAI_API_KEY, "fal": not FAL_KEY}
