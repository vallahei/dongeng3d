# Nusantara 3D Story Studio

Aplikasi web lokal (FastAPI + HTML/JS) yang hanya membutuhkan **satu kunci: OpenAI API**. Aplikasi ini mengubah **satu topik atau rangkuman riset** menjadi
video dokumenter TikTok vertikal **9:16 (1080×1920), 60–90 detik**: cerita rakyat, sejarah, dan fakta unik Nusantara.

```
Topik ─► Naskah (OpenAI) ─► Art Direction Lock ─► Gambar 3D (OpenAI Images: dall-e-3 / gpt-image-1)
      ─► Voiceover (OpenAI TTS) + Subtitle .srt ─► Mix musik (auto-loop + fade-out)
      ─► Animasi kamera sinematik (zoom-in / pan / zoom-out, durasi = panjang narasi)
      ─► FFmpeg: gabung, burn-in subtitle, watermark ─► video_tiktok.mp4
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
cp .env.example .env   # isi OPENAI_API_KEY
python run.py
```

### Kunci API (`.env`)

Hanya `OPENAI_API_KEY` yang wajib diisi. Kunci ini dipakai untuk:

| Bagian | Variabel model (opsional) | Default |
|---|---|---|
| Naskah | `OPENAI_MODEL` | `gpt-4o` |
| Gambar 3D | `OPENAI_IMAGE_MODEL`, `OPENAI_IMAGE_QUALITY` | `dall-e-3` (1024×1792, 9:16 asli, kualitas `hd`) |
| Narasi | `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts` |

Jika memakai `gpt-image-1`, gambar dibuat 1024×1536 lalu dipotong otomatis ke 9:16.
`IMAGE_CONCURRENCY` (default 3) mengatur jumlah gambar yang dibuat paralel. Turunkan nilainya jika akun terkena *rate limit*.

**Mode demo:** tanpa kunci, aplikasi tetap menghasilkan video utuh. Naskahnya contoh, gambarnya
placeholder bersiluet, dan narasinya kosong (hanya musik). Cara ini berguna untuk menguji alur tanpa memakai saldo API.
Jika sebuah gambar ditolak filter konten OpenAI, sistem mencoba ulang dengan prompt yang lebih sederhana.
Jika masih ditolak, adegan itu memakai placeholder agar render tetap selesai.

## Fitur

- **Naskah dokumenter**: 12–15 adegan × ~5 detik. Adegan 1 berisi hook (≤ 9 kata), lalu isi cerita,
  catatan sumber/disclaimer, dan ditutup pertanyaan interaktif. Ada juga caption dan hashtag TikTok.
- **Art Direction Lock**: gaya *"3D stylized cinematic documentary illustration, Unreal Engine 5 render,
  Pixar-quality stylized 3D characters, dramatic moody lighting, rich cultural & tropical forest textures,
  9:16 vertical aspect ratio"*, pencahayaan sesuai nuansa, *character sheet* tokoh utama, latar, dan palet warna
  disisipkan ke setiap prompt gambar (`output/<job>/art_lock.json`, `image_prompts.json`).
- **Animasi kamera sinematik**: setiap gambar diberi gerakan kamera bergantian: zoom-in, pan kanan,
  zoom-out, lalu pan kiri. Gerakannya memakai kurva *ease-in-out* dan dirender sub-piksel sehingga mulus tanpa getar.
  Durasi tiap klip mengikuti panjang narasi adegannya (minimal 5 detik).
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
│       ├── visuals.py     # 2. gambar OpenAI Images · 4. animasi kamera sinematik
│       ├── audio.py       # 3. TTS, subtitle .srt/.ass, mixing musik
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

Satu video (13–15 adegan) memerlukan 1 panggilan naskah, 13–15 gambar, dan 13–15 potongan TTS, semuanya
dari saldo OpenAI. Gambar `dall-e-3` HD berukuran 1024×1792 adalah komponen termahal. Animasi kamera dirender
lokal oleh CPU, sekitar 5–10 detik per adegan.
