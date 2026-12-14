// npm run buat -- "ide cerita" [--nama nama-proyek] [--gaya kultivasi] [--voice VOICE_ID]
//                               [--tanpa-suara] [--tanpa-sfx] [--tanpa-render]
import '../env-setup';
import {buatVideo, cetakLaporan} from '../lib/pipeline';
import {uraiArgumen, bacaDurasi} from './argumen';
import {bacaNaskah, naskahKeStoryboard, simpanNaskah} from '../lib/naskah';
import {naskahKeMarkdown} from '../shared/naskah';
import {logKonsol} from '../lib/pipeline';
import {PRESET} from '../shared/preset';
import {logError} from '../lib/log';

async function main() {
  const {posisi, opsi} = uraiArgumen(process.argv.slice(2));
  if (typeof opsi.naskah === 'string') {
    const n = bacaNaskah(opsi.naskah);
    console.log(`\n🎬 KAMAR EDITOR — video dari naskah: "${n.judul}"\n`);
    const arahan = await naskahKeStoryboard(n, logKonsol);
    if (typeof opsi.voice === 'string') arahan.storyboard.voiceNarator = opsi.voice;
    const laporan = await buatVideo({
      ide: n.ide || n.judul,
      nama: typeof opsi.nama === 'string' ? opsi.nama : n.id,
      tanpaSuara: Boolean(opsi['tanpa-suara']),
      tanpaSfx: Boolean(opsi['tanpa-sfx']),
      tanpaRender: Boolean(opsi['tanpa-render']),
      storyboardAwal: {storyboard: arahan.storyboard, naskah: naskahKeMarkdown(n), desainBaru: arahan.desainBaru, sumber: arahan.sumber},
    });
    simpanNaskah({...bacaNaskah(n.id), proyek: laporan.nama});
    cetakLaporan(laporan);
    return;
  }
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
  --durasi <target>      panjang video: 30–300 detik, mis. 90 | 2m | 3m (bawaan 1 menit)
  --naskah <id>          buat video dari naskah di folder naskah/ (lihat: npm run naskah -- --daftar)`);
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
