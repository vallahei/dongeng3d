"""Tahap 1 — Penulis naskah bergaya dokumenter TikTok (Google Gemini, tier gratis)."""
import json
import logging
import re
import time

import requests

from .. import config

log = logging.getLogger("studio.script")
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

SYSTEM = """Anda adalah penulis naskah video dokumenter pendek TikTok berbahasa Indonesia
yang ahli cerita rakyat, sejarah, dan fakta unik Nusantara. Anda menulis narasi lisan yang
padat, mengalir, dan akurat. Jangan mengarang fakta sejarah; jika cerita bersifat legenda,
sebutkan bahwa itu legenda/cerita rakyat."""

USER_TMPL = """Buat naskah video vertikal 9:16 berdurasi 60-90 detik.

TOPIK / RANGKUMAN RISET:
\"\"\"{topic}\"\"\"

NUANSA: {mood_label} — gaya narasi {tone}.

ATURAN STRUKTUR (WAJIB):
- Tepat {n} adegan, masing-masing ~5 detik narasi (10-14 kata, maksimal 15 kata).
- Adegan 1 = HOOK mengejutkan yang langsung menarik perhatian dalam 3 detik pertama
  (pertanyaan/fakta mengejutkan, maksimal 9 kata).
- Adegan 2 sampai {n_body} = isi cerita yang informatif, kronologis, dan mengalir.
- Adegan {n_src} = catatan sumber/disclaimer singkat (mis. "Kisah ini legenda turun-temurun dari ...",
  atau "Menurut catatan sejarah ...").
- Adegan {n} = kalimat tanya interaktif untuk penonton (ajak komentar).
- Tulis angka sebagai kata bila perlu agar enak diucapkan.

ART DIRECTION:
Tentukan SATU tokoh/objek utama dan latar yang akan konsisten di semua adegan. Deskripsikan
secara visual sangat spesifik dalam BAHASA INGGRIS (usia, pakaian, warna, ciri khas, properti),
karena deskripsi ini akan dikunci untuk generator gambar.

Setiap adegan butuh "visual_prompt" BAHASA INGGRIS (1-2 kalimat) yang menjelaskan komposisi
gambar (subjek, aksi, latar, sudut kamera), TANPA teks/tulisan di gambar. Hindari kekerasan
eksplisit/darah agar lolos filter konten generator gambar.

Balas HANYA JSON valid dengan bentuk:
{{
  "title": "judul singkat menarik",
  "art_direction": {{
    "main_subject": "nama tokoh/objek utama",
    "character_sheet": "deskripsi visual tokoh utama dalam bahasa Inggris",
    "setting": "deskripsi latar & era dalam bahasa Inggris",
    "palette": "palet warna dalam bahasa Inggris"
  }},
  "scenes": [
    {{"role": "hook|story|source|question", "narration": "...", "visual_prompt": "..."}}
  ],
  "caption": "caption TikTok singkat",
  "hashtags": ["#..."]
}}"""


def _target_scenes(topic: str) -> int:
    # Topik/riset yang panjang -> lebih banyak adegan
    words = len(topic.split())
    return 15 if words > 180 else 14 if words > 80 else 13


def write_script(topic: str, mood: str) -> dict:
    m = config.MOODS[mood]
    n = _target_scenes(topic)
    if not config.GEMINI_API_KEY:
        return demo_script(topic, mood, n)

    prompt = USER_TMPL.format(topic=topic.strip(), mood_label=m["label"], tone=m["tone"],
                              n=n, n_body=n - 2, n_src=n - 1)
    last_err = None
    for attempt in range(4):
        try:
            data = json.loads(_strip_fences(gemini_generate(SYSTEM, prompt)))
            return validate(data)
        except (ValueError, KeyError, TypeError) as exc:
            last_err = exc
            log.warning("Naskah Gemini tidak valid (percobaan %s): %s", attempt + 1, exc)
    raise RuntimeError(f"Naskah dari Gemini tidak valid: {last_err}")


def gemini_generate(system: str, prompt: str) -> str:
    """Panggil Gemini REST API (JSON mode) dengan retry saat kuota/server sibuk."""
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.8, "responseMimeType": "application/json"},
    }
    url = GEMINI_URL.format(model=config.GEMINI_MODEL)
    for attempt in range(5):
        try:
            r = requests.post(url, json=body, timeout=120,
                              headers={"x-goog-api-key": config.GEMINI_API_KEY})
        except requests.RequestException as exc:
            if attempt == 4:
                raise RuntimeError(f"Tidak bisa menghubungi Gemini: {exc}") from exc
            time.sleep(3 * (attempt + 1))
            continue
        if r.status_code in (429, 500, 502, 503, 504) and attempt < 4:
            wait = 5 * (attempt + 1)
            log.warning("Gemini sibuk/kuota (%s), coba lagi dalam %ss.", r.status_code, wait)
            time.sleep(wait)
            continue
        if r.status_code != 200:
            try:
                msg = r.json()["error"]["message"]
            except Exception:  # noqa: BLE001
                msg = r.text[:300]
            raise RuntimeError(f"Gemini API error {r.status_code}: {msg}")
        data = r.json()
        try:
            parts = data["candidates"][0]["content"]["parts"]
        except (KeyError, IndexError) as exc:
            reason = (data.get("promptFeedback") or {}).get("blockReason") or data.get("candidates", [{}])[0].get("finishReason")
            raise RuntimeError(f"Gemini tidak mengembalikan naskah (alasan: {reason}).") from exc
        return "".join(p.get("text", "") for p in parts if not p.get("thought"))
    raise RuntimeError("Gemini tidak merespons.")


def _strip_fences(text: str) -> str:
    text = text.strip()
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    return m.group(1) if m else text


def validate(data: dict) -> dict:
    scenes = data.get("scenes") or []
    scenes = [s for s in scenes if str(s.get("narration", "")).strip()]
    if len(scenes) < config.MIN_SCENES:
        raise ValueError(f"hanya {len(scenes)} adegan")
    scenes = scenes[: config.MAX_SCENES]
    for i, s in enumerate(scenes):
        s["index"] = i
        s["narration"] = re.sub(r"\s+", " ", s["narration"]).strip()
        s.setdefault("visual_prompt", s["narration"])
        s.setdefault("role", "story")
    data["scenes"] = scenes
    ad = data.setdefault("art_direction", {})
    for k in ("main_subject", "character_sheet", "setting", "palette"):
        ad.setdefault(k, "")
    data.setdefault("title", "Cerita Nusantara")
    data.setdefault("caption", data["title"])
    data.setdefault("hashtags", ["#nusantara", "#ceritarakyat", "#sejarah", "#fyp"])
    return data


def demo_script(topic: str, mood: str, n: int) -> dict:
    """Naskah contoh saat GEMINI_API_KEY belum diisi (untuk menguji alur)."""
    t = topic.strip().split("\n")[0][:60] or "Nusantara"
    lines = [
        ("hook", f"Tahukah kamu rahasia di balik {t}?"),
        ("story", "Ratusan tahun lalu, kisah ini dituturkan dari mulut ke mulut di tepi hutan."),
        ("story", "Para tetua desa berkumpul di bawah cahaya obor setiap malam purnama."),
        ("story", "Mereka percaya alam menyimpan pesan bagi siapa saja yang mau mendengar."),
        ("story", "Suatu hari, seorang pemuda pemberani memutuskan menelusuri jejak itu sendirian."),
        ("story", "Kabut tebal turun, dan suara burung enggang menggema di antara pepohonan."),
        ("story", "Di balik akar raksasa, ia menemukan ukiran kuno yang belum pernah terlihat."),
        ("story", "Ukiran itu menggambarkan perjanjian antara manusia dan penjaga hutan."),
        ("story", "Siapa pun yang merusak hutan, konon akan tersesat selamanya."),
        ("story", "Pemuda itu pulang dan menceritakan semuanya kepada seluruh warga desa."),
        ("story", "Sejak saat itu, desa mereka menjaga hutan seperti menjaga keluarga sendiri."),
        ("story", "Hingga kini, tradisi itu masih dirayakan dengan tarian dan doa bersama."),
        ("story", "Pesannya sederhana: alam yang dijaga akan menjaga kita kembali."),
        ("source", "Catatan: ini contoh naskah demo. Isi kunci Gemini untuk naskah asli."),
        ("question", "Menurutmu, apakah legenda seperti ini masih relevan? Tulis di komentar!"),
    ]
    body, src, q = lines[: n - 2], lines[-2], lines[-1]
    scenes = [
        {"role": r, "narration": txt,
         "visual_prompt": f"Scene {i + 1}: {txt}"}
        for i, (r, txt) in enumerate([*body, src, q])
    ]
    return validate({
        "title": f"{t} (Demo)",
        "art_direction": {
            "main_subject": "young Dayak explorer",
            "character_sheet": "a young Indonesian man, 20s, woven rattan backpack, red batik headband, "
                               "bare feet, carved wooden amulet",
            "setting": "ancient Borneo rainforest village, longhouses, giant banyan roots",
            "palette": "emerald green, deep teal, warm amber torchlight",
        },
        "scenes": scenes,
        "caption": f"{t} — kisah Nusantara yang jarang diketahui",
        "hashtags": ["#nusantara", "#ceritarakyat", "#faktaunik", "#fyp"],
        "demo": True,
    })
