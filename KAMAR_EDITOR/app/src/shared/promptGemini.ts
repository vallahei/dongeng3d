// Prompt siap tempel untuk gemini.google.com (atau ChatGPT, dll.): hasilnya ditempel kembali ke
// "📋 Tempel naskah" dan Kamar Editor membaca tokoh (pakaian, aksesoris, suara), dialog, emosi & latar.
import {EMOSI} from './emosi';
import {GAYA_MUSIK} from './musik';
import {KARAKTER_PER_DETIK, fmtDurasi, rencanaDurasi} from './naskah';

export function promptUntukGemini(o: {ide?: string; durasi: number; nada?: string}): string {
  const r = rencanaDurasi(o.durasi);
  return `Kamu penulis naskah video cerita animasi vertikal (TikTok/Reels/Shorts) berbahasa Indonesia.
Tulis naskah tentang: ${o.ide?.trim() || '[TULIS IDE CERITAMU DI SINI]'}
${o.nada ? `Nada cerita: ${o.nada}\n` : ''}Durasi ±${fmtDurasi(r.detik)}: ${r.adeganMin}–${r.adeganMaks} baris, total ±${r.karakterMin}–${r.karakterMaks} karakter teks yang diucapkan (±${KARAKTER_PER_DETIK} karakter per detik).

WAJIB pakai format persis seperti ini (tanpa tabel, tanpa penjelasan lain):

# Judul Cerita

**Hook layar:** maks 7 kata yang membuat penasaran (mis. DIA TIDAK PERNAH PULANG LAGI)
**Musik:** salah satu dari: ${GAYA_MUSIK.map((g) => g.id).join(', ')}

## Tokoh
- **Nama Tokoh** — peran singkat. Pakaian: jenis & warna — kerajaan/tradisional (jubah biru tua bersulam emas, kebaya merah marun, beskap hitam, zirah perak, sarung cokelat) ATAU Arab kuno zaman para nabi (gamis putih, jubah luar/bisht hitam berlis emas, abaya hitam, sorban/imamah putih, keffiyeh merah putih dengan igal, cadar, sorban raja bertahta permata) ATAU profesi zaman sekarang (seragam polisi cokelat, loreng TNI, kemeja putih berdasi biru, jas hitam, jas putih dokter, rompi oranye kuli bangunan, kaos merah, jaket hijau ojol, seragam SD putih-merah, celemek koki). Aksesoris: (mis. mahkota emas, blangkon, peci hitam, helm proyek kuning, topi polisi, baret merah, helm motor, topi koki, topi penyihir, kacamata, stetoskop, kalung, selendang, keris/kujang/tombak, pedang Arab di pinggang, khanjar). Alat kerja: (mis. cangkul, jala, palu, sekop, laptop, mikrofon, kamera, wajan, sapu, tongkat sihir). Ciri: usia, rambut (pendek, cepak, gondrong, keriting, ikal, kuncir, kepang dua, sanggul), jenggot (tipis, pendek, lebat, runcing, panjang), kumis (tipis, tebal, melintang). Suara: (mis. berat & berwibawa, lembut, serak tua, ceria muda, dingin licik).

## Naskah
1. [tempat · waktu · cuaca] (emosi) Kalimat narator.
2. NAMA TOKOH (emosi): Kalimat dialog tanpa tanda kutip.
3. (emosi) Kalimat narator berikutnya.

Aturan:
- Satu baris = satu adegan, 1–2 kalimat pendek yang enak dibacakan. Tanpa emoji, singkatan, atau angka (tulis dengan huruf).
- [tempat · waktu · cuaca] hanya bila tempat/waktu berganti. Tempat: desa, gua, hutan bambu, hutan tropis, puncak gunung, gunung berapi, istana, pantai, sungai/air terjun, sawah, medan perang, candi, kota, pasar, rumah, kuburan, gurun, salju, kota Arab (Makkah/Madinah kuno), Ka'bah, istana raja Arab. Waktu: pagi, siang, sore, senja, malam. Cuaca: cerah, terik, mendung, gerimis, hujan, badai, kabut.
- (emosi) pilih dari: ${Object.keys(EMOSI).join(', ')}. Kosongkan bila biasa.
- Nama tokoh di dialog sama persis dengan di bagian Tokoh. Maksimal 4 tokoh. Pengawal, dayang, prajurit, warga cukup disebut di narasi.
- Baris 1 = HOOK 3 detik (maks 12 kata) yang membuat orang berhenti menggulir: pertanyaan yang mengusik, pernyataan mengejutkan, cuplikan momen paling menegangkan, atau larangan/rahasia. Jangan buka dengan "Pada zaman dahulu" atau perkenalan. Baris terakhir = penutup + ajakan mengikuti.
- Kisah nabi/rasul: nabi, rasul, dan malaikat TIDAK digambar wujudnya (tampil sebagai cahaya); tetap boleh berbicara. Tulis penampilannya: "tampil sebagai cahaya". Raja/pembesar penyembah berhala, sahabat, dan warga boleh digambar. Sebut berhala di narasi bila adegannya ada patung sesembahan (Hubal, Lata, Uzza, Manat).
- Pakaian tiap tokoh WAJIB sesuai peran & zamannya. Beri (emosi) pada setiap baris yang punya rasa, termasuk baris 1.`;
}
