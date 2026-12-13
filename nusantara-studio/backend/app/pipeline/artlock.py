"""Tahap 1b — "Art Direction Lock": mengunci gaya & detail tokoh untuk semua adegan."""
import hashlib

from .. import config

NEGATIVE = "no text, no letters, no watermark, no logo, no subtitles, no frame borders"


def build_lock(script: dict, mood: str, topic: str) -> dict:
    ad = script.get("art_direction", {})
    # Seed tetap per proyek (dipakai untuk placeholder mode demo & pelacakan proyek)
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


def image_prompt(lock: dict, scene: dict) -> str:
    """Prompt lengkap: gaya terkunci + lembar karakter + latar + palet + adegan."""
    parts = [
        f"Vertical 9:16 portrait composition. Art style (locked for the whole series): {lock['style']}",
        f"Lighting: {lock['lighting']}",
        f"Consistent main character ({lock['main_subject']}), identical in every scene: {lock['character_sheet']}"
        if lock["character_sheet"] else "",
        f"Setting: {lock['setting']}" if lock["setting"] else "",
        f"Color palette: {lock['palette']}" if lock["palette"] else "",
        f"Scene: {scene['visual_prompt']}",
        "Keep exactly the same art style, character face, costume and colors as every other scene in this series",
        "Full-bleed image filling the whole frame, " + lock["negative"],
    ]
    return ". ".join(p.strip().rstrip(".") for p in parts if p) + "."


def simple_prompt(lock: dict, scene: dict) -> str:
    """Prompt cadangan yang lebih aman bila prompt utama ditolak filter konten."""
    return (f"Vertical 9:16 {lock['style']}. {lock['lighting']}. "
            f"A peaceful, family-friendly scene from Indonesian folklore and nature: {lock['setting']}. "
            f"{lock['negative']}.")
