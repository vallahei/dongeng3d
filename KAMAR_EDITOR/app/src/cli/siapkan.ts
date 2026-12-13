// npm run siapkan — dijalankan otomatis oleh "npm run pasang".
// Mengunduh/menyiapkan semua yang dibutuhkan, semuanya di dalam folder KAMAR_EDITOR:
//   • folder kerja (cache, log, proyek, pustaka, referensi)
//   • file .env (disalin dari .env.example bila belum ada)
//   • FFmpeg & FFprobe (bawaan Remotion, ikut npm install — tanpa instal manual)
//   • browser Chrome Headless Shell untuk render (diunduh otomatis sekali, ±100 MB)
import '../env-setup';
import fs from 'node:fs';
import path from 'node:path';
import {ensureBrowser} from '@remotion/renderer';
import {ROOT, CACHE, LOG, PROYEK, PUSTAKA, REFERENSI, pastikan} from '../lib/jalur';
import {cekFfmpeg, CARA_INSTAL_FFMPEG} from '../lib/audio';
import {adaKey} from '../lib/elevenlabs';
import {cariBrowser, folderBrowserRemotion} from '../lib/alat';

/** Unduh Chrome Headless Shell lewat Remotion; false bila gagal (tanpa membuat proses berhenti). */
async function unduhBrowser(): Promise<boolean> {
  let terakhir = -1;
  const abaikan = () => {};
  process.on('unhandledRejection', abaikan);
  try {
    await ensureBrowser({
      logLevel: 'error',
      onBrowserDownload: () => {
        console.log('… Mengunduh browser render (Chrome Headless Shell ±100 MB, sekali saja)');
        return {
          version: null,
          onProgress: ({percent}) => {
            const p = Math.floor(percent * 100);
            if (p >= terakhir + 10) {
              terakhir = p;
              process.stdout.write(`\r  ${p}%   `);
            }
          },
        };
      },
    });
    if (terakhir >= 0) process.stdout.write('\n');
    return true;
  } catch (e) {
    if (terakhir >= 0) process.stdout.write('\n');
    console.log(`⚠ Unduhan browser gagal: ${e instanceof Error ? e.message.split('\n')[0] : e}`);
    // bersihkan sisa unduhan setengah jadi agar percobaan berikutnya mulus
    const sisa = path.join(folderBrowserRemotion(), 'chrome-headless-shell');
    if (!cariBrowserUnduhan()) fs.rmSync(sisa, {recursive: true, force: true});
    return false;
  } finally {
    // handler sengaja dibiarkan: Remotion bisa menolak promise yang sama dua kali
  }
}

function cariBrowserUnduhan(): boolean {
  return cariBrowser().sumber === 'remotion';
}

async function main() {
  console.log('\n🔧 Menyiapkan Kamar Editor…\n');
  let masalah = 0;

  for (const d of [CACHE, path.join(CACHE, 'tmp'), LOG, PROYEK, PUSTAKA, REFERENSI]) pastikan(d);
  console.log('✔ Folder kerja siap');

  const env = path.join(ROOT, '.env');
  if (!fs.existsSync(env)) {
    fs.copyFileSync(path.join(ROOT, '.env.example'), env);
    console.log('✔ File .env dibuat dari .env.example');
  }

  const ff = cekFfmpeg();
  if (ff.ada) {
    const asal = ff.sumber === 'remotion' ? 'bawaan Remotion, terunduh otomatis' : ff.sumber === 'env' ? 'dari .env' : 'terpasang di sistem';
    console.log(`✔ FFmpeg siap (${asal})`);
  } else {
    masalah++;
    console.log(`✖ ${CARA_INSTAL_FFMPEG}`);
  }

  const br = cariBrowser();
  if (br.sumber === 'env') {
    if (br.path && fs.existsSync(br.path)) console.log('✔ Browser render siap (REMOTION_BROWSER di .env)');
    else {
      masalah++;
      console.log(`✖ REMOTION_BROWSER menunjuk ke file yang tidak ada: ${br.path}`);
    }
  } else if (br.sumber === 'remotion') {
    console.log('✔ Browser render siap (sudah terunduh)');
  } else {
    const ok = await unduhBrowser();
    if (ok) console.log('✔ Browser render siap (terunduh otomatis)');
    else if (br.sumber === 'sistem') console.log(`✔ Browser render memakai browser yang terpasang: ${br.path}`);
    else {
      masalah++;
      console.log('✖ Browser render belum ada. Periksa koneksi internet lalu jalankan "npm run pasang" lagi,');
      console.log('  atau pasang Google Chrome / Microsoft Edge (akan dipakai otomatis).');
    }
  }

  if (adaKey()) console.log('✔ API key ElevenLabs terisi');
  else console.log(`⚠ API key ElevenLabs belum diisi. Buka ${env} lalu isi ELEVENLABS_API_KEY=…`);

  console.log(masalah ? `\n⚠ Selesai dengan ${masalah} masalah (lihat di atas).\n` : '\n✅ Semua siap. Buka studio: klik dua kali MULAI (atau npm run studio). Buat video: npm run buat -- "ide cerita"\n');
  if (masalah) process.exitCode = 1;
}

main().catch((e) => {
  console.error('✖', e instanceof Error ? e.message : e);
  process.exit(1);
});
