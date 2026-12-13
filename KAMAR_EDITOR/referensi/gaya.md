# Gaya Visual — Kamar Editor

Folder `referensi/` masih kosong, dan link referensi TikTok (https://vt.tiktok.com/ZSGhvkesJ/) tidak bisa
diunduh otomatis (butuh login/anti-bot). Karena itu dipakai **gaya bawaan** di bawah ini.

> Ingin gaya mengikuti video tertentu? Taruh video/screenshot di folder ini, lalu ekstrak frame:
> `ffmpeg -i referensi/contoh.mp4 -vf fps=1 referensi/frame-%03d.png` dan sesuaikan preset di
> `app/src/shared/preset.ts` (warna, ukuran subtitle, partikel, grading).

## Gaya bawaan
- **Format:** 1080×1920 (9:16), 30 fps, durasi 45–90 detik, 8–15 adegan.
- **Gambar:** kartun 2D flat, garis tepi gelap tebal, bayangan sederhana, karakter ekspresif
  (kepala besar, mata besar, alis tegas).
- **Gerak:** parallax latar 3–4 lapis, kamera pelan (zoom-in, geser, guncang saat dramatis), napas idle,
  kedip, gerak mulut mengikuti suara, partikel (debu, kunang-kunang, daun, salju, bara, energi).
- **Narasi:** dramatis, kalimat pendek, 3 detik pertama berisi hook + judul besar.
- **Subtitle:** besar di tengah-bawah, huruf kapital tebal (Baloo 2 800), 3 kata per tampilan,
  kata aktif disorot kuning dengan efek "pop".
- **Transisi:** pudar, gelap, kilat putih, geser, zoom.

## Preset
| Preset | Nuansa |
|---|---|
| Kartun Flat | cerah, ceria, warna jenuh |
| Cerita Kultivasi / Fantasi Timur | emas, giok, kabut, cahaya energi (dipakai proyek `contoh-pertama`) |
| Horor Ringan | dingin, biru-ungu, vinyet gelap, grain |
| Dongeng Anak | pastel lembut, subtitle bulat |
