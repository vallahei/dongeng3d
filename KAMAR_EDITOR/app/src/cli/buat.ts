// npm run buat -- "ide cerita" [--nama nama-proyek] [--gaya kultivasi] [--voice VOICE_ID]
//                               [--tanpa-suara] [--tanpa-sfx] [--tanpa-render]
import '../env-setup';
import {buatVideo, cetakLaporan} from '../lib/pipeline';
import {uraiArgumen} from './argumen';
import {PRESET} from '../shared/preset';
import {logError} from '../lib/log';

/** "2m", "2", "120", "1.5m" → detik. Angka ≤ 10 dianggap menit. */
function bacaDurasi(v: unknown): number | undefined {
  if (typeof v !== 'string') return undefined;
  const m = v.trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*(m|menit|s|detik)?$/);
  if (!m) {
    console.log(`⚠ --durasi "${v}" tidak dikenal, memakai 1 menit.`);
    return undefined;
  }
  const n = parseFloat(m[1].replace(',', '.'));
  const detik = m[2]?.startsWith('m') || (!m[2] && n <= 10) ? n * 60 : n;
  return Math.round(detik);
}

async function main() {
  const {posisi, opsi} = uraiArgumen(process.argv.slice(2));
  const ide = posisi.join(' ').trim();
  if (!ide && !opsi.nama) {
    console.log(`Cara pakai:
  npm run buat -- "ide cerita atau judul"
Opsi:
  --nama <nama-proyek>   nama folder di proyek/ (bawaan: dari ide)
  --gaya <id>            ${Object.keys(PRESET).join(' | ')}
  --voice <voice_id>     voice narator ElevenLabs
  --tanpa-suara          lewati ElevenLabs (mode pratinjau, subtitle pakai perkiraan waktu)
  --tanpa-sfx            lewati efek suara
  --tanpa-render         hanya siapkan naskah/suara/subtitle
  --durasi <target>      panjang video: 60 | 120 | 180 (detik) atau 1m | 2m | 3m (bawaan 1 menit)`);
    process.exit(1);
  }
  const gaya = typeof opsi.gaya === 'string' ? opsi.gaya : undefined;
  if (gaya && !PRESET[gaya]) console.log(`⚠ Gaya "${gaya}" tidak dikenal, memakai gaya otomatis.`);
  console.log(`\n🎬 KAMAR EDITOR — membuat video: "${ide || opsi.nama}"\n`);
  const laporan = await buatVideo({
    ide: ide || String(opsi.nama),
    nama: typeof opsi.nama === 'string' ? opsi.nama : undefined,
    gaya: gaya && PRESET[gaya] ? gaya : undefined,
    voiceNarator: typeof opsi.voice === 'string' ? opsi.voice : undefined,
    tanpaSuara: Boolean(opsi['tanpa-suara']),
    tanpaSfx: Boolean(opsi['tanpa-sfx']),
    tanpaRender: Boolean(opsi['tanpa-render']),
    durasi: bacaDurasi(opsi.durasi),
  });
  cetakLaporan(laporan);
}

main().catch((e) => {
  logError('npm run buat', e);
  console.error(`\n✖ Gagal: ${e instanceof Error ? e.message : e}\n  Detail ada di log/error.log`);
  process.exit(1);
});
