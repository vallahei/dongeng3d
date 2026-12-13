# 🎬 KAMAR EDITOR

Studio pembuat **video animasi cerita pendek vertikal 9:16** (TikTok / Reels / Shorts) — lengkap dengan
narasi, subtitle kata-per-kata, efek suara, dan musik latar.

- Semua **gambar & animasi dibuat dari kode** (SVG + React + Remotion) → gratis, tanpa layanan gambar berbayar.
- Semua **suara (narasi, suara tokoh, efek suara) lewat ElevenLabs**.
- Semua file (kode, proyek, audio, render, cache, log) tinggal di **satu folder ini**.

---

## 1. Pasang sekali

### a. Node.js 20+ dan FFmpeg

| Sistem | Perintah |
|---|---|
| Windows | `winget install OpenJS.NodeJS.LTS` lalu `winget install Gyan.FFmpeg` |
| macOS | `brew install node ffmpeg` |
| Linux (Ubuntu/Debian) | `sudo apt install nodejs npm ffmpeg` |

Tutup lalu buka lagi terminal, cek dengan `node -v` dan `ffmpeg -version`.

### b. Paket aplikasi

```bash
cd KAMAR_EDITOR
npm run pasang
```

(Cache npm disimpan di `cache/npm`, tidak mengotori komputer.) Saat render pertama, Remotion mengunduh
browser Chrome Headless Shell ±100 MB sekali saja.

### c. API key ElevenLabs

1. Buat akun di elevenlabs.io → **Profile → API Keys → Create**. Centang izin *Text to Speech*,
   *Sound Effects* dan *Voices (read)*.
2. Salin `.env.example` menjadi `.env`, lalu isi:

```
ELEVENLABS_API_KEY=sk_xxxxxxxxxxxxxxxx
```

`.env` tidak pernah di-commit dan key tidak pernah ditulis ke log.

Opsional: `ANTHROPIC_API_KEY=` agar naskah ditulis oleh Claude (lebih bagus). Tanpa itu, aplikasi
memakai penulis template lokal.

---

## 2. Membuat video dari satu ide

```bash
npm run buat -- "Pemuda desa miskin menemukan pedang tua di gua dan menjadi pendekar"
```

Yang terjadi otomatis:
1. naskah 8–15 adegan (hook di 3 detik pertama) → `proyek/<nama>/naskah.md`
2. storyboard → `storyboard.json` (latar, karakter, ekspresi, aksi, kamera, transisi, SFX)
3. narasi ElevenLabs + timestamp per kata → `suara/` (perkiraan biaya ditampilkan dulu)
4. efek suara ElevenLabs → `sfx/`
5. karakter & latar SVG → `aset/` (karakter juga disimpan di `pustaka/` agar konsisten antar video)
6. musik latar (disintesis, bebas hak cipta) dengan ducking saat narasi → `musik/`
7. subtitle kata-per-kata + `.srt` → `subtitle/`
8. render MP4 H.264/AAC 1080×1920 + `thumbnail.png` → `render/`
9. laporan di terminal, termasuk karakter ElevenLabs yang terpakai (`log/biaya-elevenlabs.log`)

Opsi:

| Opsi | Arti |
|---|---|
| `--nama contoh` | nama folder proyek |
| `--gaya kultivasi` | `kartun-flat`, `kultivasi`, `horor-ringan`, `dongeng-anak` |
| `--voice <voice_id>` | voice narator |
| `--tanpa-suara` | tanpa ElevenLabs (mode pratinjau, waktu subtitle diperkirakan) |
| `--tanpa-sfx` | tanpa efek suara |
| `--tanpa-render` | siapkan semuanya, render nanti |

Menjalankan ulang perintah dengan `--nama` yang sama **memakai storyboard yang sudah ada** dan hanya
membuat audio yang belum ada (semua audio di-cache berdasarkan hash → tidak ada kredit terbuang).

---

## 3. Dashboard studio

```bash
npm run studio
```

Buka **http://localhost:3000**:

- daftar proyek + tombol **Buat Video Baru**
- pratinjau langsung (Remotion Player) + timeline adegan: ubah urutan, durasi, narasi, ekspresi,
  aksi, kamera, transisi, partikel, karakter
- tab **Suara**: pilih voice (ada tombol dengar contoh), setelan stability/kecepatan, perkiraan biaya,
  **Generate Ulang Suara** per adegan
- tab **Subtitle & Gaya**: font, ukuran, warna sorotan, posisi, preset gaya, volume musik & ducking
- tab **Pustaka**: karakter & latar yang bisa dipakai ulang, ubah warna karakter
- tab **Render**: **Render Video** dan **Buka Folder Hasil**

Semua perubahan tersimpan otomatis ke `storyboard.json`.

---

## 4. Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run render -- <nama>` | render ulang proyek (tanpa memanggil ElevenLabs) |
| `npm run pustaka` | ekspor semua karakter & latar ke `pustaka/` + `pustaka/galeri.html` |
| `npm run tes:elevenlabs` | cek key, kuota, TTS (±33 karakter), cache, SFX |
| `npm run tes:render -- <nama>` | gambar 1 frame per adegan ke `cache/tes-frame/` untuk cek visual cepat |

---

## 5. Struktur folder

```
KAMAR_EDITOR/
├── app/              kode (Remotion, pipeline, server, dashboard)
├── .env              API key (jangan di-commit)
├── referensi/        video/gambar contoh gaya + gaya.md
├── proyek/<nama>/    naskah.md, storyboard.json, suara/, sfx/, musik/, aset/, subtitle/, render/, unduhan/
├── pustaka/          karakter, latar, preset yang bisa dipakai ulang
├── cache/            cache ElevenLabs, bundle Remotion, file sementara (TMPDIR)
└── log/              keputusan.md, error.log, biaya-elevenlabs.log
```

---

## 6. Kalau ada masalah

| Pesan | Solusi |
|---|---|
| *API key ElevenLabs belum diisi / salah* | periksa `.env` |
| *Kuota ElevenLabs habis* | tunggu kuota terisi ulang atau upgrade paket; video tetap dirender dalam **mode pratinjau** |
| *Voice ini dari Voice Library* | voice library butuh paket berbayar — pilih voice "premade" |
| *API key tidak punya izin* | buat key baru dengan izin Sound Effects; sementara video dibuat tanpa SFX |
| *FFmpeg tidak ditemukan* | pasang FFmpeg (lihat langkah 1a) |
| render gagal mengunduh Chrome | isi `REMOTION_BROWSER=` di `.env` dengan path Chrome/Chromium yang sudah ada |

Detail error selalu dicatat di `log/error.log`.

---

## 7. Batasan yang diketahui

- Gerak mulut berdasarkan **volume suara**, bukan fonem — terlihat hidup, tapi tidak persis membentuk huruf.
- Jenis latar terbatas (desa, gua, hutan bambu, puncak × pagi/siang/senja/malam) dan properti terbatas;
  menambah latar baru berarti menambah komponen SVG di `app/src/remotion/latar/`.
- Penulis template lokal (tanpa `ANTHROPIC_API_KEY`) menghasilkan cerita yang lebih generik.
- Musik prosedural sederhana; untuk hasil terbaik taruh file musik sendiri di `proyek/<nama>/musik/`.
- Render memakai CPU; video 60 detik butuh ±3–4 menit di laptop biasa.
