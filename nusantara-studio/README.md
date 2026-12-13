# Nusantara 3D Story Studio

Aplikasi web lokal (FastAPI + HTML/JS) yang **100% gratis**: tidak perlu saldo berbayar, cukup satu kunci gratis
Google Gemini. Aplikasi ini mengubah **satu topik atau rangkuman riset** menjadi
video dokumenter TikTok vertikal **9:16 (1080×1920), 60–90 detik**: cerita rakyat, sejarah, dan fakta unik Nusantara.

```
Topik ─► Naskah (Google Gemini 2.5 Flash, gratis) ─► Art Direction Lock
      ─► Gambar 3D 1080×1920 (Pollinations.ai / flux, gratis tanpa kunci, retry otomatis)
      ─► Voiceover (edge-tts: id-ID-ArdiNeural / id-ID-GadisNeural, gratis) + Subtitle .srt
      ─► Mix musik (auto-loop + fade-out)
      ─► Efek gerak 2.5D: parallax kedalaman + angin + kabut + partikel + cahaya (durasi = panjang narasi)
      ─► FFmpeg: gabung, burn-in subtitle, watermark ─► video_tiktok.mp4
```

## Menjalankan

Butuh **Python 3.10 atau lebih baru** (disarankan 3.12). Pada Python 3.15, `onnxruntime` belum tersedia,
sehingga efek parallax memakai perkiraan kedalaman heuristik yang hasilnya kurang bagus.
Jika memakai Python install manager di Windows, jalankan `py install 3.12`; `start.bat` otomatis memilih versi itu.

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
cp .env.example .env   # isi GEMINI_API_KEY (gratis)
python run.py
```

### Kunci API (`.env`): cukup satu, gratis

```
GEMINI_API_KEY=
```

Buat kunci gratis di **https://aistudio.google.com/apikey** (tanpa kartu kredit). Kunci ini hanya dipakai untuk menulis naskah.

| Bagian | Layanan gratis | Kunci |
|---|---|---|
| Naskah | Google Gemini `gemini-2.5-flash` (tier gratis) | `GEMINI_API_KEY` |
| Gambar 3D | Pollinations.ai, model `flux`, 1080×1920 | tidak perlu |
| Suara narator | edge-tts: `id-ID-ArdiNeural` (pria), `id-ID-GadisNeural` (wanita) | tidak perlu |
| Efek gerak 2.5D & render | OpenCV + Depth Anything V2 (ONNX, CPU) + FFmpeg (lokal) | tidak perlu |

Pengaturan opsional di `.env`:
- `GEMINI_MODEL` (default `gemini-2.5-flash`)
- `POLLINATIONS_MODEL` (default `flux`)
- `IMAGE_CONCURRENCY` (default 1, sesuai batas tier anonim)
- `IMAGE_RETRIES` (default 6)
- `IMAGE_TIMEOUT` (detik, default 180)
- `DEPTH_MODEL` (`auto` atau `off`)
- `MOTION_WORKERS` (jumlah adegan yang dirender bersamaan, default 2)

Semua layanan di atas perlu koneksi internet.

**Tanpa `GEMINI_API_KEY`:** naskahnya berupa contoh, tetapi gambar dan suaranya tetap asli.

**Bila Pollinations sibuk:** unduhan diulang otomatis dengan jeda bertahap (mengikuti `Retry-After`), dan dua percobaan terakhir memakai prompt yang lebih pendek.
Jika sebuah adegan tetap gagal, adegan itu memakai gambar cadangan agar render selesai, dan adegan berikutnya cukup dicoba sekali.

**Bila Gemini terkena batas kuota (429/503):** permintaan juga diulang otomatis.

## Fitur

- **Naskah dokumenter**: 12–15 adegan × ~5 detik. Adegan 1 berisi hook (≤ 9 kata), lalu isi cerita,
  catatan sumber/disclaimer, dan ditutup pertanyaan interaktif. Ada juga caption dan hashtag TikTok.
- **Art Direction Lock**: gaya *"3D stylized cinematic documentary illustration, Unreal Engine 5 render,
  Pixar-quality stylized 3D characters, dramatic moody lighting, rich cultural & tropical forest textures,
  9:16 vertical aspect ratio"*, pencahayaan sesuai nuansa, *character sheet* tokoh utama, latar, dan palet warna
  disisipkan ke setiap prompt gambar. **Seed yang sama** dipakai di semua adegan agar gaya flux konsisten
  (`output/<job>/art_lock.json`, `image_prompts.json`).
- **Efek gerak 2.5D (gratis, tanpa AI video)**: setiap gambar diubah menjadi adegan yang terasa hidup, bukan slide foto.
  - **Kamera parallax 3D**: peta kedalaman dibuat dari model Depth Anything V2 (ONNX ~27 MB, diunduh sekali,
    berjalan di CPU). Objek dekat bergeser dan membesar lebih cepat daripada latar, sehingga gambar terasa punya ruang.
    Gerakan kamera bergantian: dolly-in, pan kanan, dolly-out, pan kiri. Jika model tidak bisa diunduh,
    kedalaman diperkirakan secara heuristik (`DEPTH_MODEL=off` untuk memaksa cara ini).
  - **Angin**: pepohonan dan latar jauh di bagian atas bergoyang pelan.
  - **Atmosfer sesuai nuansa**:
    - Misteri: kabut tebal, kunang-kunang berkedip, kerlip cahaya obor.
    - Sejarah: debu emas melayang dan berkas cahaya (god rays) yang bergeser.
    - Alam: kabut tipis, serbuk sari, daun gugur, dan berkas cahaya.
  - Durasi tiap klip mengikuti panjang narasi adegannya (minimal 5 detik). Semua klip (Adegan 1–15)
    dinormalisasi ke 1080×1920 @30fps dan disambung ulang dengan timestamp baru, sehingga tidak ada adegan yang macet.
  - Karakternya sendiri tidak beranimasi, karena itu butuh AI video berbayar atau GPU.
- **Subtitle TikTok**: 3–5 kata per tampilan, disinkronkan ke waktu tiap kata dari edge-tts, font Inter Black dengan outline hitam tebal dan efek *pop*,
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
│       ├── script.py      # 1. naskah (Google Gemini)
│       ├── artlock.py     #    kunci gaya visual & prompt
│       ├── visuals.py     # 2. gambar Pollinations.ai
│       ├── motion.py      # 4. efek gerak 2.5D (parallax, angin, kabut, partikel, cahaya)
│       ├── audio.py       # 3. edge-tts, subtitle .srt/.ass, mixing musik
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

Biayanya **Rp0**. Satu video (13–15 adegan) memerlukan:
- 1 panggilan Gemini, masih jauh di bawah kuota gratis harian;
- 13–15 gambar Pollinations, sekitar 10–30 detik per gambar dan diproses berurutan agar tidak terkena batas;
- 13–15 potongan suara edge-tts.

Efek gerak 2.5D dirender lokal oleh CPU, sekitar 10–20 detik per adegan. Total waktu produksi biasanya 7–15 menit.
