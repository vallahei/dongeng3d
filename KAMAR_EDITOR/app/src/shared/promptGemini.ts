// Prompt siap tempel untuk gemini.google.com (atau ChatGPT, dll.): hasilnya ditempel kembali ke
// "📋 Tempel naskah" dan Kamar Editor membaca tokoh (pakaian, aksesoris, suara), dialog, emosi & latar.
import {EMOSI} from './emosi';
import {KARAKTER_PER_DETIK, fmtDurasi, rencanaDurasi} from './naskah';

export function promptUntukGemini(o: {ide?: string; durasi: number; nada?: string}): string {
  const r = rencanaDurasi(o.durasi);
  return `Kamu penulis naskah video cerita animasi vertikal (TikTok/Reels/Shorts) berbahasa Indonesia.
Tulis naskah tentang: ${o.ide?.trim() || '[TULIS IDE CERITAMU DI SINI]'}
${o.nada ? `Nada cerita: ${o.nada}\n` : ''}Durasi ±${fmtDurasi(r.detik)}: ${r.adeganMin}–${r.adeganMaks} baris, total ±${r.karakterMin}–${r.karakterMaks} karakter teks yang diucapkan (±${KARAKTER_PER_DETIK} karakter per detik).

WAJIB pakai format persis seperti ini (tanpa tabel, tanpa penjelasan lain):

# Judul Cerita

## Tokoh
- **Nama Tokoh** — peran singkat. Pakaian: jenis & warna (mis. jubah biru tua bersulam emas, kebaya merah marun, beskap hitam, zirah perak, sarung cokelat). Aksesoris: (mis. mahkota emas, blangkon cokelat, peci hitam, ikat kepala merah, kalung, selendang kuning, keris/kujang/tombak/pedang). Ciri: usia, rambut, jenggot/kumis. Suara: (mis. berat & berwibawa, lembut, serak tua, ceria muda, dingin licik).

## Naskah
1. [tempat · waktu · cuaca] (emosi) Kalimat narator.
2. NAMA TOKOH (emosi): Kalimat dialog tanpa tanda kutip.
3. (emosi) Kalimat narator berikutnya.

Aturan:
- Satu baris = satu adegan, 1–2 kalimat pendek yang enak dibacakan. Tanpa emoji, singkatan, atau angka (tulis dengan huruf).
- [tempat · waktu · cuaca] hanya bila tempat/waktu berganti. Tempat: desa, gua, hutan bambu, hutan tropis, puncak gunung, gunung berapi, istana, pantai, sungai/air terjun, sawah, medan perang, candi, kota, pasar, rumah, kuburan, gurun, salju. Waktu: pagi, siang, sore, senja, malam. Cuaca: cerah, terik, mendung, gerimis, hujan, badai, kabut.
- (emosi) pilih dari: ${Object.keys(EMOSI).join(', ')}. Kosongkan bila biasa.
- Nama tokoh di dialog sama persis dengan di bagian Tokoh. Maksimal 4 tokoh. Pengawal, dayang, prajurit, warga cukup disebut di narasi.
- Baris 1 = hook 3 detik yang memancing penasaran. Baris terakhir = penutup + ajakan mengikuti.`;
}
