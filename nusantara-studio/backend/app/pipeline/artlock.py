"""Tahap 1b — "Art Direction Lock": mengunci gaya & detail tokoh untuk semua adegan."""
import hashlib

from .. import config

NEGATIVE = "no text, no letters, no watermark, no logo, no subtitles, no frame borders"


def build_lock(script: dict, mood: str, topic: str) -> dict:
    ad = script.get("art_direction", {})
    # Seed tetap per proyek -> gaya render & wajah tokoh lebih konsisten antar adegan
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
    parts = [
        lock["style"],
        lock["lighting"],
        f"Consistent main character ({lock['main_subject']}): {lock['character_sheet']}" if lock["character_sheet"] else "",
        f"Setting: {lock['setting']}" if lock["setting"] else "",
        f"Color palette: {lock['palette']}" if lock["palette"] else "",
        f"Scene: {scene['visual_prompt']}",
        "Same art style, same character design and costume as every other scene in this series",
        lock["negative"],
    ]
    return ". ".join(p.strip().rstrip(".") for p in parts if p) + "."


def motion_prompt(lock: dict, scene: dict) -> str:
    return (f"{scene.get('camera', 'slow push in')}, smooth cinematic camera movement, subtle ambient motion "
            f"(drifting fog, swaying leaves, flickering light), keep the character consistent, "
            f"{lock['style']}. {scene['visual_prompt']}")
