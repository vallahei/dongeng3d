// Penulis Naskah lewat terminal.
//   npm run naskah -- "ide cerita" [--durasi 2m] [--gaya horor-ringan] [--nada menegangkan]
//   npm run naskah -- --impor file.txt [--judul "Judul"]       (tempel naskah sendiri)
//   npm run naskah -- --sesuaikan <id> --durasi 90               (perpanjang/persingkat)
//   npm run naskah -- --inspirasi ["tema"] [--jenis misteri] --durasi 2m   (cari bahan di internet, tulis otomatis)
//   npm run naskah -- --daftar
// Lalu jadikan video:  npm run buat -- --naskah <id>
import '../env-setup';
import fs from 'node:fs';
import path from 'node:path';
import {uraiArgumen, bacaDurasi} from './argumen';
import {daftarNaskah, normalisasiNaskah, sesuaikanDurasi, simpanNaskah, tulisNaskah} from '../lib/naskah';
import {logKonsol} from '../lib/pipeline';
import {JENIS_INSPIRASI, estimasiNaskah, fmtDurasi, fmtJam, uraiTeksNaskah} from '../shared/naskah';
import {cariInspirasiDanTulis} from '../lib/inspirasi';
import {PRESET} from '../shared/preset';
import {logError} from '../lib/log';
import {ROOT} from '../lib/jalur';

async function main() {
  const {posisi, opsi} = uraiArgumen(process.argv.slice(2));
  const durasi = bacaDurasi(opsi.durasi);
  if (opsi.daftar) {
    const d = daftarNaskah();
    if (!d.length) console.log('Belum ada naskah di folder naskah/.');
    for (const x of d) console.log(`${x.id.padEnd(40)} ${fmtJam(x.detik)} / ${fmtJam(x.durasi)}  ${String(x.baris).padStart(3)} baris  ${x.judul}`);
    return;
  }
  let id: string;
  if (opsi.inspirasi !== undefined) {
    const tema = [typeof opsi.inspirasi === 'string' ? opsi.inspirasi : '', ...posisi].join(' ').trim();
    const jenis = typeof opsi.jenis === 'string' && JENIS_INSPIRASI[opsi.jenis] ? opsi.jenis : 'cerita-rakyat';
    if (typeof opsi.jenis === 'string' && !JENIS_INSPIRASI[opsi.jenis]) console.log(`⚠ --jenis "${opsi.jenis}" tidak dikenal. Pilihan: ${Object.keys(JENIS_INSPIRASI).join(', ')}`);
    const gaya = typeof opsi.gaya === 'string' && PRESET[opsi.gaya] ? opsi.gaya : undefined;
    id = (await cariInspirasiDanTulis({tema: tema || undefined, jenis, durasi: durasi ?? 60, gaya, nada: typeof opsi.nada === 'string' ? opsi.nada : undefined, catatan: typeof opsi.catatan === 'string' ? opsi.catatan : undefined}, logKonsol)).id;
  } else if (typeof opsi.sesuaikan === 'string') {
    if (!durasi) throw new Error('Sebutkan target baru, mis. --durasi 2m');
    id = (await sesuaikanDurasi(opsi.sesuaikan, durasi, logKonsol)).id;
  } else if (typeof opsi.impor === 'string') {
    const imp = opsi.impor;
    const f = [process.env.INIT_CWD, ROOT, process.cwd()].filter((d): d is string => Boolean(d)).map((d) => path.resolve(d, imp)).find((p) => fs.existsSync(p)) ?? path.resolve(imp);
    const u = uraiTeksNaskah(fs.readFileSync(f, 'utf8'));
    if (!u.baris.length) throw new Error('Tidak ada kalimat yang bisa dibaca dari file itu.');
    const judul = (typeof opsi.judul === 'string' && opsi.judul) || u.judul || path.basename(f).replace(/\.[^.]+$/, '');
    const total = u.baris.reduce((x, b) => x + b.teks.length, 0);
    id = simpanNaskah(normalisasiNaskah({judul, ide: u.ide || judul, hook: u.hook, musik: u.musik, durasi: durasi ?? Math.max(30, Math.round(total / 13.5 / 15) * 15), tokoh: u.tokoh, baris: u.baris, sumber: 'manual'})).id;
  } else {
    const ide = posisi.join(' ').trim();
    if (!ide) {
      console.log(`Cara pakai:
  npm run naskah -- "ide cerita"  [--durasi 30d|1m|90|2m|5m] [--gaya ${Object.keys(PRESET).join('|')}] [--nada dramatis]
  npm run naskah -- --impor naskahku.txt [--judul "Judul"] [--durasi 2m]
  npm run naskah -- --sesuaikan <id> --durasi 2m
  npm run naskah -- --inspirasi ["tema"] [--jenis ${Object.keys(JENIS_INSPIRASI).join('|')}] [--durasi 2m]
  npm run naskah -- --daftar
Lalu: npm run buat -- --naskah <id>   (atau buka Penulis Naskah di dashboard)`);
      process.exit(1);
    }
    const gaya = typeof opsi.gaya === 'string' && PRESET[opsi.gaya] ? opsi.gaya : undefined;
    id = (await tulisNaskah({ide, gaya, durasi: durasi ?? 60, nada: typeof opsi.nada === 'string' ? opsi.nada : undefined}, logKonsol)).id;
  }
  const n = (await import('../lib/naskah')).bacaNaskah(id);
  const e = estimasiNaskah(n);
  console.log(`\n✔ naskah/${n.id}.md — "${n.judul}": ${n.baris.length} baris, ±${fmtDurasi(e.detik)} (target ${fmtDurasi(n.durasi)})`);
  console.log(`  Jadikan video:  npm run buat -- --naskah ${n.id}`);
  console.log(`  Folder: ${path.join(ROOT, 'naskah')}`);
}

main().catch((e) => {
  logError('npm run naskah', e);
  console.error(`\n✖ Gagal: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
