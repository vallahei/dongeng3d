"""Musik latar bawaan, disintesis dengan FFmpeg (bebas royalti) saat server pertama dijalankan."""
from .config import BUILTIN_MUSIC, MUSIC_DIR
from .pipeline.ffmpeg_utils import run

LEN = 48  # detik; akan di-loop otomatis saat mixing

# Skala pentatonik pelog/slendro sederhana (Hz)
_NOTES = [293.7, 329.6, 392.0, 440.0, 523.3]


def _pluck_expr(notes, step, decay, gain):
    n = len(notes)
    f = "+".join(f"{f}*eq(mod(floor(t/{step})*7,{n}),{i})" for i, f in enumerate(notes))
    return f"{gain}*sin(2*PI*({f})*t)*exp(-{decay}*mod(t,{step}))"


RECIPES = {
    # Pad hangat + desis hujan hutan + petikan pelan
    "hutan-tropis": (
        f"sine=f=196:d={LEN}[a];sine=f=293.7:d={LEN}[b];sine=f=392:d={LEN}[c];"
        f"anoisesrc=c=pink:a=0.18:d={LEN},lowpass=f=1800,highpass=f=300[n];"
        f"aevalsrc='{_pluck_expr(_NOTES, 1.5, 2.2, 0.25)}':s=44100:d={LEN}[p];"
        "[a][b][c]amix=inputs=3,volume=0.6,tremolo=f=0.15:d=0.5[pad];"
        "[pad][n][p]amix=inputs=3:normalize=0,aecho=0.8:0.7:120|260:0.35|0.2,"
        "lowpass=f=5000,afade=t=in:d=3,afade=t=out:st=" + str(LEN - 3) + ":d=3,volume=0.9[out]"
    ),
    # Drone rendah bergetar untuk misteri
    "misteri-malam": (
        f"sine=f=55:d={LEN}[a];sine=f=82.4:d={LEN}[b];sine=f=110.6:d={LEN}[c];"
        f"anoisesrc=c=brown:a=0.12:d={LEN},lowpass=f=400[n];"
        f"aevalsrc='{_pluck_expr([440.0, 466.2, 587.3, 622.3], 3.0, 1.2, 0.12)}':s=44100:d={LEN}[p];"
        "[a][b][c]amix=inputs=3,vibrato=f=0.2:d=0.3,tremolo=f=0.1:d=0.6,volume=1.2[pad];"
        "[pad][n][p]amix=inputs=3:normalize=0,aecho=0.8:0.85:400|900:0.4|0.25,"
        "afade=t=in:d=3,afade=t=out:st=" + str(LEN - 3) + ":d=3,volume=0.9[out]"
    ),
    # Petikan pentatonik ala gamelan/kecapi
    "gamelan-senja": (
        f"aevalsrc='{_pluck_expr(_NOTES, 0.75, 3.0, 0.35)}':s=44100:d={LEN}[p];"
        f"aevalsrc='{_pluck_expr([146.8, 196.0, 220.0], 3.0, 0.8, 0.25)}':s=44100:d={LEN}[g];"
        f"sine=f=146.8:d={LEN},volume=0.15,tremolo=f=0.2:d=0.4[pad];"
        "[p][g][pad]amix=inputs=3:normalize=0,aecho=0.8:0.6:180|380:0.3|0.15,"
        "afade=t=in:d=2,afade=t=out:st=" + str(LEN - 3) + ":d=3[out]"
    ),
}


def builtin_path(key: str):
    return MUSIC_DIR / f"{key}.mp3"


def ensure_builtin_music() -> None:
    for key in BUILTIN_MUSIC:
        out = builtin_path(key)
        if out.exists() and out.stat().st_size > 1000:
            continue
        run(["-filter_complex", RECIPES[key], "-map", "[out]", "-ac", "2", "-ar", "44100",
             "-b:a", "160k", out])
