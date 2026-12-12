# Nusantara 3D Story Studio

Aplikasi web lokal (FastAPI + HTML/JS) yang mengubah **satu topik atau rangkuman riset** menjadi
video dokumenter TikTok vertikal **9:16 (1080×1920), 60–90 detik**: cerita rakyat, sejarah, dan fakta unik Nusantara.

```
Topik ─► Naskah (OpenAI) ─► Art Direction Lock ─► Gambar 3D (Fal.ai Flux)
      ─► Image-to-Video (Kling / Luma via Fal.ai) ─► Voiceover (OpenAI TTS) + Subtitle .srt
      ─► Mix musik (auto-loop + fade-out) ─► FFmpeg: gabung, burn-in subtitle, watermark ─► video_tiktok.mp4
```

## Menjalankan

**macOS / Linux**

```bash
./start.sh
```

**Windows**: klik dua kali `start.bat`.

Skrip di atas akan: memeriksa/memasang FFmpeg, membuat virtualenv `.venv`, memasang dependensi
dari `requirements.txt`, menyalin `.env.example` → `.env`, lalu menjalankan server di
**http://localhost:8000**.

Manual:

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # isi OPENAI_API_KEY dan FAL_KEY
python run.py
```

### Kunci API (`.env`)

| Variabel | Dipakai untuk |
|---|---|
| `OPENAI_API_KEY` | Naskah (`OPENAI_MODEL`, default `gpt-4o`) dan narasi (`OPENAI_TTS_MODEL`, default `gpt-4o-mini-tts`) |
| `FAL_KEY` | Gambar Flux (`FAL_IMAGE_MODEL`) dan animasi image-to-video (`FAL_VIDEO_MODEL`, default Kling 2.1; ganti ke `fal-ai/luma-dream-machine/image-to-video` untuk Luma) |

**Mode demo:** tanpa kunci, aplikasi tetap menghasilkan video utuh. Naskahnya contoh, gambarnya
placeholder bersiluet, animasinya Ken Burns via FFmpeg, dan narasinya kosong (hanya musik).
Cara ini berguna untuk menguji alur sebelum memakai kredit API. Jika satu klip Kling/Luma gagal, adegan itu
otomatis memakai animasi Ken Burns agar render tetap selesai.

## Fitur

- **Naskah dokumenter**: 12–15 adegan × ~5 detik. Adegan 1 berisi hook (≤ 9 kata), lalu isi cerita,
  catatan sumber/disclaimer, dan ditutup pertanyaan interaktif. Ada juga caption dan hashtag TikTok.
- **Art Direction Lock**: gaya *"3D stylized cinematic documentary illustration, Unreal Engine 5 render,
  dramatic moody lighting, rich cultural & tropical forest textures, 9:16 vertical aspect ratio"*,
  pencahayaan sesuai nuansa, *character sheet* tokoh utama, latar, palet warna, dan **seed tetap**
  dipakai di setiap prompt adegan (`output/<job>/art_lock.json`).
- **Suara narator**: Pria Berwibawa (onyx), Pria Santai (ash), Wanita Hangat (nova), Wanita Misterius (shimmer),
  dengan kecepatan 0.9x–1.2x (atempo, nada suara tetap).
- **Subtitle TikTok**: 3–5 kata per tampilan, font Inter Black dengan outline hitam tebal dan efek *pop*,
  di-burn-in ke video. File `.srt` juga bisa diunduh.
- **Musik latar**: unggah `.mp3`/`.wav` (dinormalisasi, di-loop otomatis, fade-in/out) dengan volume
  default 15%, atau pakai salah satu dari 3 musik ambient bawaan yang disintesis lokal (bebas royalti).
- **Watermark** kecil "Visual 3D = Ilustrasi" di sudut kiri atas.
- Progres real-time 5 tahap, pratinjau gambar, pemutar video 9:16, tombol unduh `video_tiktok.mp4`, dan riwayat.

## Struktur

```
nusantara-studio/
├── backend/app/
│   ├── main.py            # API FastAPI + menyajikan frontend
│   ├── config.py          # model, suara, nuansa, Art Lock
│   ├── jobs.py            # status pekerjaan (job.json)
│   ├── music.py           # musik latar bawaan (sintesis FFmpeg)
│   └── pipeline/
│       ├── script.py      # 1. naskah (OpenAI)
│       ├── artlock.py     #    kunci gaya visual & prompt
│       ├── visuals.py     # 2–3. Flux + Kling/Luma (Fal.ai), fallback Ken Burns
│       ├── audio.py       # 4. TTS, subtitle .srt/.ass, mixing musik
│       ├── assemble.py    # 5. FFmpeg: normalisasi, concat, burn-in, watermark
│       └── runner.py      #    orkestrasi + progres
├── frontend/              # index.html, style.css, app.js (dark mode)
├── assets/fonts|music/    # font Inter (OFL) + musik bawaan
├── uploads/               # musik kustom yang diunggah
├── output/<job-id>/       # gambar, klip, narasi, subtitle, video_tiktok.mp4
├── .env.example
├── requirements.txt
├── run.py · start.sh · start.bat
```

## Catatan biaya & waktu

Satu video (13–15 adegan) berarti 13–15 gambar Flux dan 13–15 klip Kling 5 detik. Klip Kling
memakan biaya terbesar dan memerlukan beberapa menit per klip. Semua klip diproses paralel
(`FAL_CONCURRENCY`, default 4).
