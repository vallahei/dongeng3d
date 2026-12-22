# 🎬 KAMAR EDITOR

> 📖 **Bingung? Buka `PANDUAN.html`** (klik dua kali, atau tombol **📖 Panduan** di dashboard). Isinya: cara mulai, kamus kata kunci (latar, waktu, cuaca, tokoh, budaya, senjata, musik), arti semua tombol, dan solusi masalah, lengkap dengan kotak pencarian.

Studio pembuat **video animasi cerita pendek vertikal 9:16** (TikTok / Reels / Shorts) — lengkap dengan
narasi, subtitle kata-per-kata, efek suara, dan musik latar.

- Semua **gambar & animasi dibuat dari kode** (SVG + React + Remotion) → gratis, tanpa layanan gambar berbayar.
- Semua **suara (narasi, suara tokoh, efek suara) lewat ElevenLabs**.
- Semua file (kode, proyek, audio, render, cache, log) tinggal di **satu folder ini**.

---

## 1. Pasang sekali — semuanya terunduh otomatis

**Cukup klik dua kali:**

| Sistem | Jalankan |
|---|---|
| Windows | `MULAI.bat` |
| macOS | `MULAI.command` (pertama kali: klik kanan → Open) |
| Linux | `bash mulai.sh` |

Saat pertama dijalankan, skrip ini mengunduh sendiri semua yang dibutuhkan, **semuanya ke dalam folder
KAMAR_EDITOR** (tidak ada yang dipasang ke sistem):

| Yang diunduh | Disimpan di | Keterangan |
|---|---|---|
| Node.js 22 portabel | `alat/node/` | hanya bila Node.js 20+ belum ada; checksum diverifikasi |
| Paket aplikasi (Remotion, React, dll.) | `app/node_modules/` | cache unduhan di `cache/npm/` |
| FFmpeg & FFprobe | ikut paket Remotion | tidak perlu instal FFmpeg terpisah |
| Browser render (Chrome Headless Shell ±100 MB) | `app/node_modules/.remotion/` | bila gagal, Chrome/Edge yang sudah terpasang dipakai otomatis |
| File `.env` | `.env` | disalin dari `.env.example` |

Setelah itu studio terbuka sendiri di browser (http://localhost:3000). Klik berikutnya langsung membuka
studio tanpa mengunduh ulang. Untuk mengulang/memperbaiki unduhan: `MULAI.bat pasang` atau
`bash mulai.sh pasang` (atau `npm run pasang` bila Node.js sudah ada).

### a. Cara manual (opsional)

Kalau Node.js 20+ sudah terpasang:

```bash
cd KAMAR_EDITOR
npm run pasang
```

`npm run pasang` = `npm install` + `npm run siapkan` (unduh browser render, cek FFmpeg, buat `.env`).

### b. API key ElevenLabs (satu-satunya yang harus diisi sendiri)

1. Buat akun di elevenlabs.io → **Profile → API Keys → Create**. Centang izin *Text to Speech*,
   *Sound Effects* dan *Voices (read)*.
2. Buka file `.env` (dibuat otomatis saat pemasangan), lalu isi:

```
ELEVENLABS_API_KEY=sk_xxxxxxxxxxxxxxxx
```

`.env` tidak pernah di-commit dan key tidak pernah ditulis ke log.

Disarankan (gratis): `GEMINI_API_KEY=` dari https://aistudio.google.com/apikey (klik **Create API key**,
kuncinya diawali `AIza…`) agar naskah, arahan visual, dan riset "Cari inspirasi" ditulis oleh **Google Gemini**.
Opsional: `ANTHROPIC_API_KEY=` agar Claude yang menulis. Bila keduanya diisi, Gemini dipakai (ubah dengan
`KAMAR_PENULIS=claude`). Tanpa kunci AI, aplikasi memakai penulis template lokal.

---

## 2. Membuat video dari satu ide

```bash
npm run buat -- "Polisi Jujur dan Ojol Misterius"
```

**Cukup ketik judul.** Di dashboard: **＋ Buat Video Baru** → ketik judul → **🎬 Jalankan Pipeline**.

Yang terjadi otomatis:
1. naskah lengkap ditulis dari judul (Gemini/Claude; tanpa kunci AI: penulis lokal) dan disimpan juga di
   `naskah/` agar bisa diedit di 📝 Penulis Naskah → `proyek/<nama>/naskah.md`
   - **tokoh berpakaian sesuai perannya** (polisi berseragam, dokter berjas putih, raja bermahkota, …)
   - **suara tiap tokoh berbeda** (dipilih dari jenis kelamin & usia tokoh)
   - **emosi per kalimat** → nada suara ElevenLabs + mimik wajah tokoh (baris tanpa emosi ditebak dari kata & tanda bacanya)
   - **musik** dipilih sesuai suasana & budaya cerita
   - **hook 3 detik pertama**: kalimat pembuka yang memancing penasaran + teks layar besar yang menghantam
     masuk dengan kilat putih, kamera mendekat cepat, dan hentakan suara pembuka (disintesis gratis, tanpa
     kredit). Teks hook bisa diubah di tab **Subtitle & Gaya → Hook pembuka**.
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
| `--durasi 2m` | target panjang video: `1m` (bawaan), `2m`, `3m` — atau detik, mis. `150` |

Menjalankan ulang perintah dengan `--nama` yang sama **memakai storyboard yang sudah ada** dan hanya
membuat audio yang belum ada (semua audio di-cache berdasarkan hash → tidak ada kredit terbuang).

---

### Video lebih panjang (2–3 menit)

Pilih **Durasi target** di jendela *Buat Video Baru*, atau pakai `--durasi`:

```bash
npm run buat -- "ketukan di pukul tiga" --durasi 2m
```

Claude (bila `ANTHROPIC_API_KEY` diisi) diberi target jumlah adegan & panjang narasi, plus struktur alur
untuk video panjang (konflik bertingkat, kejutan tiap ±30 detik); kalau naskahnya kependekan, Claude diminta
memperpanjang sekali lagi. Penulis lokal (tanpa key Claude) sanggup sampai ±2 menit.
Patokan: ±13,5 kredit ElevenLabs per detik narasi (1 menit ≈ 800, 2 menit ≈ 1.600, 3 menit ≈ 2.400).

### 📝 Penulis Naskah — tulis & atur durasi naskah dulu, baru jadikan video

Klik dua kali **PENULIS-NASKAH.bat** (Windows) / **PENULIS-NASKAH.command** (macOS) / `bash penulis-naskah.sh`
(Linux), atau klik tombol **📝 Penulis Naskah** di bagian atas dashboard (alamat: http://localhost:3000/#naskah).

- **🔎 Cari inspirasi otomatis**: isi tema (atau kosongkan agar dipilihkan), pilih jenis cerita (cerita rakyat,
  misteri, fabel, sejarah, kisah inspiratif, mitologi) dan durasi → aplikasi mencari bahan di internet lalu menulis
  naskahnya sendiri. Dengan `GEMINI_API_KEY`, Gemini mencari di **Google**; dengan `ANTHROPIC_API_KEY`, Claude memakai **pencarian web** (membaca beberapa sumber, lalu
  menceritakan ulang dengan kata-katanya sendiri). Tanpa key, bahan diambil gratis dari **Wikipedia bahasa
  Indonesia** dan kalimatnya disusun menjadi naskah narator. Sumber selalu dicantumkan di naskah. Centang
  *langsung buatkan proyek videonya* agar sekalian jadi proyek video.
- Cara lain membuat **Naskah Baru**: ✨ *tulis dari ide* (Claude, atau penulis lokal tanpa key), 📋 *tempel naskah
  sendiri* (satu baris = satu adegan, dialog ditulis `NAMA: kalimat`; format `naskah.md` juga dikenali),
  atau ✍ *mulai kosong*.
- **Durasi bebas 30 detik – 5 menit** (geser per 15 detik, atau tombol cepat 30d / 45d / 1m / 1½m / 2m / 3m / 4m / 5m).
  Meteran di kanan menunjukkan perkiraan durasi vs target (*kurang / pas / kelebihan*), berapa karakter yang
  perlu ditambah, dan biaya kredit ElevenLabs.
- Tiap baris menampilkan detik mulai & panjangnya, pilihan pembicara (narator / tokoh), dan kolom *arahan visual*
  (tidak dibacakan, mis. `gua · malam · Raka terkejut`). Baris bisa disisip, digeser, dihapus; **Ctrl+Enter** =
  baris baru.
- **✨ Perpanjang / Persingkat otomatis** ke target: Claude menulis ulang sampai pas. Tanpa Claude: baris di tengah
  dibuang (persingkat), atau adegan dari kerangka cerita disisipkan (hanya untuk naskah buatan penulis lokal).
- **Salin teks / unduh .md / .txt**. Semua naskah tersimpan otomatis di folder `naskah/`.
- **🎬 Kirim ke Studio Video**: teks dipakai persis apa adanya; Claude (atau *sutradara otomatis* tanpa key)
  menyusun latar, waktu, ekspresi, gerakan, kamera, transisi, partikel & efek suara untuk setiap baris, lalu
  proyek terbuka di Studio Video.

Lewat terminal:

```bash
npm run naskah -- "anak penjual kayu menemukan naga kecil" --durasi 90
npm run naskah -- --impor naskahku.txt --durasi 2m
npm run naskah -- --sesuaikan <id-naskah> --durasi 3m
npm run naskah -- --inspirasi "legenda danau" --jenis misteri --durasi 2m
npm run naskah -- --inspirasi --durasi 90        # tema dipilihkan otomatis
npm run naskah -- --daftar
npm run buat -- --naskah <id-naskah>
```

### 🎭 Tokoh, pakaian & tempat otomatis untuk setiap cerita baru

Setiap cerita baru otomatis mendapat tokoh dan tempat yang sesuai naskahnya. Anda tidak perlu mengatur apa pun.

- **Tokoh dicari dari naskah**, termasuk tokoh yang hanya disebut narator (misalnya "Patih Gajah Mada", "Ratu Tribhuwana", "Raja Hayam Wuruk").
- **Penampilan ditiru dari peran tokoh:**
  - raja dan ratu memakai mahkota, kain panjang, dan kalung emas;
  - patih memakai blangkon (dan zirah bila ia prajurit);
  - prajurit memakai helm dan zirah;
  - ulama memakai sorban atau peci dan jubah;
  - petani dan nelayan memakai caping;
  - putri memakai sanggul;
  - pertapa memakai jubah dan berjenggot;
  - hantu tampil tembus cahaya.
  Warna setiap tokoh berbeda. Tokoh yang sama selalu tampil sama di video berikutnya.
- **Tempat dipilih dari isi naskah.** Ada 18 latar, masing-masing dalam 4 waktu (pagi, siang, senja, malam): desa, sawah, gua, hutan bambu, **hutan tropis**, puncak, **pegunungan/gunung berapi**, **sungai & air terjun**, istana, candi, pantai/laut, padang/medan perang, **kota**, **pasar**, **rumah (dalam ruangan)**, **kuburan**, **gurun**, dan **salju**.
- Tokoh baru tersimpan di `pustaka/karakter/` dan bisa diubah di tab **Pustaka**. Di sana ada pilihan tutup kepala, pakaian, kalung, dan selendang.
- Kalau ada key Claude, Claude yang merancang tokohnya. Tanpa key, perancang otomatis yang bekerja.

### ✨ Naskah dari Google Gemini → video yang mengikuti pakaian, suara & emosi

**Cara 1 — tanpa kunci (gemini.google.com):** Penulis Naskah → **Naskah Baru → 📋 Tempel naskah** → isi ide &
durasi → **📋 Salin prompt untuk Gemini** → buka gemini.google.com, tempel & kirim → salin jawabannya ke kotak
teks → **Buat dari Teks**. **Cara 2 — otomatis:** isi `GEMINI_API_KEY` di `.env`; semua tombol ✨ tulis, 🔎 cari
inspirasi, dan arahan visual memakai Gemini.

Format yang dibaca Kamar Editor (prompt-nya sudah meminta Gemini menulis seperti ini):

```
## Tokoh
- **Pangeran Arya** — pangeran muda. Pakaian: jubah biru tua bersulam emas, celana putih. Aksesoris: mahkota emas, keris. Suara: muda, tegas.
## Naskah
1. [istana · malam · hujan] (misterius) Malam itu, petir menyambar menara istana...
2. RATU KENCANA (menangis): Arya... jangan pergi, Nak!
```

- **Pakaian & aksesoris** (warna + jenis: jubah, kebaya, beskap, zirah, sarung; mahkota, blangkon, peci, sorban,
  caping, helm, kerudung, ikat kepala, kalung, selendang, topeng; rambut, jenggot, kulit; senjata adat) langsung
  diterapkan ke tokoh. Bila tokoh sudah ada di Pustaka, busana khusus itu hanya berlaku di video tersebut.
- **Suara:** setiap tokoh yang berdialog otomatis mendapat **voice ElevenLabs sendiri** yang cocok dengan profilnya
  (laki-laki/perempuan, muda/tua, "berat", "lembut", "serak", "tegas"…), berbeda dari narator, dan disimpan di
  desain tokoh supaya sama di video berikutnya. Tokoh yang dialognya sudah bersuara tidak diubah.
- **Emosi** `(marah)`, `(berbisik)`, `(menangis)`, `(tegas)`, … mengubah **nada suara** (stability/style/kecepatan
  ElevenLabs) dan **ekspresi wajah** pembicara. Bisa diubah per baris di Penulis Naskah atau di tab Adegan.
- **[tempat · waktu · cuaca]** menentukan latar adegan.

### 🎞 Memindahkan & menghapus

- **Pindah adegan ke urutan mana pun:** seret klip di timeline, atau pilih **↔ Pindah ke…**. Suara, tokoh, dan
  arahan ikut pindah. Di Penulis Naskah, tiap baris punya pilihan **↔** yang sama.
- **Hapus video:** arahkan mouse ke proyek di panel kiri → **🗑** (atau tab Render → *Hapus video ini*). Yang
  dihapus **hanya file videonya**. Naskah (`naskah/`), tokoh beserta pakaian & aksesorisnya (`pustaka/karakter`),
  suara, SFX, musik, subtitle, dan storyboard disimpan di **📦 Arsip data** (`KAMAR_EDITOR/arsip/`). Klik
  **↩ Pulihkan** untuk menjadikannya proyek lagi — tinggal render, tanpa membuat suara ulang. *Hapus file video*
  di tab Render menghapus MP4 saja dan proyeknya tetap di daftar.

### 👑 Panggung otomatis: figuran, singgasana & posisi duduk

Setiap render, sutradara membaca narasi tiap adegan dan **mengisi panggung** sesuai cerita:

- **Raja/ratu di istana duduk di singgasana emas** lengkap dengan payung kebesaran, kipas bulu merak, dan karpet merah. Mereka dijaga **pengawal bertombak** dan ditemani **dayang**. Saat sidang ("para menteri", "menghadap", "balairung"), para menteri duduk bersila menghadap.
- Raja dan pangeran memakai **jubah kebesaran**.
- **Adegan perang** ("pasukan", "menyerbu", "pertempuran") diisi barisan prajurit. **Pasar** diisi pedagang dan warga. "Warga berkumpul" memunculkan kerumunan. "Para santri mengaji" memunculkan santri yang bersila. Di sawah ada petani.
- Narasi tentang orang banyak yang tidak menyebut tokoh (misalnya "Pasar ramai sekali") hanya menampilkan kerumunannya, tanpa memaksa tokoh utama hadir.
- Adegan sepi ("sendirian", "sunyi", "termenung"), gua, kuburan, dan hantu sengaja dibiarkan tanpa figuran.
- Busana dan senjata figuran mengikuti budaya cerita (Jawa, Aceh, Dayak, …).
- **Proyek lama langsung ikut.** Cukup buka dan render ulang.
- **Atur sendiri** di tab **Adegan → 🎬 Panggung**: *Otomatis*, *Atur sendiri* (geser jumlah pengawal, dayang, pasukan, warga, dll.), atau *Tanpa figuran*. Posisi duduk tiap tokoh diatur di **Karakter → Posisi tubuh** (singgasana, kursi, bersila, berdiri).
- **Posisi figuran**: di mode *Atur sendiri*, tiap kelompok figuran punya pengatur **Geser kiri · kanan**, **Mundur · maju** (maju = tampak lebih dekat & besar), **Rapat · renggang**, dan **Hadap kiri/kanan**. Tombol **↺ Posisi otomatis** mengembalikan tata letak sutradara. Figuran yang diatur sendiri tidak diubah lagi oleh sutradara otomatis.

### 👷 Profesi, alat kerja & kendaraan

Bukan cuma busana kerajaan. Tokoh modern otomatis memakai **seragam pekerjaannya** (43 profesi):

- **Keamanan & pemerintahan:** TNI (loreng, baret), POLRI (seragam cokelat, topi dinas), satpam, pemadam kebakaran, tim SAR, PNS/ASN (khaki), pejabat/direktur (jas & dasi), karyawan kantoran (kemeja, dasi, kartu ID), hakim.
- **Kesehatan & pendidikan:** dokter (jas putih, stetoskop), perawat, guru/dosen, murid SD/SMP/SMA, mahasiswa.
- **Lapangan:** kuli bangunan (helm proyek, rompi pemantul), mandor/insinyur, montir, tukang kayu, petugas kebersihan, petani (caping), peternak, nelayan, pedagang, koki, pelayan, ojol, sopir, pilot, astronot, wartawan, programmer, musisi, pelukis, tukang cukur, atlet, pemuka agama.
- **Dongeng:** penyihir, peri, bajak laut, jin, pengembara.

Profesi dikenali dari peran tokoh ("Bripka Budi, polisi lalu lintas") atau narasi ("seorang dokter bernama Sari"). Pakaian yang ditulis di naskah tetap menang ("memakai jaket kulit dan kacamata", "berkemeja biru di balik jas putih"). Di kota, figuran ikut berpakaian modern.

**Alat kerja (43):** cangkul, sabit, jala, pancing, dayung, kapak, palu, sekop, gergaji, kunci inggris, laptop, ponsel, map, buku, mikrofon, kamera, gitar, wajan, sapu, suntikan, senter, selang, tongkat sihir, lentera, dan lainnya. Tokoh memegangnya bila alat atau kata kerjanya disebut ("mencangkul", "memancing", "memotret", "menelepon").

**Kendaraan & tunggangan (39):** mobil, taksi, mobil polisi, ambulans, angkot, bus, truk, pemadam, jip, tank, traktor, motor, sepeda, becak, bajaj, delman, gerobak, kereta api, perahu, sampan, kapal, kapal layar, speedboat, pesawat, helikopter, balon udara, roket, kuda, gajah, unta, kerbau, serta karpet terbang, naga, kereta kencana, kereta labu, sapu terbang, garuda, kuda bersayap, dan awan terbang.

- "naik motor", "menunggangi kuda", "terbang dengan sapu terbang", "bersepeda", "mendayung" → tokoh duduk di atasnya dan bergerak.
- Kendaraan yang hanya disebut ("sebuah truk melintas") muncul sebagai properti diparkir atau melintas.
- Atur sendiri: tab **Pustaka** → karakter (Profesi, Alat kerja, Gantungan leher, Berkacamata, Berdasi, Garis pemantul) dan tab **Adegan** (Memegang senjata / alat, Naik kendaraan / tunggangan).
- Gambar semua profesi, alat, dan kendaraan ada di **PANDUAN.html**.

### 🌦 Waktu & cuaca

- **Waktu:** pagi, siang, **sore**, senja (matahari terbenam), dan malam.
- **Cuaca:** cerah, **terik** (silau panas), berawan, mendung, gerimis, **hujan** (lengkap dengan percikan di tanah), **badai** (petir dan kilat), dan **kabut**.
- **Otomatis dari naskah:**
  - "hujan deras", "petir menyambar", "kabut tebal", "matahari terik", dan "menjelang sore" langsung terlihat di video.
  - Hujan terus turun di adegan berikutnya sampai naskah menyebut "hujan reda" atau tempat berganti.
  - Dari dalam rumah, badai tetap terlihat lewat jendela.
- **Atur sendiri:** tab **Adegan** → **Waktu** dan **Cuaca / keadaan**.
- **Proyek lama:** klik **🎨 Latar otomatis** (di atas timeline) untuk mengatur ulang latar, waktu, dan cuaca semua adegan dari narasinya. Narasi dan suara tidak berubah.

### ⚔️ Senjata adat per suku

Daftar senjata adat dikelompokkan per budaya: Jawa, Sunda, Bali, Madura, Betawi, Melayu, Minangkabau, Aceh, Batak, Palembang, Dayak, Bugis/Makassar, Toraja, Minahasa, Maluku, Papua, NTT, NTB, dan Nusantara umum. Ada 37 senjata, antara lain keris, kujang, golok, celurit, rencong, mandau, badik, piso, kerambit, klewang, sumpit, busur-panah, dan perisai.

- **Budaya dikenali dari naskah.** Contohnya: Majapahit → Jawa, Cut Nyak Dhien → Aceh, Dayak → Kalimantan.
- **Senjata dipilih sesuai budaya dan peran.** Tokoh memegang senjata adatnya saat bertarung atau saat senjata disebut di naskah.
- Daftar lengkap ada di tab **Pustaka → ⚔️ Senjata adat per suku**.
- Untuk memilih sendiri per adegan, pakai tab **Adegan → Memegang senjata**. Untuk senjata bawaan tokoh, pakai editor karakter di Pustaka.

### 🎵 Musik pengiring beragam

Ada 33 gaya musik. Semuanya disusun oleh kode, jadi orisinal dan bebas royalti.

- **Suasana:** santai, hangat, ceria, sedih, misteri, horor, menegangkan, perang, epik, dan religi.
- **Alunan suku:** gamelan Jawa, gamelan Bali, degung Sunda, talempong Minang, gondang Batak, sape Dayak, sasando NTT, kolintang Minahasa, tifa Papua, gambus Melayu, rapai Aceh, dan lainnya.
- **Pilihan "Otomatis":**
  - cerita horor, perang, atau tegang mendapat musik yang sesuai;
  - selain itu, musik mengikuti suku yang terdeteksi;
  - kalau tidak ada suku yang terdeteksi, musik mengikuti suasana cerita.
- Untuk mengganti musik, buka tab **Subtitle & Gaya → Musik pengiring**. Tombol **▶ Dengar contoh** memutar contoh, dan tombol **🎵 Susun ulang musik dengan gaya ini** menyusun musik baru. Semua gaya bisa didengar di tab **Pustaka → 🎵 Musik pengiring**.

### 🔄 Memperbarui tanpa kehilangan proyek

Klik dua kali **`PERBARUI.bat`**. Aplikasi akan mengunduh versi terbaru dan hanya mengganti file aplikasi. Yang **tidak** disentuh: `.env`, `proyek\`, `naskah\`, karakter buatan Anda, `cache\`, dan `alat\`.

### 🕌 Kisah para nabi & Arab kuno
Cerita yang menyebut Makkah, Madinah, Quraisy, Ka'bah, berhala, Namrud, nabi, rasul, unta, gurun, dll. otomatis memakai:
- **Latar**: kota Arab kuno (rumah tanah liat, kurma, sumur), Ka'bah di lembah Makkah, balairung raja Arab (pilar, tirai, anglo, berhala).
- **Busana**: gamis, bisht berlis emas, abaya, cadar, imamah, keffiyeh + igal, sorban raja; pedang Arab (saif) di pinggang, khanjar, tombak. Figuran ikut berbusana Arab.
- **Berhala**: batu, emas, kayu, deretan berhala — muncul bila narasi menyebut berhala/Hubal/Lata/Uzza/Manat.
- **Rambut, jenggot, kumis**: gondrong, keriting, kuncir, ikal, kepang dua, cepak; jenggot pendek/lebat/runcing/panjang; kumis tipis/tebal/melintang.
- **Musik**: Gurun Arab (hijaz) & Renungan Hijaz.
- **Nabi & rasul** selalu tampil dengan **wajah bersinar bertuliskan نبي** (tokoh lama "Nabi (cahaya)" sudah dihapus; video yang memakainya otomatis beralih ke *Nabi (wajah bersinar)*). **Malaikat** tampil sebagai **cahaya terang**.
- **Sutradara kisah otomatis saat render** (juga di pratinjau), dibaca dari narasi tiap adegan:
  - dibakar / api unggun → kobaran api besar + asap tebal; nabi **terikat tali** di tengah api;
  - "kayu" / menyalakan api → prajurit Namrud **melempar kayu** ke api unggun;
  - "dilontarkan / manjaniq / pelontar" → nabi diletakkan di **alat pelontar** lalu terlempar ke api;
  - "menghancurkan berhala" → nabi **mengayunkan kapak**, berhala retak → runtuh → jadi **puing**;
  - "kapak di leher berhala" → berhala besar dengan **kapak tergantung di lehernya**, di antara puing;
  - "berdoa" → nabi **menengadahkan tangan** dengan cahaya dari langit.
  Cukup sekali klik **Render**; matikan per adegan dengan "sutradaraOtomatis": false.
- **Menghapus video tidak menghapus datanya**: storyboard (aksi), tampilan tokoh (disalin ke `aset/karakter`), suara, naskah & teks disimpan di **Arsip** dan bisa dipulihkan; hanya file mp4-nya yang dihapus.
- **Nabi dengan wajah ditutup sinar**: tubuh dan busananya digambar (gamis, jubah hijau, imamah putih), tetapi wajahnya tertutup cakram cahaya bertuliskan **نبي** ("nabi"), dengan api cahaya di belakang kepala — seperti lukisan miniatur Islam. Pakai tokoh pustaka *Nabi (wajah bersinar)*, tulis di deskripsi tokoh "wajahnya ditutup sinar bertuliskan nabi", atau centang Pustaka → **Wajah ditutup sinar** (tulisannya bisa diganti, mis. رسول).

### 📜 Tokoh sejarah Islam (225 tokoh)
Tulis saja namanya di naskah — penampilannya otomatis mengikuti zamannya, dan semuanya ada di **Pustaka → 📜 Tokoh sejarah Islam** (dikelompokkan, bisa dicari):
- **Khulafaur Rasyidin & panglima zaman sahabat**: Abu Bakar, Umar bin Khattab (gamis bertambal, tinggi besar), Utsman, Ali bin Abi Thalib (imamah hitam, pedang **Dzulfiqar**), Khalid bin Walid (helm berlilit sorban merah), Sa'ad bin Abi Waqqas (busur), Amr bin Ash, Abu Ubaidah, Hamzah, Zubair, Ja'far, Zaid bin Haritsah, Usamah, Qa'qa', Khaulah binti Azwar, dll.
- **Sahabat & shahabiyah**: Bilal, Salman al-Farisi, Abu Hurairah, Ibnu Mas'ud, Mu'adz, Abu Dzar, Ammar, Sumayyah, Nusaibah, Asma binti Abu Bakar, Rufaidah, dll.
- **Tabi'in, Umayyah, Abbasiyah, Andalusia**: Umar bin Abdul Aziz, Hasan al-Bashri, Uwais al-Qarni, Tariq bin Ziyad, Musa bin Nushair, Harun ar-Rasyid, al-Ma'mun, Abdurrahman ad-Dakhil, Yusuf bin Tasyfin, dll.
- **Ayyubiyah, Zanki, Seljuk, Mamluk** (helm berlilit sorban): Salahuddin al-Ayyubi, Nuruddin Zanki, Saifuddin Qutuz, Baibars, Alp Arslan, dll.
- **Turki Utsmani** (sorban besar & kaftan, pedang kilij): Ertugrul, Utsman, Muhammad al-Fatih, Sulaiman al-Qanuni, Barbarossa, Abdul Hamid II, dll.
- **Imam mazhab, ulama, sufi & ilmuwan**: Abu Hanifah, Malik, Syafi'i, Ahmad, Bukhari, Muslim, al-Ghazali, Ibnu Taimiyah, Ibnu Katsir, an-Nawawi, Rumi, al-Khawarizmi, Ibnu Sina, Ibnu Khaldun, Ibnu Batutah, dll.
- **Wali Songo & tokoh Islam Nusantara**: sembilan wali, Raden Patah, Sultan Agung, Fatahillah, Iskandar Muda, Malahayati, Cut Nyak Dhien, Diponegoro, Imam Bonjol, Sultan Hasanuddin, KH Hasyim Asy'ari, KH Ahmad Dahlan, Buya Hamka, dll.

Ejaan bebas: "Ummar bin Khatab", "Ali bin Abu Tholib", "Saifuddin Qutus", "Muhammad Alfatih" tetap dikenali. Nama satu kata (Umar, Ali, Khalid, Bilal, Khadijah…) dikenali bila ceritanya berlatar Arab. Penampilan adalah perkiraan artistik menurut zamannya, bukan potret.
**Istri, putri & cucu Nabi** (Khadijah, Aisyah, Fatimah, Hasan, Husain, dst.) tampil sebagai **cahaya** seperti para nabi; bila ingin digambar, buka tokohnya di Pustaka dan hilangkan centang "Tampil sebagai cahaya".

### Perkemahan
Latar **perkemahan** (tenda, api unggun, hutan pinus) dan **kemah-gurun** (kemah Badui, unta) otomatis dipakai bila naskah menyebut *berkemah, tenda, kemah, pramuka*, atau *kemah di gurun / kafilah*. Para perkemah otomatis **duduk bersila di depan kemah** mengelilingi api unggun; jumlahnya bisa diatur di 🎬 Panggung → Atur sendiri → *Perkemah*.

### 🔁 Mengganti tokoh
Di tab **Adegan**:
- **Satu adegan**: di kotak *Karakter*, pilihan **Tokoh** kini berisi seluruh pustaka (tokoh umum, Arab kuno, dan 225 tokoh sejarah Islam per kelompok) lengkap dengan gambar kecilnya.
- **Seluruh video**: buka **🔁 Ganti tokoh di seluruh video** → pilih tokoh sekarang dan penggantinya → *Ganti tokoh*. Posisi, ekspresi, gerakan & senjata di tiap adegan tetap; dialognya ikut pindah ke tokoh baru, dan (bila dicentang) namanya di teks narasi ikut diganti. Adegan yang suaranya berubah ditandai "generate ulang".

### 🎯 Naskah persis sesuai judul
- Judul yang diketik dipakai **apa adanya** sebagai judul naskah (dan nama filenya).
- AI diberi aturan ketat: kisah yang dikenal (nabi, sejarah, legenda) diceritakan sesuai aslinya dengan
  tokoh, tempat & peristiwa asli; cerita baru wajib menjadikan semua unsur judul sebagai inti cerita.
- Untuk kisah yang dikenal, aplikasi mencari **rujukan Wikipedia** dulu lalu memberikannya ke AI.
- Setelah AI menulis, aplikasi **memeriksa** apakah kata-kata judul benar-benar dibahas. Bila tidak, AI diminta
  menulis ulang (maks. 2×). Bila Gemini gagal dan ada kunci Claude (atau sebaliknya), mesin lain dipakai.
- Bila AI tidak bisa dipakai sama sekali (kunci kosong/salah/kuota habis), muncul **kotak peringatan kuning**
  di bawah judul beserta alasannya dan tombol **✍ Tulis ulang sesuai judul**. Penyebab paling sering naskah
  "melenceng": `GEMINI_API_KEY` di `.env` belum diisi/salah — isi dengan kunci gratis dari
  https://aistudio.google.com/apikey.

### ✍️ Salah ketik tetap dipahami
Judul/tema/ide yang diketik dibetulkan otomatis sebelum ditulis: singkatan chat (yg, dgn, utk, gak),
ejaan tidak baku (jaman → zaman, mukjijat → mukjizat, sholat → salat), nama nabi/tokoh/tempat
(Ibrohim → Ibrahim, Kholid → Khalid, Namrut → Namrud, Badr → Badar), gelar (AS/SAW dibuang saat mencari),
kata ulang berangka (anak2 → anak-anak) dan salah ketik satu huruf pada kata yang dikenal. AI juga diperintah
memahami maksud teks yang salah ketik. Pencarian Wikipedia memakai saran ejaan Wikipedia bila hasilnya kosong.
Daftar kata ada di `app/src/shared/ejaan.ts` (boleh ditambah).

### 🆓 AI gratis cadangan (tanpa kunci)
Bila `GEMINI_API_KEY`/`ANTHROPIC_API_KEY` kosong atau gagal, naskah otomatis ditulis **AI gratis**:
1. **Ollama** di komputer sendiri bila terpasang (https://ollama.com, lalu misalnya `ollama pull qwen2.5:7b`) —
   offline & tanpa batas;
2. kalau tidak ada, **Pollinations.ai** lewat internet — gratis tanpa daftar.
Tidak perlu diatur apa pun. Matikan dengan `KAMAR_AI_GRATIS=mati` di `.env`. Hasil Gemini tetap lebih bagus.

### Mengatur ukuran (biar tampak realistis)
Di tab **Adegan**: tiap **tokoh** dan **properti** punya penggeser *Ukuran* dan *Posisi Y* (properti juga bisa dicerminkan atau ditaruh di depan tokoh). Di kotak **🎬 Panggung** ada *Ukuran figuran*, *Ukuran singgasana / kursi*, dan *Ukuran latar* (besar = bangunan tampak dekat, kecil = tampak jauh).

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
| `npm run naskah -- "ide" --durasi 2m` | tulis naskah saja (lihat *Penulis Naskah*) |
| `npm run buat -- --naskah <id>` | buat video dari naskah di `naskah/` |
| `npm run siapkan` | cek & unduh ulang yang kurang (FFmpeg, browser render, `.env`) |
| `npm run render -- <nama> --cepat` | render pratinjau 540×960, ±2× lebih cepat (cek alur) |
| `npm run render -- <nama>` | render ulang proyek (tanpa memanggil ElevenLabs) |
| `npm run pustaka` | ekspor semua karakter & latar ke `pustaka/` + `pustaka/galeri.html` |
| `npm run tes:elevenlabs` | cek key, kuota, TTS (±33 karakter), cache, SFX |
| `npm run tes:render -- <nama>` | gambar 1 frame per adegan ke `cache/tes-frame/` untuk cek visual cepat |

---

## 5. Struktur folder

```
KAMAR_EDITOR/
├── MULAI.bat / MULAI.command / mulai.sh   klik untuk pasang otomatis + buka studio
├── PENULIS-NASKAH.bat / .command / penulis-naskah.sh   sama, langsung ke Penulis Naskah
├── naskah/           naskah dari Penulis Naskah (<id>.json + <id>.md)
├── alat/             Node.js portabel (diunduh otomatis bila perlu)
├── app/              kode (Remotion, pipeline, server, dashboard)
├── .env              API key (jangan di-commit)
├── referensi/        video/gambar contoh gaya + gaya.md
├── proyek/<nama>/    naskah.md, storyboard.json, suara/, sfx/, musik/, aset/, subtitle/, render/, unduhan/
├── pustaka/          karakter, latar, preset yang bisa dipakai ulang
├── arsip/            data video yang dihapus (naskah, suara, musik, tokoh) — bisa dipulihkan
├── cache/            cache ElevenLabs, bundle Remotion, file sementara (TMPDIR)
└── log/              keputusan.md, error.log, biaya-elevenlabs.log
```

---

## 6. Kalau ada masalah

| Pesan | Solusi |
|---|---|
| *API key ElevenLabs belum diisi / salah* | periksa `.env` |
| *Port 3000 sedang dipakai* | Kamar Editor lama masih berjalan di jendela lain. Versi baru menutupnya otomatis; kalau masih muncul, tutup semua jendela hitam lalu jalankan MULAI.bat sekali lagi |
| *Kuota ElevenLabs habis* | tunggu kuota terisi ulang atau upgrade paket; video tetap dirender dalam **mode pratinjau** |
| *Voice ini dari Voice Library* | voice library butuh paket berbayar — pilih voice "premade" |
| *API key tidak punya izin* | buat key baru dengan izin Sound Effects; sementara video dibuat tanpa SFX |
| *FFmpeg tidak ditemukan* | jalankan ulang `MULAI.bat pasang` / `bash mulai.sh pasang`; atau isi `FFMPEG_PATH` & `FFPROBE_PATH` di `.env` |
| *Browser render belum ada* | periksa internet lalu ulangi pemasangan, atau pasang Google Chrome / Microsoft Edge (dipakai otomatis), atau isi `REMOTION_BROWSER=` di `.env` |

Detail error selalu dicatat di `log/error.log`.

---

## 7. Batasan yang diketahui

- Gerak mulut berdasarkan **volume suara**, bukan fonem — terlihat hidup, tapi tidak persis membentuk huruf.
- Latar terbatas pada 18 tempat (× 5 waktu × 8 cuaca). Tempat yang belum ada memakai latar paling mirip;
  menambah latar baru berarti menambah komponen SVG di `app/src/remotion/latar/`.
- Penulis template lokal (tanpa `ANTHROPIC_API_KEY`) menghasilkan cerita yang lebih generik.
- Musik prosedural sederhana; untuk hasil terbaik taruh file musik sendiri di `proyek/<nama>/musik/`.
- Render memakai CPU: setiap frame (30 per detik) digambar di browser, jadi video 60 detik butuh ±2–4 menit
  di laptop biasa. Pakai **⚡ Render Cepat** (540×960) untuk mengecek alur, lalu render final sekali saja.

### 🎞 Gerak realistis (render final)
Tab **Render → Gerak realistis** (disimpan per video):
- **🎬 Sinematik** (bawaan): animasi dihitung 60 fps lalu diberi *motion blur* seperti kamera sungguhan. Render ±2× lebih lama.
- **🤖 AI RIFE**: render 30 fps, lalu AI RIFE (gratis, open-source, berjalan di komputer sendiri memakai kartu grafis/Vulkan) menyisipkan gerakan di antara frame → 60 fps + motion blur. Diunduh otomatis sekali (±430 MB) ke folder `alat/rife`. Bila kartu grafis tidak mendukung, otomatis memakai penyisip frame FFmpeg (CPU, lambat). Bisa juga menunjuk RIFE sendiri lewat `KAMAR_RIFE=` di `.env`.
- **✨ Halus**: 60 fps tanpa blur. **⚡ Standar**: 30 fps (tercepat).
Render Cepat (540×960) selalu standar. Bila penghalusan gagal, video tetap tersimpan tanpa penghalusan.
AI video berbayar (Runway, Kling, Pika) tidak dipasang karena aplikasi ini memakai alat gratis saja.

### ⧉ Duplikat adegan
Di timeline, pilih adegan lalu klik **⧉ Duplikat**: salinan persis (narasi, suara, SFX, tokoh, aksi, properti, kamera, figuran) muncul tepat setelahnya. Suara asli dipakai bersama tanpa membuat ulang; bila narasi salinan diubah, suaranya dibuat sebagai file baru sehingga adegan asli tidak terganggu.

### 🐦 Tokoh burung & latar di atas awan
- Tokoh **burung** di Pustaka: *Burung Hudhud*, *Merpati*, *Gagak*, *Elang*, *Nuri*. Tokoh bernama "burung …", "hudhud", "merpati", dll. otomatis digambar sebagai burung (juga tokoh lama yang dulu tergambar seperti manusia).
- Aksi **terbang**: sayap mengepak dan tubuh melayang. Selain itu burung bertengger, menoleh, dan paruhnya bergerak saat bicara.
- **Membawa benda di paruh**: pilih di *Memegang* (Surat / gulungan pesan, Ranting zaitun, Bunga, Kurma, Cincin, atau alat lain).
- Latar baru **Di atas awan (langit)**: lautan awan, awan melintas cepat, burung kecil di kejauhan.
- Latar baru **Negeri Saba** (`negeri-saba`): bendungan Ma'rib dengan pintu air mengalir, kebun bertingkat hijau di kanan-kiri, rumah menara Yaman, kuil matahari berpilar, pohon kemenyan.
- Latar baru **Istana Ratu Balqis** (`istana-saba`): balairung marmer zamrud & emas, jendela matahari berkaca warna, tirai hijau, lampu gantung & pedupaan kemenyan, bertabur berlian berkilau.
- **Singgasana Ratu Balqis**: zamrud hijau berbingkai emas, bertabur berlian, berlambang matahari, karpet hijau. Dipakai otomatis di istana Saba, untuk tokoh bernama Balqis/Bilqis, dan untuk properti singgasana saat narasi menyebut "singgasana Balqis" (mis. saat dibawa ke istana Sulaiman).
- Properti baru **singgasana Ratu Balqis** (zamrud & berlian), terpisah dari singgasana raja. Otomatis muncul di istana Sulaiman saat narasi menceritakan singgasana dipindahkan "dalam sekejap mata" atau Balqis mengenali singgasananya.
- Latar baru **Istana kaca Nabi Sulaiman** (`istana-kaca`): lantai kaca bening; di bawahnya sungai mengalir, ikan warna-warni berenang, rumput air bergoyang. Otomatis untuk narasi "menyangka lantainya telaga air", "mengangkat ujung gaunnya", "ini bukanlah air", "lantai kaca".
- Narasi yang menyebut istana Balqis / pembesar Saba / negeri Saba / Ma'rib otomatis memakai latar Saba saat render. Di istana Sulaiman, Balqis berdiri sebagai tamu dan Sulaiman yang bersemayam.
- Otomatis dari narasi: "burung hudhud terbang ke negeri Saba membawa pesan Raja Sulaiman" → latar di atas awan, hudhud terbang membawa gulungan surat di paruhnya (cukup sekali Render). Hudhud yang disebut di narasi otomatis diambil dari Pustaka bila belum jadi tokoh.

### Kisah Nabi Yunus: laut lepas, tercebur & ikan paus
- Latar baru **Laut lepas** (`laut`): tengah samudra tanpa pantai, gelombang bergulung (lebih tinggi saat badai).
- Aksi baru **tercebur**: tokoh melompat dari kapal, tercebur, lalu setengah badannya di air (tangan menggapai, riak & cipratan).
- Properti baru **paus**: ikan paus raksasa muncul dari laut dan menyemburkan air. Bila ada tokoh yang tercebur, paus membuka mulut lebar, menyambar, lalu menelannya (tokoh hilang).
- Otomatis dari narasi saat Render: "menyentuh air / tercebur / terjun / dilempar ke laut" → latar laut + aksi tercebur + kapal di belakang; "ikan paus … menelannya" → ditambah paus yang menelan.


### ☪️ Kisah Islami menurut versi Islam
- Tema/judul tentang nabi, sahabat, Al-Qur'an, hadis, atau nama tokoh kisah Al-Qur'an (Adam, Hawa, Nuh, Luth, Yusuf, Musa, Sulaiman, …) otomatis diceritakan **menurut Al-Qur'an & hadis**.
- Riset Wikipedia hanya memakai bagian **"Dalam Islam"** dari artikel; kalimat versi Alkitab, Tanakh, Kitab Kejadian, Talmud, atau agama lain dibuang. Riset Google/Claude diarahkan ke sumber Islam (NU Online, Muhammadiyah, Kemenag, tafsir).
- AI penulis wajib memakai sudut pandang Islam (sebutan "Nabi … 'alaihissalam", "Allah", rujukan surah), dan baris yang masih menyebut versi Alkitab dibuang otomatis.

### 📖 Lantunan ayat suci Al-Qur'an
- **Video ayat baru:** klik **+ Buat Video Baru → 📖 Lantunan ayat Al-Qur'an**, pilih surah, ayat dari–sampai (maks 60 ayat), dan qari (Mishary Alafasy, Abdul Basit, Al-Husary, Al-Minshawi, As-Sudais, Maher Al-Muaiqly, Saad Al-Ghamdi).
- Tiap ayat = satu adegan: **murattal qari asli** (bukan suara AI, tidak memakai kredit ElevenLabs) + **teks Arab** (rasm Utsmani) + **terjemahan Kemenag** + label "QS. Surah : ayat". Latar alam yang tenang dipilih dari isi terjemahan (malam/bintang → langit, laut/kapal → laut, surga/sungai → sungai, Ka'bah → Ka'bah, dst.), tanpa tokoh.
- **Musik otomatis senyap** selama ayat dilantunkan.
- **Ayat di Penulis Naskah:** kalau sebuah baris naskah menyebut rujukan ayat (mis. "Al-A'raf: 80-84, Hud: 69-83", "QS 2:255", "surah Ali Imran ayat 190"), di bawah baris itu muncul tombol **＋ QS. … : …** — klik untuk menyisipkan ayatnya (satu baris per ayat: teks Arab + terjemahan Kemenag) tepat di bawahnya. Bisa juga lewat tombol **📖 Ayat Al-Qur'an** di bawah naskah (pilih surah & ayat). Baris ayat dilantunkan **qari asli** saat jadi video (tidak memakai kuota ElevenLabs), tokoh diam khusyuk, dan tidak diubah/dibuang saat durasi naskah disesuaikan. Hapus dengan ✕ seperti baris biasa. Tiap baris ayat punya tombol **▶ Dengar qari** untuk mendengar lantunannya langsung, dan pilihan **🎧 Qari** (Alafasy, Abdul Basit, Al-Husary, Al-Minshawi, As-Sudais, Al-Muaiqly, Al-Ghamdi) berlaku untuk semua ayat di naskah itu dan ikut ke videonya.
- **Menyisipkan ayat ke video cerita:** di Editor Adegan buka **📖 Ayat Al-Qur'an**, pilih surah & ayat → **Pasang ayat** → **Unduh Murattal**. Lepas ayat = kembali ke narasi biasa.
- Teks & rekaman diunduh dari api.alquran.cloud dan everyayah.com (perlu internet sekali), lalu disimpan di `cache/quran/` sehingga ayat yang sama tidak diunduh lagi.

### 🕌 Gerakan sholat, mengaji & bertasbih
- Aksi **sholat**: satu rakaat lengkap di atas sajadah, berulang (±28,6 detik): berdiri → takbiratul ihram (kedua tangan di samping telinga) → sedekap → takbir → rukuk (punggung datar, tangan di lutut, mata terpejam) → i'tidal → turun berlutut → sujud (dahi di sajadah, siku terangkat) → duduk di antara dua sujud → sujud kedua → tasyahud (telunjuk menunjuk) → salam ke kanan & ke kiri. Gamis/abaya/kain ikut terlipat mengikuti kaki.
- Aksi **mengaji**: bersila di depan rehal kayu, mushaf terbuka, telunjuk menyusuri baris dari kanan ke kiri, badan berayun pelan, bibir melafalkan, halaman dibalik tiap ±9 detik. Bila tokoh duduk di kursi, mushaf dipegang di depan dada.
- Aksi **bertasbih**: bersila, tangan kanan memutar butir tasbih satu per satu di depan dada, mata setengah terpejam, bibir berzikir.
- Otomatis dari narasi: kata *sholat/shalat/salat, sujud, rukuk, berjamaah, tahajud* → sholat; *mengaji, tadarus, tilawah, membaca Al-Qur'an* → mengaji; *bertasbih, berzikir, dzikir, istighfar, subhanallah* → bertasbih. Sholat berjamaah: imam di depan, makmum di belakang, semua menghadap arah yang sama. Bisa juga dipilih manual di Editor Adegan → Aksi.

### 🎙 Suara lebih alami & berlogat Indonesia
- Model suara bawaan kini **ElevenLabs v3** dengan bahasa dipaksa **Indonesia** (`language_code: id`) — tidak lagi terdengar Melayu. Emosi tiap adegan (dan tebakan dari kalimatnya bila kosong: mengejek, takut, sedih, azab yang mencekam, dll.) dikirim sebagai tag suasana sehingga nada mengikuti situasi.
- Bila akun menolak v3, otomatis memakai **Turbo v2.5** (tetap logat Indonesia), lalu Multilingual v2. Model bisa dipilih di tab **Suara → Model suara**.
- Proyek lama yang belum punya suara asli otomatis pindah ke v3; proyek yang sudah bersuara tetap memakai model lamanya (suara tidak hilang) — ganti sendiri lewat **Model suara** lalu Generate ulang bila ingin.

### 🧍 Gerak lebih hidup & figuran berekspresi
- Diam: berat badan berpindah pelan, lengan ikut napas, sesekali melirik/mengangguk. Bicara: isyarat tangan berirama (naik–tahan–turun), kadang dua tangan terbuka, angguk di awal kalimat, badan condong.
- Ekspresi figuran mengikuti narasi (azab/bencana → takut & terkejut, mengejek/"gila" → mencibir, marah, sedih, gembira), tidak seragam.
- Latar yang diperkecil tidak lagi buram di pinggir. Slider "Ukuran singgasana / kursi" dihapus — atur ukuran lewat Properti.

### 🚢 Bahtera Nabi Nuh (kayu)
- Tiga properti baru (Editor Adegan → Properti, juga di Pustaka): **bahtera-dibangun** (kerangka lunas & rusuk kayu, papan sebagian, perancah, tangga, tumpukan papan, palu), **bahtera-darat** (bahtera rampung di atas penyangga, pintu & titian tempat hewan naik), **bahtera-nuh** (berlayar di air bah, bergoyang, merpati membawa ranting zaitun). Hewan mengintip dari jendela: gajah, singa, domba, jerapah.
- Tidak ada alat yang bergerak sendiri: palu di tumpukan papan diam. Narasi *merakit/membangun/membuat kapal, memaku, memalu, menukang* → tokohnya sendiri memegang palu dan memalu (aksi **memalu**), berdiri di depan bahtera. Kapal/bahtera tidak lagi tergambar dua kali.
- **Arah hadap tokoh**: pilihan *Menghadap* di panel Karakter → samping kanan, samping kiri, **depan** (menatap penonton, wajah simetris, kedua telinga & lengan di sisi badan), atau **belakang** (membelakangi penonton: tampak rambut/sorban/kerudung dan punggung, tanpa wajah). Pilihan depan/belakang tidak diubah sutradara otomatis.
- **Atur adegan langsung di layar**: tombol ✋ *Atur adegan* di pojok pratinjau → klik apa saja (tokoh, figuran satu-satu, properti, rumah, pohon, kemah, api unggun, masjid, gentong, dll.), lalu **seret** untuk memindah, **tarik kotak kecil di sudut** / tombol ＋ － / roda mouse untuk memperbesar-memperkecil, atau **🗑** untuk menghapus dari adegan itu. *↺ Kembalikan* membatalkan semua perubahan benda latar & figuran di adegan tersebut. Tokoh yang diatur sendiri tidak dipindah sutradara otomatis (tombol *Kembalikan ke otomatis* di panel).
- Proporsi bahtera: bahtera Nabi Nuh (dirakit/di darat/berlayar) selalu raksasa; tokoh & figuran yang berdiri di sampingnya otomatis dikecilkan (maks. ukuran 0.30), dan tokoh yang memalu berdiri tepat di lambung sehingga palunya mengenai papan.
- Otomatis: di kisah yang ada tokoh Nabi Nuh (atau narasi menyebut bahtera/air bah), kata *kapal* tidak lagi jadi kapal modern — *merakit/membuat/membangun* → bahtera-dibangun; di darat → bahtera-darat; di laut/hujan/badai/*berlayar/terapung* → bahtera-nuh (tokoh tunggal ikut berdiri di atas bahtera). Di kisah nabi/Arab kuno lain, *kapal* → kapal layar kayu. Pilihan manual "kapal (modern)" tetap ada.

### 🕌 Latar masjid (jauh, dekat, dalam)
- **masjid-jauh** — masjid tampak dari kejauhan di atas bukit: kubah hijau, dua menara, kampung & pohon kelapa, jalan setapak menuju masjid. Malam hari jendela & menara menyala.
- **masjid-dekat** — di depan masjid: fasad putih, gerbang lengkung berkaligrafi, kubah besar & kubah kecil, dua menara, pelataran marmer dengan jalur hijau, tempat wudu (air mengalir), beduk, lentera & pohon kurma.
- **masjid-dalam** — ruang salat: mihrab bermuqarnas dengan lampu minyak, mimbar bertangga, tiang & lengkung, jendela kaca patri (berkas cahaya siang), pita kaligrafi, dua lampu gantung kristal, karpet merah bershaf. Hujan tidak tampak di dalam.
- Otomatis dari narasi: *dari kejauhan … masjid, menuju masjid, azan berkumandang* → jauh; *masjid, halaman/depan masjid, berwudu, beduk, surau, langgar* → dekat; *di dalam masjid, mihrab, mimbar, khutbah, iktikaf, shaf* → dalam. Salat berjamaah/di masjid yang latarnya desa/kota otomatis dipindah ke dalam masjid. Bisa dipilih manual di Editor Adegan → Latar.
