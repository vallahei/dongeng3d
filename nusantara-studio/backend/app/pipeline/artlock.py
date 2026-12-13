"""Tahap 1b — "Art Direction Lock": mengunci gaya & detail tokoh untuk semua adegan."""
import hashlib

from .. import config

NEGATIVE = "no text, no letters, no watermark, no logo, no subtitles, no frame borders"


def build_lock(script: dict, mood: str, topic: str) -> dict:
    ad = script.get("art_direction", {})
    # Seed tetap per proyek -> Pollinations/flux memakai seed sama di semua adegan agar gaya konsisten
    seed = int(hashlib.sha1(f"{topic}|{ad.get('character_sheet', '')}".encode()).hexdigest()[:8], 16) % 2_000_000_000
    return {
        "style": config.STYLE_LOCK,
        "lighting": config.MOODS[mood]["lighting"],
        "main_subject": ad.get("main_subject", ""),
        "character_sheet": ad.get("character_sheet", ""),
        "setting": ad.get("setting", ""),
        "palette": ad.get("palette", ""),
        "negative": NEGATIVE,
        "seed": seed,
    }


def _clip(text: str, n: int) -> str:
    text = " ".join(str(text).split())
    return text if len(text) <= n else text[: n].rsplit(" ", 1)[0]


def image_prompt(lock: dict, scene: dict) -> str:
    """Prompt ringkas (aman untuk URL): gaya terkunci + tokoh + latar + palet + adegan."""
    parts = [
        f"Scene: {_clip(scene['visual_prompt'], 320)}",
        f"Main character ({_clip(lock['main_subject'], 60)}), same design in every scene: "
        f"{_clip(lock['character_sheet'], 260)}" if lock["character_sheet"] else "",
        f"Setting: {_clip(lock['setting'], 160)}" if lock["setting"] else "",
        f"Palette: {_clip(lock['palette'], 100)}" if lock["palette"] else "",
        lock["style"],
        lock["lighting"],
        "vertical 9:16 portrait composition, full-bleed, highly detailed, " + lock["negative"],
    ]
    return ". ".join(p.strip().rstrip(".") for p in parts if p) + "."


def simple_prompt(lock: dict, scene: dict) -> str:
    """Prompt cadangan yang lebih pendek bila prompt utama gagal/ditolak."""
    return (f"{_clip(scene['visual_prompt'], 200)}. {lock['style']}. {lock['lighting']}. "
            f"{lock['negative']}.")
