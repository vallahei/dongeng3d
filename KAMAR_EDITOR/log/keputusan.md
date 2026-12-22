# Catatan Keputusan — Kamar Editor

Keputusan yang diambil selama membangun aplikasi (tanpa bertanya ke user). Entri baru dari
`npm run buat` ditambahkan otomatis di bagian bawah.

## Fondasi
- 2026-12-13 — **Semua di dalam `KAMAR_EDITOR/`.** `app/src/env-setup.ts` diimpor pertama oleh setiap
  perintah: mengatur `TMPDIR/TMP/TEMP` ke `cache/tmp`, cache npm ke `cache/npm` (juga lewat `app/.npmrc`),
  cache Vite ke `cache/vite`, bundle Remotion ke `cache/remotion`, cache ElevenLabs ke `cache/elevenlabs`.
- 2026-12-13 — **Node 22 + TypeScript lewat `tsx`** (tanpa langkah build). Remotion 4.0.549 untuk
  animasi/render, Express + Vite untuk dashboard, React 19.
- 2026-12-13 — **Browser Remotion:** Remotion biasanya mengunduh Chrome Headless Shell sendiri. Di mesin
  pengembangan unduhan itu diblokir, jadi `REMOTION_BROWSER` (opsional, di `.env`) bisa menunjuk ke Chrome
  yang sudah ada. Di komputer biasa variabel ini dikosongkan dan Remotion mengunduh sendiri.
- 2026-12-13 — **Proxy jaringan:** `fetch` bawaan Node mengabaikan `HTTPS_PROXY`; dipasang
  `undici.EnvHttpProxyAgent` hanya jika variabel proxy ada.

## ElevenLabs
- 2026-12-13 — Endpoint: `POST /v1/text-to-speech/{voice}/with-timestamps` (model `eleven_multilingual_v2`),
  `POST /v1/sound-generation`, `GET /v1/voices`, `GET /v1/user/subscription` untuk kuota.
- 2026-12-13 — **Cache by hash** (teks + voice + model + setelan) → tidak ada kredit terbuang saat render ulang.
- 2026-12-13 — **Narator bawaan "George" (premade).** Voice dari Voice Library (mis. "Indah") ditolak 402
  untuk paket gratis; aplikasi mendeteksinya (`VOICE_TERKUNCI`) dan memberi pesan jelas.
- 2026-12-13 — Kuota diperiksa **sebelum** generate (semua-atau-tidak untuk adegan yang belum di-cache) agar
  video tidak setengah bersuara secara acak. Adegan yang sudah di-cache selalu dipakai.
- 2026-12-13 — **Mode pratinjau tanpa suara:** jika kuota kurang, video tetap dirender dengan timing kata
  perkiraan (kalibrasi dari hasil TTS nyata) dan gerak mulut sintetis; storyboard menandai `suara.perkiraan`.
  Saat kuota tersedia, `npm run buat` / tombol dashboard hanya membuat audio yang kurang.
- 2026-12-13 — API key yang dipakai saat pengembangan tidak punya izin `sound_generation` (401
  `missing_permissions`) → SFX dilewati dengan peringatan (`IZIN_KURANG`), video tetap jadi.
- 2026-12-13 — API key tidak pernah dicetak: `lib/log.ts` menyensor nilai key dari setiap teks log.

## Visual & animasi
- 2026-12-13 — `referensi/` kosong dan link TikTok tidak bisa diunduh otomatis → gaya bawaan
  (lihat `referensi/gaya.md`). Preset awal proyek contoh: **Cerita Kultivasi / Fantasi Timur**.
- 2026-12-13 — Karakter = SVG bersendi (kepala, badan, lengan & kaki 2 segmen) yang dipose per frame dari
  `aksi`; ekspresi lewat alis/mata/mulut; kedip acak deterministik; napas idle; lip-sync dari amplitudo RMS
  per frame (ffmpeg → PCM 8 kHz).
- 2026-12-13 — Latar 4 jenis (desa, gua, hutan bambu, puncak) × 4 waktu, berlapis untuk parallax.
- 2026-12-13 — Grain dimatikan di preset kultivasi dan CRF 23 dipakai: grain membuat file 43 MB untuk 54 detik.

## Naskah & musik
- 2026-12-13 — Penulis naskah: Claude API (`claude-opus-5-5`) **jika** `ANTHROPIC_API_KEY` diisi; jika tidak,
  penulis template lokal (10 adegan, hook 3 detik). Naskah `contoh-pertama` ditulis langsung oleh Claude
  Code saat pengembangan.
- 2026-12-13 — Musik latar disintesis prosedural (pad akor, arpeggio petik, taiko, delay) → gratis dan
  bebas hak cipta. File milik user di `proyek/<nama>/musik/` selalu didahulukan.
- 2026-12-13 — Ducking musik dihitung per frame dari amplitudo narasi (bukan sidechain FFmpeg) agar
  pratinjau di dashboard sama dengan hasil render.

## Entri otomatis
- 2026-12-13 — Perintah root memakai `cd app && npm ...`, bukan `npm --prefix app`: npm menafsirkan `cache=../cache/npm` di `app/.npmrc` relatif terhadap folder kerja, sehingga `--prefix` sempat membuat folder `cache/` di luar KAMAR_EDITOR.
- 2026-12-13 — **Unduh otomatis semua kebutuhan.** `MULAI.bat` / `MULAI.command` / `mulai.sh` mengunduh Node.js 22
  portabel ke `alat/node` (checksum SHA-256 dari nodejs.org) bila Node 20+ tidak ada, lalu `npm install` +
  `npm run siapkan`. FFmpeg tidak perlu diinstal: dipakai FFmpeg bawaan paket `@remotion/compositor-*`
  (amplitudo dibaca via WAV karena FFmpeg ringkas itu tidak punya muxer s16le). Browser render diunduh
  lewat `ensureBrowser()`; bila gagal, Chrome/Edge yang terpasang dipakai (mode chrome-for-testing).
- 2026-12-13 — Proyek ketukan-di-pukul-tiga: naskah ditulis oleh lokal.
- 2026-12-13 — Proyek ketukan-di-pukul-tiga: naskah ditulis oleh lokal.
- 2026-12-13 — Render memakai port bebas yang dicek di IPv4 & IPv6 (`port` untuk Remotion). Di Windows, Remotion
  sempat memilih port 3000 milik dashboard sehingga render membuka halaman studio ("not a valid Remotion project").
- 2026-12-13 — Penulis lokal: awalan "Judul:" dibuang, ide berupa topik tidak lagi menghasilkan kalimat rusak,
  dan ada kerangka horor ringan sendiri (ide seperti "ketukan di pukul tiga" otomatis horor).
- 2026-12-13 — Proyek uji-dua-menit: naskah ditulis oleh lokal.
- 2026-12-13 — Proyek uji-dua-menit: naskah ditulis oleh lokal.
- 2026-12-13 — Proyek uji-dua-menit: naskah ditulis oleh lokal.
- 2026-12-13 — **Durasi target** (1/2/3 menit). Claude diberi jumlah adegan, rentang total karakter narasi
  (±13,5 karakter per detik video, diukur dari render 2 menit), struktur alur 6 babak untuk video panjang, dan
  diminta memperpanjang sekali bila naskah < 85% target. Penulis lokal menyisipkan adegan dari "bank" alur
  (horor: malam kedua, gua, peringatan; umum: latihan, ujian, klimaks kedua) sampai ±2 menit.
- 2026-12-13 — Render lebih cepat: semua inti CPU (`concurrency`), x264 `veryfast`. Video 54 detik: ±150 → 100 detik
  di mesin uji 4 inti. Ditambah **Render Cepat** 540×960 (`scale: 0.5`): 42 detik, untuk cek alur.
- 2026-12-14 — **Penulis Naskah** (halaman `#naskah` di dashboard, `PENULIS-NASKAH.bat`, `npm run naskah`):
  naskah = daftar baris (narator/tokoh + teks + arahan visual opsional), disimpan di `naskah/<id>.json` + `.md`.
  Durasi target 30–300 detik (kelipatan 15); estimasi = karakter ÷ 13,5. Claude menulis naskah teks saja (lebih
  murah & mudah diedit), lalu saat "Kirim ke Studio Video" Claude (atau sutradara otomatis berbasis kata kunci)
  menambahkan arahan visual tanpa mengubah teks. Naskah dari penulis lokal membawa arahan visual aslinya.
  Persingkat tanpa Claude membuang baris tengah; perpanjang tanpa Claude hanya untuk naskah lokal (menyisipkan
  adegan dari kerangka yang sama) agar tidak mencampur cerita lain ke naskah buatan sendiri.
- 2026-12-14 — **Cari Inspirasi Otomatis**: riset memakai alat *web search + web fetch* bawaan Claude API (berjalan
  di server Anthropic, tanpa key tambahan; `pause_turn` dilanjutkan maks 5×), lalu naskah ditulis ulang dengan
  durasi target. Bukan mengikis Google langsung (melanggar ketentuan Google dan mudah diblokir); Google Custom
  Search API juga tidak dipakai karena butuh key & pengaturan terpisah. Tanpa key Claude:
  Wikipedia bahasa Indonesia (API publik gratis), kalimat dipilih berdasarkan bobot peristiwa + awal/akhir cerita
  sampai pas durasi; atribusi CC BY-SA dicantumkan.

- **Tokoh & latar otomatis per cerita.** Sebelumnya sutradara lokal memetakan semua tokoh ke 3 karakter pustaka (raka/kakek-roh/bandit), dan latarnya hanya 4. Sekarang tokoh dicari dari naskah (dialog + nama bergelar yang disebut narator) dan dirancang dari perannya (shared/desainOtomatis.ts).
  - Desainnya deterministik per nama, jadi tokoh tetap konsisten antar video.
  - Karakter SVG kini punya tutup kepala (mahkota, blangkon, caping, peci, sorban, helm, kerudung), pakaian (jubah, kain, zirah), kalung, selendang, serta rambut sanggul dan pendek.
  - Ada 4 latar baru: istana, pantai, padang, candi.
  - Pembaruan memakai PERBARUI.bat (robocopy tanpa menyentuh .env, proyek, dan naskah), agar proyek pengguna tidak hilang.
- 2026-12-15 — **Senjata adat per suku & pustaka musik.**
  - Ada 37 senjata adat dalam 19 budaya (`shared/senjata.ts`), digambar sebagai SVG di `efek/Senjata.tsx`.
  - Budaya ditebak dari kata kunci naskah. Senjata dipilih dari budaya ditambah peran tokoh.
  - Musik memakai sintesis aditif buatan sendiri (`lib/musik.ts`), bukan unduhan, sehingga gratis, orisinal, dan tidak butuh kredit ElevenLabs. Ada 33 gaya dengan tangga nada pelog/slendro/pentatonik.
  - Pilihan otomatis: horor, perang, dan tegang didahulukan; lalu alunan suku; lalu suasana.
- 2026-12-15 — **10 latar baru:** hutan tropis, pegunungan, kota, sawah, sungai, pasar, rumah, kuburan, gurun, salju.
  - Kata "hutan" kini mengarah ke hutan tropis. Hutan bambu hanya dipakai bila bambu disebut.
  - Kata "makam" dipindah dari candi ke kuburan.
- 2026-12-15 — **Waktu "sore" & cuaca per adegan** (cerah, terik, berawan, mendung, gerimis, hujan, badai, kabut).
  - Cuaca mengubah palet langit (`paletCuaca`), sehingga semua latar otomatis ikut kelabu atau terang tanpa digambar ulang.
  - Hujan, kilat, kabut, dan silau digambar di lapisan depan (`efek/Cuaca.tsx`).
  - Cuaca bertahan antaradegan sampai naskah menyebut berubah atau tempat berganti.
- 2026-12-15 — **Tombol "🎨 Latar otomatis" & PANDUAN.html.**
  - Proyek lama (dibuat sebelum ada fitur latar/cuaca) kini bisa diperbaiki dengan satu klik.
  - Kata tempat, waktu, dan cuaca di narasi kini menang atas latar bawaan kerangka penulis lokal. Sebelumnya cerita Gajah Mada tetap di "desa".
  - PANDUAN.html dibuat otomatis dari data aplikasi (`npm run panduan`), jadi kamus kata kuncinya selalu cocok dengan versi terpasang.
- 2026-12-15 — **Panggung otomatis (figuran, singgasana, duduk, jubah kebesaran).**
  - `shared/figuran.ts` memilih pemeran latar dari narasi, latar, dan arketipe tokoh: pengawal, dayang, pasukan, menteri, warga, pedagang, petani, santri, penonton. Ia juga menentukan siapa yang duduk di singgasana, kursi, atau bersila.
  - Pilihan dihitung **saat render**, bukan disimpan di storyboard. `figuran` kosong berarti otomatis, `[]` berarti tanpa figuran, dan `sutradaraOtomatis: false` mematikan semuanya. Dengan begitu proyek lama langsung ikut dan mengubah narasi langsung mengubah isi panggung.
  - Desain figuran deterministik (`rancangKarakter` per peran, nomor, dan adat) dan tidak disimpan ke pustaka, supaya pustaka tidak penuh figuran.
  - Figuran digambar lebih kecil di belakang tokoh utama dengan warna sedikit diredam (kedalaman). Menteri yang bersila ditaruh di latar depan.
  - Aksi baru: `duduk` dan `berjaga` (tombak tegak). Properti baru: `singgasana`, `payung-kebesaran`, `lapak`.
  - Narasi kerumunan tanpa nama tokoh menampilkan figuran saja. Deteksi tokoh bergelar yang disebut sekali ("Sunan Kalijaga") dilonggarkan, sedangkan nama senjata ("Pedang tua itu…") tidak dianggap tokoh.
  - Gaya visual tetap kartun SVG buatan kode (gratis, tanpa layanan gambar). "Realistis" diartikan sebagai isi adegan yang masuk akal: busana sesuai pangkat, pengiring, dan perabot. Ini bukan fotorealisme.
- 2026-12-16 — **Gemini, emosi, casting suara, busana dari naskah, pindah & hapus video.**
  - `lib/gemini.ts` memanggil REST Google AI Studio (kunci gratis `GEMINI_API_KEY`, model "flash" terbaru dipilih otomatis lewat `/v1beta/models`, bisa dipaksa `GEMINI_MODEL`). `lib/ai.ts` menjadi satu pintu `tanyaAI()`: Gemini bila ada kuncinya, lalu Claude, lalu penulis lokal (`KAMAR_PENULIS` untuk memilih). Riset "Cari inspirasi" memakai Google Search grounding Gemini.
  - Jalur tanpa kunci: tombol "Salin prompt untuk Gemini" (gemini.google.com) dengan format yang dibaca `uraiTeksNaskah`: `## Tokoh` (Pakaian/Aksesoris/Suara), `NAMA (emosi):`, `[tempat · waktu]`, `(emosi)`. Arahan panggung di tengah dialog dibuang dari teks TTS.
  - Emosi (`shared/emosi.ts`) → ekspresi wajah + stability/style/speed per adegan. Adegan tanpa emosi memakai setelan yang persis sama, jadi hash suara proyek lama tidak berubah (tidak ada kredit terbuang).
  - Busana (`shared/busana.ts`) hanya mengubah yang disebut. Tokoh pustaka yang diberi busana khusus disalin ke `aset/karakter` proyek; pustaka tidak ditimpa. "biru tua" tidak lagi dianggap usia tua.
  - Casting suara (`lib/castingSuara.ts`) memberi tiap tokoh berdialog voice sendiri dari label voice akun (cadangan: daftar voice bawaan), tidak sama dengan narator, dan hanya untuk tokoh yang dialognya belum bersuara. Status suara kini membaca desain proyek dulu (sama dengan saat membuat suara).
  - Hapus video = hapus MP4, lalu seluruh data proyek dipindah ke `arsip/` (tokoh disalin ke pustaka, naskah dipastikan ada di `naskah/`). Tidak ada hapus permanen dari dashboard, sesuai permintaan agar data tidak hilang.
  - Adegan bisa dipindah ke posisi mana pun (seret di timeline / "Pindah ke…"); suara terikat id adegan sehingga ikut pindah.
- 2026-12-16 — **Profesi, alat kerja & kendaraan.**
  - `shared/profesi.ts`: 43 profesi modern & dongeng, masing-masing menerapkan seragam lewat jenis pakaian baru (kemeja, batik, jas, seragam, loreng, kaos, jaket, rompi, jas-lab, celemek), tutup kepala baru (helm proyek, baret, topi dinas, topi koki, helm astronot, …) dan aksesori (dasi, lencana, kacamata, gantungan leher, garis pemantul). Profesi hanya dibaca dari peran atau setelah penanda ("seorang", "sebagai", "pak/bu") agar kata umum tidak salah tebak. Atribut kerajaan dilepas supaya tidak bercampur.
  - `shared/alat.ts` + `efek/Alat.tsx`: 43 alat dipegang di slot senjata (Senjata.tsx jatuh ke Alat). Alat diberikan ke tokoh yang namanya paling dekat sebelum kata alat/kata kerjanya; kata "bekerja" memberi alat bawaan profesi per klausa, bukan ke semua tokoh.
  - `shared/kendaraan.ts` + `efek/Kendaraan.tsx`: 39 kendaraan/tunggangan dengan lapis belakang & depan, sehingga penumpang tampak duduk di dalam. Kata "naik/menunggangi/…" + kendaraan menaikkan tokoh; kendaraan yang hanya disebut menjadi properti parkir/melintas. Dihitung saat render (sutradara otomatis) sehingga proyek lama ikut.
  - Kemeja/kaos yang disebut bersama jas atau jas putih dijadikan baju dalam, bukan mengganti jas. Gender kini dibaca dari peran asli tokoh, bukan konteks cerita (sebelumnya "Pak …" di cerita membuat Dokter Sari jadi lelaki).
  - Figuran di kota/latar modern memakai pakaian modern; pengawal → polisi/satpam, pasukan → TNI.
- 2026-12-16 — **Cukup ketik judul → video lengkap dengan hook.**
  - `buatVideo` tanpa naskah kini lewat jalur Penulis Naskah (`tulisNaskah` → `naskahKeStoryboard`), bukan `tulisCerita` lama. Hasilnya: naskah tersimpan di `naskah/`, tokoh berpakaian sesuai peran (deskripsi pakaian per tokoh), casting suara, emosi per baris, dan arahan visual yang sama dengan naskah dari Penulis Naskah.
  - Prompt AI: judul pendek dikembangkan jadi cerita utuh; dunia visual kini mencakup zaman modern, profesi, kendaraan & alat; JSON menambah `hook` (teks layar ≤7 kata) dan `musik` (id gaya musik). Aturan hook: pertanyaan/pernyataan mengejutkan/cuplikan klimaks/larangan, dilarang membuka dengan "Pada zaman dahulu".
  - Hook visual (`shared/hook.ts`, `HookLayar`): teks besar menghantam masuk di detik 0,32 selaras dentuman `musik/hook.mp3` (sintesis sendiri: desir + dentuman + nada suasana horor/aksi/misteri/ceria/sedih — gratis, bukan SFX ElevenLabs agar kredit hemat). Narasi adegan pertama mundur ke 0,6 detik agar tidak bertabrakan dengan dentuman. Proyek lama tanpa `hook` tetap memakai tampilan judul lama.
  - Baris tanpa emosi ditebak dari kata & tanda baca (`tebakEmosiBaris`); narator hanya diberi emosi pencerita. Baris hook selalu bernada memikat.
  - Penulis lokal: profesi yang disebut di judul ("Polisi Jujur dan Ojol Misterius") menggantikan tokoh kerangka, supaya pakaian tetap sesuai walau tanpa kunci AI. Cerita lokal tetap berupa kerangka; kualitas cerita yang benar-benar mengikuti judul butuh `GEMINI_API_KEY` (gratis).

- 2026-12-17 — **Kisah para nabi & Arab kuno.**
  - Latar baru: `kota-arab` (rumah bata lumpur beratap datar, kurma, sumur, gentong, bukit cadas), `kabah` (Ka'bah berselubung hitam berpita emas di lembah Makkah), `istana-arab` (balairung raja penyembah berhala: pilar batu, lengkung, tirai, anglo api, ceruk berhala, permadani). Di cerita beradat `arab`, latar Nusantara dipetakan (`latarZaman`): desa/kota/pasar → kota-arab, istana/candi → istana-arab, sawah/hutan/pegunungan → gurun. Mekah/Madinah dipindah dari pola `gurun` ke `kota-arab`.
  - Properti berhala (`efek/Berhala.tsx`): batu, emas (bermahkota, bersesajen), kayu (totem), tembaga, tugu bulan sabit, dan deretan berhala; dipasang otomatis bila narasi menyebut berhala/Hubal/Lata/Uzza/Manat. Pohon kurma juga bisa jadi properti.
  - Busana: pakaian `gamis`, `bisht` (jubah luar berlis emas di atas gamis), `abaya`; tutup kepala `imamah` (berekor), `keffiyeh` + igal, `cadar`, `sorban-raja` (bros permata & bulu). Raja/pembesar penyembah berhala otomatis ber-bisht, sorban raja, kalung emas, jenggot lebat & pedang raja di pinggang. Figuran (warga, dayang, pejabat, santri, petani) ikut berbusana Arab; latar Arab memaksa figuran non-modern walau ada tokoh berprofesi. Singgasana di latar Arab tanpa payung & kipas Nusantara.
  - Adat baru `arab` dengan senjata pedang Arab (bentuk `saif`, melengkung), pedang raja Arab, khanjar, tombak Arab, perisai kulit.
  - Penampilan: 6 gaya rambut baru (gondrong, keriting, kuncir, ikal, kepang-dua, cepak), jenggot pendek/lebat/runcing, kolom baru `kumis` (tipis/tebal/melintang), dan `pinggang` (senjata bersarung di pinggang; gagangnya hilang saat senjata yang sama sedang dihunus). Semua bisa ditulis di deskripsi naskah dan diatur di Pustaka.
  - **Nabi, rasul & malaikat tidak digambar wujudnya** (`cahaya: true` → komponen `Nur`: pendar cahaya berdenyut saat berbicara, suara tetap ada). Dikenali dari nama (Nabi …, Rasul …, Rasulullah, Malaikat …, Jibril, Mikail, Israfil, Izrail), peran ("nabi", "malaikat"), deskripsi "tampil sebagai cahaya", atau "Muhammad" di cerita beradat Arab; dikecualikan sahabat/pengikut/keluarga/nabi palsu. Keputusan ini mengikuti adab umum penggambaran nabi & malaikat; tokoh lain (sahabat, raja, warga) digambar biasa. Prompt AI (Claude & Gemini) diberi aturan yang sama.
  - Musik suku baru: `gurun-arab` (oud/gambus + ney + rebana, tangga nada hijaz) dan `renungan-arab` (tanpa gendang, untuk suasana sedih/hangat/misteri).
  - Perbaikan sampingan: kata "dewasa" dan "jingga" tidak lagi dikira roh (`dewa`, `jin` kini butuh batas kata).

## 2026-12-18 — Ukuran tokoh, properti & isi panggung; Pustaka Arab kuno
- Permintaan: tokoh, properti dan isi panggung harus bisa diperbesar/diperkecil agar video tampak realistis; Pustaka belum menampilkan isi kisah nabi & Arab kuno.
- Properti: penggeser **Ukuran** (0.1–4×), **Posisi Y**, centang **Cerminkan** dan **Di depan tokoh** (digambar setelah tokoh), tombol "Ukuran asli". Kolom baru `balik`, `depan` di `PropertiDiAdegan`.
- Tokoh: rentang ukuran diperlebar (0.2–2.5×) dan ditambah penggeser **Posisi Y** (lebih jauh/lebih dekat).
- Panggung per adegan: `skalaFiguran`, `skalaSinggasana` (singgasana & kursi), `skalaLatar`. Latar diperbesar/diperkecil berporos di garis tanah (y 0.84) agar lantai tetap di bawah kaki tokoh; saat diperkecil, tepi kosong diisi salinan latar yang buram dengan tepi masker lembut (tanpa garis sambungan).
- `normalisasi` menyimpan kolom baru (sebelumnya kolom tak dikenal dibuang), dengan batas aman.
- Pustaka: bagian baru "🕌 Kisah para nabi & Arab kuno" berisi 12 tokoh siap pakai (`pustaka/karakter/arab-*`, termasuk Nabi & Malaikat sebagai cahaya), latar Arab, properti berhala & kurma. Galeri **Properti panggung** baru (endpoint `/api/pustaka/properti/:jenis.svg`). `pustaka/galeri.html` & SVG latar diekspor ulang (latar Arab ikut).

## 2026-12-18 — Latar perkemahan & kemah gurun
- Permintaan: latar perkemahan lengkap dengan orang yang duduk di depan kemah.
- Latar baru `perkemahan` (tenda kanvas besar kiri-kanan, tenda kecil di belakang, hutan pinus, tali jemuran, lentera, kayu bakar, api unggun berlingkar batu; malam: tenda & api berpendar) dan `kemah-gurun` (kemah bulu hitam Badui berpermadani, unta ditambat, kurma, pelana & gentong, api unggun dengan poci).
- Ukuran tenda disetarakan dengan tokoh (tenda depan lebih tinggi dari orang dewasa) agar tampak realistis.
- Figuran baru `perkemah`: duduk bersila di depan kemah & mengelilingi api unggun, menghadap ke tengah; otomatis muncul di kedua latar (3 siang / 4 malam) atau bila narasi menyebut berkemah/di depan tenda/mengelilingi api unggun. Cerita Arab → berpakaian Arab; cerita modern → kaos/jaket.
- Deteksi kata: kemah/tenda/berkemah/pramuka/jambore → `perkemahan`; kemah/tenda + gurun/Badui/kafilah/unta → `kemah-gurun`. Di kisah Arab, perkemahan otomatis menjadi kemah gurun.
- Properti baru: `kemah`, `kemah-badui`, `batang-duduk`. Komponen api dipindah ke `efek/Api.tsx` agar bisa dipakai latar tanpa impor melingkar.

## 2026-12-18 — Panglima & tokoh sejarah Islam
- Modul baru `shared/tokohIslam.ts`: 225 tokoh sejarah Islam yang dikenal luas dalam 15 kelompok (Khulafaur Rasyidin, Ahlul Bait & Ummahatul Mukminin, panglima zaman sahabat, sahabat, shahabiyah, tabi'in & Umayyah, Abbasiyah, imam mazhab & ulama, ilmuwan, Andalusia & Maghrib, Ayyubiyah/Zanki/Seljuk/Mamluk, Utsmani, pemimpin Muslim dunia, Wali Songo, tokoh Islam Nusantara).
- Busana per zaman (`desainTokohIslam`): gaya dasar (khalifah, sahabat, panglima berbaju besi, ulama berbisht, sufi, ilmuwan, khalifah dinasti, sultan perang ber-helm sorban, sultan Utsmani, Wali Songo, raja/pejuang/ulama Nusantara) + variasi warna tetap berbibit id + ciri khas tiap tokoh (mis. imamah kuning Zubair, mata biru Baibars, janggut merah Barbarossa, kacamata Umar Mukhtar).
- Tutup kepala baru `helm-sorban` (helm runcing berlilit sorban + rantai) dan `sorban-utsmani` (sorban besar berkopiah merah); senjata baru `dzulfiqar` (pedang Ali, ujung bercabang) dan `pedang-utsmani` (kilij).
- Pengenalan nama tahan ejaan: kh/th/dh/dz/sy/sh/ts/q/z, huruf rangkap, tanda petik, bin/ibn/ibnu, sandang al-/as-/an- (boleh menyatu: "Alfatih"), huruf hidup longgar untuk nama >1 kata ("Tholib" = "Thalib"), angka Romawi (Murad I/II). Nama terpanjang yang cocok menang ("Aisyah binti Abu Bakar" bukan "Abu Bakar"). Peran yang hanya menyebut hubungan ("putri Umar bin Khattab") tidak membuat tokoh menjadi Umar. Nama satu kata hanya berlaku pada cerita zaman Arab. Alias yang juga nama orang biasa (Fatih, Haidar, Saifullah, Rumi, Suleiman, Zubaidah) sengaja tidak dipakai sendirian.
- Keputusan adab: istri, putri & cucu Nabi tampil sebagai cahaya secara bawaan (bisa diubah di Pustaka); ibunda Nabi tidak dicantumkan. Nabi, rasul & malaikat tetap tidak ada di daftar (selalu cahaya).
- Pustaka: 225 berkas `pustaka/karakter/islam-*.json/svg` (awalan `islam-` agar tidak menimpa tokoh buatan pengguna). Panel Pustaka: bagian 📜 dengan pilihan kelompok & kotak cari. Prompt AI hanya mencantumkan tokoh islam-* yang disebut di cerita agar prompt tidak membengkak. Sutradara otomatis memakai desain pustaka tokoh yang sama walau ejaan namanya berbeda.

## 2026-12-18 — Nabi dengan wajah ditutup sinar
- Atas permintaan pengguna: pilihan kedua selain cahaya penuh. Field baru `wajahCahaya` (teks Arab, bawaan "نبي"): tubuh digambar, wajah ditutup cakram cahaya bertulisan Arab + api cahaya di belakang kepala (gaya miniatur Islam); jenggot & kumis tidak digambar.
- Tulisan dibalik ulang saat tokoh menghadap kiri agar tetap terbaca (prop `balik` di Karakter). Huruf memakai fon Arab sistem (Amiri/Traditional Arabic/Tahoma/Arial…), dibentuk oleh browser sehingga huruf bersambung benar.
- Otomatis bila deskripsi nabi menyebut "wajah ditutup/tertutup sinar", "bercadar cahaya", "bertuliskan nabi"; malaikat tetap cahaya penuh. Bawaan nabi tetap cahaya penuh. Pustaka: `arab-nabi-wajah-bersinar`.

## 2026-12-18 — Mengganti tokoh dengan pilihan pengguna
- Pilihan "Tokoh" per adegan kini berisi seluruh pustaka (dikelompokkan: tokoh video ini, pustaka umum, Arab kuno, sejarah Islam per kelompok) + gambar kecil; tokoh pustaka yang dipilih otomatis didaftarkan ke storyboard.
- Kotak "🔁 Ganti tokoh di seluruh video": mengganti id tokoh di semua adegan (tampil & pembicara), daftar karakter, dan—bila dicentang—namanya di narasi/dialog & hook (pencocokan utuh per kata, huruf Unicode). Status suara otomatis "usang" bila voice berubah, sehingga tidak ada suara lama yang salah tokoh.
- 2026-12-18: PERBARUI gagal 'Access denied' pada cache\tmp\kamar-editor-terbaru.zip (file sisa terkunci). Unduhan kini ke folder TEMP Windows bernama unik + 3x coba ulang (WebClient cadangan); pesan gagal di PERBARUI.bat lebih jelas.

## 2026-12-18 — Naskah persis sesuai judul
- Keluhan pengguna: judul yang diketik di Penulis Naskah sering berbeda jauh dari naskah yang muncul. Penyebab utama: bila AI tidak tersedia/gagal, penulis lokal memakai kerangka umum ("seorang pemuda… pedang") yang mengabaikan judul, tanpa pemberitahuan jelas; selain itu AI kadang mengganti judul & menyimpang.
- Perbaikan: aturan kesetiaan judul di prompt; judul pengguna dipakai apa adanya (juga untuk id file); pemeriksaan otomatis kata-kata judul di isi naskah (`kesetiaanJudul`) + tulis ulang maks. 2×; mesin AI cadangan (Gemini ↔ Claude); rujukan Wikipedia untuk kisah yang dikenal (artikel film/album/lagu diabaikan) dan dipakai sebagai naskah narator bila AI gagal.
- Penulis lokal kini memakai unsur judul: tokoh utama (bagian sebelum "dan/melawan/vs"), lawan sebagai musuh, nama diri tetap berhuruf besar. Hasil lokal selalu diberi peringatan (`peringatan`) yang tampil di dashboard dengan tombol tulis ulang.
- Pengujian memakai server tiruan (`KAMAR_WIKI_API`, `KAMAR_GEMINI_API`) karena jaringan sandbox memblokir Wikipedia/Google.

## 2026-12-18 — AI gratis cadangan
- Permintaan: penulis naskah cadangan gratis, tanpa ribet. Dipilih mesin `gratis` (lib/gratis.ts) tanpa kunci: Ollama lokal (otomatis terdeteksi di 127.0.0.1:11434, model terbesar/OLLAMA_MODEL) lalu Pollinations.ai (endpoint gaya OpenAI, tanpa kunci). Groq/OpenRouter ditolak karena butuh daftar & kunci.
- Urutan mesin: Gemini → Claude → AI gratis → penulis lokal. Instruksi tambahan "balas hanya hasil" agar model gratis tidak berbasa-basi. Gagal jaringan cepat jatuh ke penulis lokal (±5 detik).

## 2026-12-19 — Cari inspirasi: tema tidak meleset & tidak buntu
- Laporan pengguna: tema "mukjijat perang badar jaman nabi rasulullah" → Gemini kuota habis (429) lalu Wikipedia "tidak ada artikel yang cocok"; tema "cerita nabi Musa AS" menghasilkan Nabi Ilyas.
- Perbaikan: ejaan dibetulkan sebelum mencari (jaman→zaman, mukjijat→mukjizat, AS/SAW dibuang); kueri bertahap (tema, kata penting, perang→pertempuran, buang satu kata, kata tunggal); artikel wajib memuat kata penting tema di judulnya (kata umum seperti nabi/perang berbobot kecil) dan dipilih skor tertinggi.
- Bila Wikipedia tetap tidak menemukan apa pun, tema langsung ditulis sebagai judul lewat rantai AI (Gemini → Claude → AI gratis → lokal), bukan berhenti dengan galat. Penulisan dari bahan riset juga mencoba semua mesin bergantian.

## 2026-12-19 — Ejaan pengguna dipahami
- Permintaan: semua ejaan yang diketik harus dipahami. Modul `shared/ejaan.ts`: kamus singkatan chat, ejaan tidak baku, istilah Islam, nama nabi/sahabat/tempat/legenda; gelar AS/SAW/RA dibuang setelah nama; kata ulang "x2"; tebakan salah ketik 1 huruf (kata ≥6 huruf, hanya bila calonnya tunggal) agar nama diri yang tak dikenal tidak dirusak.
- Dipakai di Penulis Naskah (judul dibetulkan & dicatat di log), Cari inspirasi (tema) dan `npm run buat` (ide). Prompt AI diberi ATURAN_EJAAN. Pemeriksaan kesetiaan judul toleran salah ketik 1 huruf. Pencarian Wikipedia kosong diulang dengan saran ejaan Wikipedia (srinfo=suggestion); "Pertempuran X" dihitung cocok dengan "perang X".
- `npm run buat` kini juga mencoba semua mesin AI (Gemini → Claude → AI gratis) sebelum penulis lokal.

## 2026-12-19 — Kisah Nabi Ibrahim realistis & arsip lengkap
- Tokoh "Nabi (cahaya)" (`arab-nabi`) dihapus dari pustaka beserta filenya (juga di PC saat studio dibuka); id lama dipetakan ke `arab-nabi-wajah-bersinar` di storyboard & naskah. Desain nabi yang masih `cahaya` dimigrasi ke wajah bersinar نبي; malaikat tetap cahaya terang.
- Aksi baru: terikat, berdoa, melempar, dilontarkan. Properti baru: kobaran-api(+depan, asap tebal), berhala-kapak, berhala-hancur, puing-berhala, pelontar. Figuran baru: penyulut (prajurit melempar kayu).
- `shared/kisah.ts` dijalankan saat render/pratinjau: menata adegan dari kata kunci narasi, jadi video lama ikut berubah tanpa disusun ulang.
- Wajah nabi tertutup sinar, jadi ekspresi tersenyum di dalam api diatur 'senang' tetapi tidak terlihat (wajah tidak digambar).
- Hapus video: salinan desain semua tokoh yang dipakai disimpan ke `aset/karakter` di arsip sebelum dipindah.

## 2026-12-19 — Posisi figuran bisa diatur
- `FiguranDiAdegan` + geserX, geserY, renggang, hadap; diterapkan per kelompok di akhir `tataFiguran` (maju = skala membesar). Adegan.figuranManual = true saat diatur di editor → sutradara kisah tidak menimpanya. Daftar "otomatis" di editor kini ikut hasil sutradara kisah (mis. prajurit penyulut).

## 2026-12-19 — Gerak realistis
- `lib/halus.ts`: mode gerak per video (sb.gerak): standar 30 fps, halus 60 fps (render asli 60 fps — animasi prosedural jadi tepat), sinematik 60 fps + tmix (motion blur 1/30 s, bawaan), ai = RIFE (rife-ncnn-vulkan 20221029, MIT, unduh otomatis ke alat/rife) 30→60 fps + blur, cadangan FFmpeg minterpolate.
- Tidak memakai AI video berbayar (aturan alat gratis). AI generatif video lokal (Wan/AnimateDiff) butuh GPU NVIDIA besar, tidak dipasang.
- RIFE tidak diuji di sandbox (tanpa GPU/unduhan); sinematik & standar diuji render 2 detik (60/1, 120 frame).

## 2026-12-19 — Burung hudhud & latar di atas awan
- DesainKarakter.wujud = 'burung' + jenisBurung (hudhud, merpati, gagak, elang, nuri) → `remotion/karakter/Burung.tsx`. Aksi baru 'terbang'. Benda di paruh lewat slot "memegang" (BarangKecil: surat, ranting, bunga, kurma, cincin; alat lain diperkecil). Burung tidak didudukkan/dinaikkan kendaraan.
- Latar 'langit' (DiAtasAwan). POLA_LATAR: terbang ke/menuju/di atas awan → langit ("di atas awan" dipindah dari puncak).
- `burungOtomatis` (shared/kisah.ts): narasi menyebut burung + terbang jauh → latar langit, hanya burung, membawa benda yang disebut. Hudhud disebut di narasi → `arab-burung-hudhud` dimuat dari pustaka.
- Tokoh lama bernama burung/hudhud dimigrasi ke wujud burung di perbaruiDesainNabi.

## 2026-12-19 — Negeri Saba & singgasana Ratu Balqis
- Latar 'negeri-saba' (NegeriSaba) & 'istana-saba' (IstanaSaba) di Latar.tsx; Berlian, Kilau, CakramMatahari diekspor dari efek/Singgasana.tsx.
- Singgasana({saba}) → SinggasanaSaba (zamrud + emas + berlian + matahari). Dipakai bila latar istana-saba, tokoh bernama Balqis/Bilqis/Ratu Saba, atau properti singgasana dengan narasi "singgasana Balqis".
- POLA_LATAR: istana-saba & negeri-saba sebelum istana-arab. `sabaOtomatis` (shared/kisah.ts) mengganti latar umum (istana/istana-arab/kota-arab/…) saat render; kalimat "istana/hadapan Sulaiman" tidak diganti.
- figuran.ts: istana-saba diperlakukan sebagai istana (pengawal, singgasana); negeri/istana Saba = latar Arab.

## 2026-12-19 — Singgasana Balqis sebagai properti & istana kaca Sulaiman
- PROPERTI += 'singgasana-balqis' (label editor: "singgasana Ratu Balqis (zamrud & berlian)").
- LATAR += 'istana-kaca' (IstanaKaca: lantai kaca di atas sungai berikan). POLA_LATAR istana-kaca paling depan; istana-saba dipersempit (hanya "istana/takhta Balqis", "Ratu Balqis duduk/bermusyawarah…", pembesar Saba) karena adegan Balqis di istana Sulaiman sempat salah jadi istana Saba.
- sabaOtomatis: aturan "ada tokoh Balqis → istana Saba" dihapus; tambah singgasana-balqis saat dipindahkan/dikenali; Balqis berdiri bila bersama Sulaiman/di istana kaca.

## 2026-12-20 — Nabi Yunus: laut lepas, tercebur, paus
- LATAR += 'laut' (LautLepas), AKSI += 'tercebur' (lompat 1 dtk dari belakang-atas → clip setengah badan di garis -172 + Cipratan), PROPERTI += 'paus' (efek/Paus.tsx; jadwal PAUS: muncul 0.8, buka 1.6, telan 3.0, tutup 3.35; tokoh tercebur disembunyikan setelah telan).
- `lautOtomatis` (shared/kisah.ts) dijalankan saat render sebelum burungOtomatis.

## 2026-12-20 — Lantunan ayat Al-Qur'an
- Permintaan pengguna: animasi disandingkan dengan lantunan ayat suci. Pengecualian sadar dari aturan "suara hanya dari ElevenLabs": ayat Al-Qur'an TIDAK dibacakan suara AI, melainkan murattal qari asli (everyayah.com, gratis). Teks Arab Utsmani + terjemahan Kemenag dari api.alquran.cloud (gratis). Cache di cache/quran/.
- Adegan.ayat {surah, ayat, arab, terjemah}; Storyboard.qari. generateSuara: adegan ayat → unduh murattal (bukan TTS), hash = hashAyat(surah, ayat, qari). susunProps: kata [] + info.ayat; musikGain dipaksa 0 (dengan redaman halus) selama adegan ayat.
- Tampilan: remotion/SubtitleAyat.tsx (Arab RTL font Amiri via @fontsource/amiri, terjemahan dipotong bergantian, label QS). SRT berisi terjemahan.
- Proyek ayat: POST /api/quran/proyek → storyboardAyat (satu adegan per ayat, tanpa tokoh, latar alam dari terjemahan, musik 0, tanpa SFX). Basmalah di awal ayat 1 (edisi quran-uthmani) dipisahkan agar teks cocok dengan rekaman.
- MULAI.bat memasang ulang paket bila @fontsource/amiri belum ada.

## 2026-12-20 — Aksi sholat, mengaji, bertasbih
- AKSI += sholat, mengaji, bertasbih. pose.ts: IK lengan (tangan menuju titik relatif pinggul; sudut lokal = sudut dunia + badan karena grup badan diputar searah jarum jam), pose kunci sholat + URUTAN_SHOLAT (28,6 dtk) yang dihaluskan, arahSiku (sujud: siku terangkat).
- Karakter.tsx: KainLipat (kain panjang mengikuti kaki saat berlutut/sujud/duduk), KepalaBelakang (wajah menempel sajadah saat sujud), skalaToleh (salam), telunjuk tasyahud/mengaji, mata terpejam saat rukuk/sujud, bibir bergerak saat mengaji/berzikir. efek/Ibadah.tsx: Sajadah, Rehal + Mushaf (balik halaman), Tasbih (butir bergeser, tergantung tegak).
- kisah.ts ibadahOtomatis: narasi ibadah → aksi; sholat ditempatkan agar sujud muat di layar, berjamaah = imam di depan & makmum di belakang, tanpa figuran penonton; "doa" tidak dipicu bila narasi ibadah. naskah.ts juga mengenali kata-kata ibadah.

## 2026-12-20 — Latar masjid jauh/dekat/dalam
- LATAR += masjid-jauh, masjid-dekat, masjid-dalam (Latar.tsx: BangunanMasjid dipakai ulang skala 0,6 di bukit & 1,22 untuk fasad; MasjidDalam = dinding kiblat + mihrab + mimbar + lorong lengkung + karpet shaf).
- Deteksi teks (POLA_LATAR) sebelum kabah; "masjidil haram" tetap ke kabah. Cuaca hujan tidak digambar di masjid-dalam.
- ibadahOtomatis: salat berjamaah/di masjid pada latar desa/kota/kota-arab/masjid-luar → masjid-dalam; jarak shaf diperlebar (0,37) agar sujud imam & makmum tidak bertumpuk.

## 2026-12-21 — Bahtera Nabi Nuh
- KENDARAAN += bahtera-nuh (air), bahtera-darat, bahtera-dibangun; tampil juga di daftar properti.
- kendaraan.ts kapalSesuaiZaman: dipakai Adegan.tsx (saat sutradara otomatis) untuk properti tersimpan, kendaraan yang disebut, dan yang dinaiki — proyek lama "cerita nabi Nuh" otomatis ikut berganti tanpa diedit.
- lautOtomatis: "kapal/bahtera … terapung" tidak lagi membuat tokoh tercebur.

## 2026-12-21 — Suara v3 berlogat Indonesia, gerak hidup, figuran berekspresi
- Model bawaan eleven_v3 + language_code id (v2.5/v3); rantai cadangan v3 → turbo_v2_5 → multilingual_v2 bila ditolak. v3: stabilitas dibulatkan 0/0,5/1, tag emosi [sad]/[whispers]/… di depan teks, tag dibuang dari subtitle.
- Migrasi model hanya untuk proyek tanpa suara asli (agar suara yang sudah dibayar tidak menjadi "usang").
- pose.ts: bising() (gelombang tak sebanding) untuk diam & bicara berketukan. emosi.ts ekspresiFiguran. Latar diperkecil: celah atas diisi salinan latar (geser -500), tanpa blur/mask. skalaSinggasana diabaikan & slider dihapus.
- Kunci ElevenLabs di sandbox tidak bisa dipakai (401), jadi suara v3 belum diuji langsung; rantai cadangan menjaga agar tetap jalan.

## 2026-12-21 — Palu tidak bergerak sendiri
- Keluhan user: palu di bahtera-dibangun bergerak sendiri (di luar nalar). Prinsip: benda hanya bergerak bila dipegang/didorong tokoh. Palu & serbuk kayu otomatis dihapus; AKSI += memalu; kisah.ts tukangOtomatis memberi tokoh palu + aksi memalu saat narasi menukang. Properti kapal + kendaraan yang disebut tidak digambar ganda.

## 2026-12-21 — Proporsi bahtera vs manusia
- Keluhan user: Nuh terlalu besar, bahtera terlalu kecil. Aturan baru (Adegan.tsx, sutradara otomatis): properti bahtera-* skala min 1.8, propKendaraan bahtera skala 1.5; tokoh yang tidak menaiki & figuran dibatasi skala 0.30 bila ada bahtera. tukangOtomatis tidak lagi MEMBESARKAN tokoh (dulu memaksa ≥0.85 — itu penyebabnya), kini x 0.3 y 0.83 di lambung.

## 2026-12-21 — Tokoh bisa digeser atas/bawah
- User minta tokoh bisa dipindah atas-bawah. Ditambah: lapisan seret di pratinjau (App.tsx SeretTokoh, memperhitungkan zoom/geser kamera), rentang slider Posisi Y 0.15–1.1, dan flag KarakterDiAdegan.posisiManual agar sutradara otomatis (kisahOtomatis, bahtera) tidak menimpa posisi/ukuran yang diatur user.

## 2026-12-21 — Semua benda di adegan bisa diklik, digeser, diperbesar, dihapus
- Mekanisme umum: elemen ber-atribut data-pilih (tokoh:id, properti:i, benda:kunci). Benda latar dibungkus bisaDiatur() (remotion/Benda.tsx) dengan kunci nama@x,y (stabil tiap frame); figuran dibungkus Benda kunci figuran:peran-i; properti tambahan sutradara & kendaraan juga. Pengaturan disimpan di Adegan.atur {dx,dy,s,hapus} dalam satuan lokal induk; tokoh/properti milik user langsung mengubah x/y/skala.
- Pratinjau: AturPanggung (App.tsx) memakai elementsFromPoint, kotak dari getBoundingClientRect, konversi layar→lokal dari rasio getBBox induk / ukuran layar.

## 2026-12-21 — Tokoh bisa menghadap depan/belakang
- menghadap: kanan | kiri | depan | belakang. Karakter.tsx prop arah: tubuh simetris (lengan & kaki kedua dicerminkan, tanpa sisi gelap), Kepala depan (fitur wajah digeser ke tengah + telinga kedua), belakang = KepalaBelakang + Punggung (tanpa kancing/kerah) + Bawahan bisht tertutup. Figuran tetap samping.

## 2026-12-22 — Ayat Al-Qur'an di Penulis Naskah
- BarisNaskah.ayat (AyatAdegan). cariRujukanAyat() (shared/quran.ts) mengenali "Surah: a-b", "QS n:a", "surah X ayat a sampai b" dengan kunci ejaan longgar (sy/sh, dz/dh/z, ts/th, q/k, awalan al-/as-/asy-…).
- Dashboard: tombol per rujukan di bawah baris + form surah/ayat; teks diambil lewat /api/quran/ayat (cache/quran). Konfirmasi bila >12 ayat (tiap ayat ±6–20 dtk).
- naskahKeStoryboard → pasangAyat(): adegan.ayat diisi, narasi = terjemahan, tokoh tidak bicara → pipeline memakai murattal (bukan ElevenLabs).
- estimasiNaskah: karakter ayat tidak dihitung kuota; detik memakai perkiraanDurasiAyat. sesuaikanDurasi menyisihkan baris ayat lalu mengembalikannya ke posisinya.
- Naskah.qari (pilihan qari per naskah → storyboard.qari). Tombol ▶ Dengar qari memutar /api/quran/murattal/:s/:a?qari= (unduhMurattal, ikut di-cache untuk render).

## 2026-12-22 — Pesan 401 ElevenLabs lebih jelas
- 401 detected_unusual_activity (paket gratis lewat VPN/proxy/IP bersama) kini dijelaskan terpisah dari key salah; pesan asli ElevenLabs ikut ditampilkan.

## 2026-12-22 — Hapus naskah dari daftar
- Tombol 🗑 di tiap naskah (daftar kiri Penulis Naskah), sama seperti proyek video. Tetap dipindah ke cache/naskah-terhapus. Tombol 🗑 kini selalu sedikit terlihat (tidak hanya saat hover).

## 2026-12-22 — Sudut pandang Islam untuk kisah nabi
- shared/sudutIslam.ts: temaIslami() (penanda Islam + nama nabi/tokoh Qur'ani + tokohIslam), KALIMAT_NON_ISLAM, BAGIAN_ISLAM/BAGIAN_NON_ISLAM, ATURAN_ISLAM (prompt).
- risetWikipedia: bila islami & artikel punya bagian "Dalam Islam" → hanya bagian itu (+subbagiannya); kalimat versi Alkitab/Tanakh dibuang; judul artikel versi Islam diberi bonus skor.
- Prompt riset Gemini/Claude & penulis naskah ditambah ATURAN_ISLAM; hasil tulis AI disaring lagi.
