"""Penyimpanan status pekerjaan (in-memory + job.json di folder output)."""
import json
import threading
import time
import uuid

from .config import OUTPUT_DIR

STEPS = [
    ("script", "Penulisan Naskah"),
    ("images", "Pembuatan Gambar 3D"),
    ("audio", "Voiceover & Subtitle"),
    ("video", "Animasi Kamera Sinematik"),
    ("final", "Penggabungan Akhir"),
]

_lock = threading.Lock()
_jobs: dict[str, dict] = {}


def create(params: dict) -> dict:
    jid = time.strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:6]
    job = {
        "id": jid,
        "status": "queued",
        "created": time.time(),
        "params": params,
        "steps": [{"key": k, "label": l, "state": "pending", "detail": ""} for k, l in STEPS],
        "progress": 0,
        "message": "Menunggu antrean…",
        "logs": [],
        "result": None,
        "error": None,
    }
    (OUTPUT_DIR / jid).mkdir(parents=True, exist_ok=True)
    with _lock:
        _jobs[jid] = job
    save(jid)
    return job


def get(jid: str) -> dict | None:
    with _lock:
        job = _jobs.get(jid)
        if job:
            return json.loads(json.dumps(job))
    p = OUTPUT_DIR / jid / "job.json"
    if p.exists() and "/" not in jid and ".." not in jid:
        return json.loads(p.read_text(encoding="utf-8"))
    return None


def recent(limit: int = 12) -> list[dict]:
    out = []
    for p in sorted(OUTPUT_DIR.glob("*/job.json"), reverse=True)[:limit]:
        try:
            j = json.loads(p.read_text(encoding="utf-8"))
            out.append({"id": j["id"], "status": j["status"], "title": (j.get("result") or {}).get("title")
                        or j["params"].get("topic", "")[:60], "created": j["created"]})
        except Exception:  # noqa: BLE001
            continue
    return out


def update(jid: str, **kw) -> None:
    with _lock:
        _jobs[jid].update(kw)
    save(jid)


def step(jid: str, key: str, state: str, detail: str = "", progress: float | None = None) -> None:
    with _lock:
        job = _jobs[jid]
        for s in job["steps"]:
            if s["key"] == key:
                s["state"] = state
                if detail:
                    s["detail"] = detail
        if progress is not None:
            job["progress"] = round(progress, 1)
        if detail:
            job["message"] = detail
    save(jid)


def log(jid: str, msg: str) -> None:
    with _lock:
        _jobs[jid]["logs"].append(f"[{time.strftime('%H:%M:%S')}] {msg}")
        _jobs[jid]["logs"] = _jobs[jid]["logs"][-200:]
    save(jid)


def save(jid: str) -> None:
    with _lock:
        data = json.dumps(_jobs[jid], ensure_ascii=False, indent=1)
    (OUTPUT_DIR / jid / "job.json").write_text(data, encoding="utf-8")
