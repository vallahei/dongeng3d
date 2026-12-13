"""Tahap 3 — Voiceover gratis (Microsoft Edge TTS), subtitle TikTok (.srt/.ass), dan mixing musik latar."""
import asyncio
import json
import logging
import re
import time
from pathlib import Path

from .. import config
from .ffmpeg_utils import duration, run

log = logging.getLogger("studio.audio")
LEAD_IN = 0.15  # jeda kecil sebelum narasi tiap adegan
TAIL = 0.35     # jeda setelah narasi sebelum adegan berikutnya


# ---------------------------------------------------------------- TTS
def edge_params(voice_key: str, speed: float) -> dict:
    v = config.VOICES[voice_key]
    speed = min(max(speed, 0.9), 1.2)
    rate = round((speed - 1.0) * 100) + v["rate"]
    return {"voice": v["voice"], "rate": f"{rate:+d}%", "pitch": f"{v['pitch']:+d}Hz"}


async def _edge_tts(text: str, params: dict, mp3: Path) -> list[tuple[float, float, str]]:
    import edge_tts

    comm = edge_tts.Communicate(text, params["voice"], rate=params["rate"], pitch=params["pitch"],
                                boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / 1e7
                words.append((start, start + chunk["duration"] / 1e7, chunk["text"]))
    return words


def tts_scene(text: str, voice_key: str, speed: float, dest: Path) -> dict:
    """Narasi satu adegan via edge-tts -> WAV 44.1 kHz stereo.

    Mengembalikan {"seconds": durasi, "words": [(mulai, selesai, kata), ...]} — waktu tiap kata
    dipakai agar subtitle 3-5 kata muncul tepat saat diucapkan.
    """
    mp3 = dest.with_suffix(".mp3")
    params = edge_params(voice_key, speed)
    last = None
    for attempt in range(4):
        try:
            words = asyncio.run(_edge_tts(text, params, mp3))
            if mp3.exists() and mp3.stat().st_size > 1000:
                break
            last = RuntimeError("audio kosong")
        except Exception as exc:  # noqa: BLE001
            last = exc
        log.warning("edge-tts gagal (percobaan %s): %s", attempt + 1, last)
        time.sleep(2 * (attempt + 1))
    else:
        raise RuntimeError(f"Suara narator (edge-tts) gagal dibuat — periksa koneksi internet. Detail: {last}")
    run(["-i", mp3, "-af", "aresample=44100", "-ac", "2", dest])
    mp3.unlink(missing_ok=True)
    seconds = duration(dest)
    dest.with_suffix(".words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return {"seconds": seconds, "words": words}


def scene_length(tts_seconds: float) -> float:
    return max(config.SCENE_SECONDS, round(LEAD_IN + tts_seconds + TAIL, 2))


def build_narration_track(scene_audio: list[Path], lengths: list[float], dest: Path) -> None:
    """Menyusun narasi tiap adegan tepat pada slot waktunya."""
    args, parts = [], []
    for i, (p, L) in enumerate(zip(scene_audio, lengths)):
        args += ["-i", p]
        parts.append(f"[{i}:a]adelay={int(LEAD_IN * 1000)}:all=1,apad,atrim=0:{L:.3f},asetpts=N/SR/TB[a{i}]")
    concat = "".join(f"[a{i}]" for i in range(len(scene_audio)))
    fc = ";".join(parts) + f";{concat}concat=n={len(scene_audio)}:v=0:a=1[out]"
    run([*args, "-filter_complex", fc, "-map", "[out]", "-ar", "44100", "-ac", "2", dest])


# ---------------------------------------------------------------- subtitle
def chunk_words(text: str, lo: int = 3, hi: int = 5) -> list[str]:
    """Potong narasi jadi 3-5 kata per tampilan, memutus di tanda baca bila bisa."""
    words = text.split()
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        punct = bool(re.search(r"[.,!?;:…]$", w))
        if len(cur) >= hi or (punct and len(cur) >= lo):
            chunks.append(cur)
            cur = []
    if cur:
        if chunks and len(cur) < lo and len(chunks[-1]) + len(cur) <= hi + 1:
            chunks[-1] += cur
        elif chunks and len(cur) < lo:
            take = lo - len(cur)
            moved = chunks[-1][-take:]
            if len(chunks[-1]) - take >= lo:
                chunks[-1] = chunks[-1][:-take]
                cur = moved + cur
            chunks.append(cur)
        else:
            chunks.append(cur)
    return [" ".join(c) for c in chunks]


def subtitle_cues(scenes: list[dict], tts: list[dict], lengths: list[float]) -> list[tuple]:
    """Potongan subtitle 3-5 kata, disinkronkan ke waktu kata dari edge-tts (atau proporsional)."""
    cues, t0 = [], 0.0
    for sc, voice, L in zip(scenes, tts, lengths):
        chunks = chunk_words(sc["narration"])
        words = voice.get("words") or []
        base = t0 + LEAD_IN
        if words and len(words) == sum(len(c.split()) for c in chunks):
            i = 0
            for k, c in enumerate(chunks):
                n = len(c.split())
                start = words[i][0]
                # tampil sampai kata berikutnya dimulai (tanpa celah berkedip)
                end = words[i + n][0] if i + n < len(words) else words[i + n - 1][1] + 0.25
                cues.append((base + start, base + end, c))
                i += n
        else:
            spoken = voice["seconds"]
            weights = [max(len(c), 6) for c in chunks]
            total = sum(weights)
            t = base
            for c, w in zip(chunks, weights):
                d = spoken * w / total
                cues.append((t, t + d, c))
                t += d
        t0 += L
    # jangan melewati batas adegan berikutnya
    return [(a, min(b, cues[i + 1][0]) if i + 1 < len(cues) else b, c) for i, (a, b, c) in enumerate(cues)]


def _srt_time(s: float) -> str:
    ms = int(round(s * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    sec, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{sec:02d},{ms:03d}"


def _ass_time(s: float) -> str:
    cs = int(round(s * 100))
    h, cs = divmod(cs, 360_000)
    m, cs = divmod(cs, 6000)
    sec, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{sec:02d}.{cs:02d}"


def write_srt(cues: list[tuple], dest: Path) -> None:
    lines = []
    for i, (a, b, txt) in enumerate(cues, 1):
        lines += [str(i), f"{_srt_time(a)} --> {_srt_time(b)}", txt, ""]
    dest.write_text("\n".join(lines), encoding="utf-8")


def write_ass(cues: list[tuple], dest: Path) -> None:
    """Gaya TikTok: font tebal, outline hitam tebal, efek 'pop' kecil, posisi tengah-bawah."""
    W, H = config.WIDTH, config.HEIGHT
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTok,{config.SUB_FONT_NAME},80,&H00FFFFFF,&H0000E5FF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,7,3,2,90,90,560,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for a, b, txt in cues:
        safe = txt.replace("{", "(").replace("}", ")")
        pop = r"{\fscx82\fscy82\t(0,110,\fscx104\fscy104)\t(110,180,\fscx100\fscy100)}"
        events.append(f"Dialogue: 0,{_ass_time(a)},{_ass_time(b)},TikTok,,0,0,0,,{pop}{safe}")
    dest.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- musik
def mix_music(narration: Path, music: Path | None, volume: float, total: float, dest: Path) -> None:
    """Campur narasi + musik: musik di-loop otomatis, dinormalisasi, volume diatur, fade in/out."""
    fade = min(3.0, total / 4)
    if music is None or volume <= 0:
        run(["-i", narration, "-af", f"atrim=0:{total:.3f},afade=t=out:st={total - fade:.3f}:d={fade:.2f}",
             "-ar", "44100", "-ac", "2", dest])
        return
    fc = (
        f"[1:a]aresample=44100,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11,"
        f"volume={volume:.3f},atrim=0:{total:.3f},asetpts=N/SR/TB,"
        f"afade=t=in:d=1.0,afade=t=out:st={total - fade:.3f}:d={fade:.2f}[m];"
        f"[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.0[n];"
        f"[n][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]"
    )
    run(["-i", narration, "-stream_loop", "-1", "-i", music, "-filter_complex", fc, "-map", "[out]",
         "-t", f"{total:.3f}", "-ar", "44100", "-ac", "2", dest])
