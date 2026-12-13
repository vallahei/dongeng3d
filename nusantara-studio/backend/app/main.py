"""Nusantara 3D Story Studio — server FastAPI."""
import logging
import re
import threading
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import config, jobs
from .music import builtin_path, ensure_builtin_music
from .pipeline.ffmpeg_utils import ensure_ffmpeg
from .pipeline.runner import run_job

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
app = FastAPI(title="Nusantara 3D Story Studio")

MAX_UPLOAD = 60 * 1024 * 1024
AUDIO_EXT = {".mp3", ".wav"}


@app.on_event("startup")
def _startup() -> None:
    ensure_ffmpeg()
    ensure_builtin_music()


@app.get("/api/config")
def get_config():
    return {
        "moods": {k: v["label"] for k, v in config.MOODS.items()},
        "mood_music": {k: v["music"] for k, v in config.MOODS.items()},
        "voices": {k: v["label"] for k, v in config.VOICES.items()},
        "music": [{"key": k, "label": v, "url": f"/music/{k}.mp3"} for k, v in config.BUILTIN_MUSIC.items()],
        "format": {"width": config.WIDTH, "height": config.HEIGHT, "ratio": "9:16", "target": "60-90 detik"},
        "demo": config.demo_mode(),
        "models": {"script": config.GEMINI_MODEL, "tts": "edge-tts (id-ID Ardi/Gadis)",
                   "image": f"pollinations/{config.POLLINATIONS_MODEL}", "video": "efek gerak 2.5D (parallax + atmosfer)"},
        "voice_ids": {k: v["voice"] for k, v in config.VOICES.items()},
    }


@app.post("/api/generate")
async def generate(
    topic: str = Form(...),
    mood: str = Form("misteri"),
    voice: str = Form("pria_berwibawa"),
    speed: float = Form(1.0),
    music_volume: float = Form(15),
    builtin_music: str = Form("auto"),
    music: UploadFile | None = File(None),
):
    topic = topic.strip()
    if len(topic) < 3:
        raise HTTPException(400, "Topik cerita terlalu pendek.")
    if len(topic) > 12000:
        raise HTTPException(400, "Rangkuman riset terlalu panjang (maks 12.000 karakter).")
    if mood not in config.MOODS:
        raise HTTPException(400, "Nuansa tidak dikenal.")
    if voice not in config.VOICES:
        raise HTTPException(400, "Suara narator tidak dikenal.")
    if builtin_music == "auto":
        builtin_music = config.MOODS[mood]["music"]
    if builtin_music not in (*config.BUILTIN_MUSIC, "none"):
        raise HTTPException(400, "Musik bawaan tidak dikenal.")

    params = {
        "topic": topic, "mood": mood, "voice": voice,
        "speed": round(min(max(speed, 0.9), 1.2), 2),
        "music_volume": round(min(max(music_volume, 0), 100), 1) / 100,
        "builtin_music": builtin_music, "music_path": None, "music_name": None,
    }
    job = jobs.create(params)

    if music is not None and music.filename:
        ext = Path(music.filename).suffix.lower()
        if ext not in AUDIO_EXT:
            raise HTTPException(400, "Musik latar harus berupa file .mp3 atau .wav")
        data = await music.read()
        if len(data) > MAX_UPLOAD:
            raise HTTPException(400, "File musik terlalu besar (maks 60 MB).")
        safe = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(music.filename).stem)[:40] or "musik"
        dest = config.UPLOADS_DIR / f"{job['id']}_{safe}{ext}"
        dest.write_bytes(data)
        jobs.update(job["id"], params={**params, "music_path": str(dest), "music_name": music.filename})

    threading.Thread(target=run_job, args=(job["id"],), daemon=True).start()
    return {"id": job["id"]}


@app.get("/api/jobs")
def list_jobs():
    return jobs.recent()


@app.get("/api/jobs/{jid}")
def job_status(jid: str):
    job = jobs.get(jid)
    if not job:
        raise HTTPException(404, "Pekerjaan tidak ditemukan.")
    job["params"].pop("music_path", None)
    return job


@app.get("/api/jobs/{jid}/download")
def download(jid: str):
    if not re.fullmatch(r"[0-9A-Za-z-]+", jid):
        raise HTTPException(400)
    f = config.OUTPUT_DIR / jid / "video_tiktok.mp4"
    if not f.exists():
        raise HTTPException(404, "Video belum tersedia.")
    return FileResponse(f, media_type="video/mp4", filename="video_tiktok.mp4")


@app.get("/music/{key}.mp3")
def builtin_music_file(key: str):
    if key not in config.BUILTIN_MUSIC:
        raise HTTPException(404)
    return FileResponse(builtin_path(key), media_type="audio/mpeg")


app.mount("/output", StaticFiles(directory=config.OUTPUT_DIR), name="output")
app.mount("/", StaticFiles(directory=config.FRONTEND_DIR, html=True), name="frontend")
