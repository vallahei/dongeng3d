"""Orkestrasi pipeline: Naskah -> Gambar 3D -> Voiceover & Subtitle -> Efek Gerak 2.5D -> Final."""
import json
import logging
import traceback
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from .. import config, jobs
from ..music import builtin_path
from . import assemble, audio, visuals
from .artlock import build_lock
from .script import write_script

log = logging.getLogger("studio.runner")

# Bobot progres tiap tahap (total 100)
W = {"script": (0, 6), "images": (6, 45), "audio": (45, 55), "video": (55, 92), "final": (92, 100)}


def _pct(key: str, frac: float) -> float:
    a, b = W[key]
    return a + (b - a) * min(max(frac, 0), 1)


def _parallel(fn, items, workers, on_done):
    results = [None] * len(items)
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(fn, it): i for i, it in enumerate(items)}
        done = 0
        for fut in as_completed(futs):
            i = futs[fut]
            results[i] = fut.result()
            done += 1
            on_done(done, len(items))
    return results


def run_job(jid: str) -> None:
    job = jobs.get(jid)
    p = job["params"]
    out = config.OUTPUT_DIR / jid
    current = "script"
    try:
        jobs.update(jid, status="running")
        demo = config.demo_mode()
        if demo["gemini"]:
            jobs.log(jid, "MODE DEMO naskah (GEMINI_API_KEY belum diisi) — gambar & suara tetap asli.")

        # 1. Naskah + Art Direction Lock -------------------------------------------------
        jobs.step(jid, "script", "active", "Menyusun naskah dokumenter…", _pct("script", 0.1))
        script = write_script(p["topic"], p["mood"])
        lock = build_lock(script, p["mood"], p["topic"])
        (out / "script.json").write_text(json.dumps(script, ensure_ascii=False, indent=2), encoding="utf-8")
        (out / "art_lock.json").write_text(json.dumps(lock, ensure_ascii=False, indent=2), encoding="utf-8")
        scenes = script["scenes"]
        jobs.log(jid, f"Naskah '{script['title']}' — {len(scenes)} adegan. Art Direction Lock: seed {lock['seed']}.")
        jobs.update(jid, script={"title": script["title"], "scenes": [s["narration"] for s in scenes],
                                 "art_lock": lock, "caption": script.get("caption"),
                                 "hashtags": script.get("hashtags", [])})
        jobs.step(jid, "script", "done", f"{len(scenes)} adegan terkunci", _pct("script", 1))

        # 2. Gambar 3D --------------------------------------------------------------------
        current = "images"
        visuals._service_down[0] = False
        jobs.step(jid, "images", "active", f"Membuat gambar 3D 0/{len(scenes)}…", _pct("images", 0))
        images = _parallel(
            lambda s: visuals.generate_image(lock, s, out), scenes, config.IMAGE_CONCURRENCY,
            lambda d, n: jobs.step(jid, "images", "active", f"Membuat gambar 3D {d}/{n}…", _pct("images", d / n)),
        )
        jobs.update(jid, previews=[f"/output/{jid}/{Path(i['path']).name}" for i in images])
        (out / "image_prompts.json").write_text(json.dumps(
            [{k: (str(v) if isinstance(v, Path) else v) for k, v in i.items()} for i in images],
            ensure_ascii=False, indent=2), encoding="utf-8")
        fallback = sum(1 for i in images if i["engine"] == "placeholder")
        engine = f"pollinations/{config.POLLINATIONS_MODEL}"
        if fallback:
            engine += f" ({fallback} gambar cadangan)"
            jobs.log(jid, f"Peringatan: {fallback} adegan memakai gambar cadangan karena Pollinations tidak merespons.")
        jobs.log(jid, f"Gambar 3D dibuat dengan: {engine}")
        jobs.step(jid, "images", "done", f"{len(images)} gambar 3D · {engine}", _pct("images", 1))

        # 3. Voiceover, subtitle, musik --------------------------------------------------------
        current = "audio"
        jobs.step(jid, "audio", "active", "Merekam narasi…", _pct("audio", 0))
        vo_paths = [out / f"vo_{s['index']:02d}.wav" for s in scenes]
        tts = _parallel(
            lambda pair: audio.tts_scene(pair[0]["narration"], p["voice"], p["speed"], pair[1]),
            list(zip(scenes, vo_paths)), 3,
            lambda d, n: jobs.step(jid, "audio", "active", f"Merekam narasi {d}/{n}…", _pct("audio", 0.7 * d / n)),
        )
        lengths = [audio.scene_length(t["seconds"]) for t in tts]
        total = sum(lengths)
        audio.build_narration_track(vo_paths, lengths, out / "narration.wav")
        cues = audio.subtitle_cues(scenes, tts, lengths)
        audio.write_srt(cues, out / "subtitles.srt")
        audio.write_ass(cues, out / "subtitles.ass")
        music = None
        if p.get("music_path"):
            music = Path(p["music_path"])
        elif p.get("builtin_music") and p["builtin_music"] != "none":
            music = builtin_path(p["builtin_music"])
        jobs.step(jid, "audio", "active", "Mencampur narasi dengan musik latar…", _pct("audio", 0.85))
        audio.mix_music(out / "narration.wav", music, p["music_volume"], total, out / "audio_mix.wav")
        jobs.log(jid, f"Durasi total {total:.1f} detik, {len(cues)} potongan subtitle.")
        if not 60 <= total <= 90:
            jobs.log(jid, f"Catatan: durasi {total:.0f} dtk di luar target 60–90 dtk.")
        jobs.step(jid, "audio", "done", f"{total:.0f} detik · {len(cues)} subtitle", _pct("audio", 1))

        # 4. Efek gerak 2.5D (durasi = panjang narasi tiap adegan) ---------------------------
        current = "video"
        jobs.step(jid, "video", "active", f"Menghidupkan adegan 0/{len(scenes)} (efek gerak 2.5D)…", _pct("video", 0))
        moves = [visuals.camera_move_for(s["index"]) for s in scenes]
        clips = [out / f"clip_{s['index']:02d}.mp4" for s in scenes]
        depth_src = _parallel(
            lambda i: visuals.camera_motion(Path(images[i]["path"]), clips[i], moves[i], lengths[i],
                                            p["mood"], lock["seed"] + i),
            list(range(len(scenes))), config.MOTION_WORKERS,
            lambda d, n: jobs.step(jid, "video", "active", f"Menghidupkan adegan {d}/{n} (efek gerak 2.5D)…",
                                   _pct("video", d / n)),
        )
        jobs.log(jid, "Gerakan kamera: " + ", ".join(moves))
        jobs.log(jid, f"Peta kedalaman: {', '.join(sorted(set(depth_src)))}")
        jobs.step(jid, "video", "done", f"{len(clips)} klip 1080×1920 · parallax, angin, kabut & partikel",
                  _pct("video", 1))

        # 5. Penggabungan akhir -----------------------------------------------------------
        current = "final"
        jobs.step(jid, "final", "active", "Menyambung klip 9:16…", _pct("final", 0.1))
        assemble.concat_clips(clips, out / "video_silent.mp4", expected=total)
        jobs.step(jid, "final", "active", "Burn-in subtitle, watermark & render akhir…", _pct("final", 0.6))
        final = out / "video_tiktok.mp4"
        assemble.final_render(out, out / "video_silent.mp4", out / "audio_mix.wav", out / "subtitles.ass", final)

        result = {
            "title": script["title"],
            "duration": round(total, 1),
            "video": f"/output/{jid}/video_tiktok.mp4",
            "download": f"/api/jobs/{jid}/download",
            "srt": f"/output/{jid}/subtitles.srt",
            "script": f"/output/{jid}/script.json",
            "caption": script.get("caption", ""),
            "hashtags": script.get("hashtags", []),
            "engines": [engine, "edge-tts", "gerak 2.5D"],
            "demo": demo,
        }
        jobs.step(jid, "final", "done", "Video siap!", 100)
        jobs.update(jid, status="done", result=result, message="Video siap ditinjau & diunduh.")
        jobs.log(jid, "Selesai ✔")
    except Exception as exc:  # noqa: BLE001
        log.error("Job %s gagal: %s", jid, traceback.format_exc())
        jobs.step(jid, current, "error", str(exc)[:300])
        jobs.log(jid, f"ERROR: {exc}")
        jobs.update(jid, status="error", error=str(exc)[:800], message="Gagal — lihat log.")
