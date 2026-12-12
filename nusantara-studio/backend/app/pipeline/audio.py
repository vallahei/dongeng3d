"""Tahap 4 — Voiceover (OpenAI TTS), subtitle TikTok (.srt/.ass), dan mixing musik latar."""
import logging
import re
from pathlib import Path

from .. import config
from .ffmpeg_utils import duration, run

log = logging.getLogger("studio.audio")
LEAD_IN = 0.15  # jeda kecil sebelum narasi tiap adegan
TAIL = 0.35     # jeda setelah narasi sebelum adegan berikutnya


# ---------------------------------------------------------------- TTS
def tts_scene(text: str, voice_key: str, speed: float, dest: Path) -> float:
    """Membuat narasi satu adegan -> WAV 44.1 kHz stereo. Mengembalikan durasi (detik)."""
    raw = dest.with_suffix(".raw.mp3")
    speed = min(max(speed, 0.9), 1.2)
    if config.OPENAI_API_KEY:
        from openai import OpenAI

        v = config.VOICES[voice_key]
        client = OpenAI(api_key=config.OPENAI_API_KEY)
        kwargs = {"model": config.OPENAI_TTS_MODEL, "voice": v["voice"], "input": text, "response_format": "mp3"}
        if "gpt-4o" in config.OPENAI_TTS_MODEL:
            kwargs["instructions"] = v["instructions"]
        with client.audio.speech.with_streaming_response.create(**kwargs) as resp:
            resp.stream_to_file(raw)
        # Kecepatan diterapkan lewat atempo (konsisten untuk semua model TTS, pitch tetap)
        run(["-i", raw, "-af", f"atempo={speed:.3f},aresample=44100", "-ac", "2", dest])
        raw.unlink(missing_ok=True)
    else:
        # Mode demo: tanpa suara, durasi diperkirakan dari jumlah kata
        est = max(2.2, len(text.split()) / (2.6 * speed))
        run(["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", f"{est:.2f}", dest])
    return duration(dest)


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


def subtitle_cues(scenes: list[dict], tts_secs: list[float], lengths: list[float]) -> list[tuple]:
    cues, t0 = [], 0.0
    for sc, spoken, L in zip(scenes, tts_secs, lengths):
        chunks = chunk_words(sc["narration"])
        weights = [max(len(c), 6) for c in chunks]
        total = sum(weights)
        t = t0 + LEAD_IN
        for c, w in zip(chunks, weights):
            d = spoken * w / total
            cues.append((t, t + d, c))
            t += d
        t0 += L
    return cues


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
