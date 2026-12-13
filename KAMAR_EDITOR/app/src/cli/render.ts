// npm run render -- <nama-proyek>   (render ulang tanpa memanggil ElevenLabs)
import '../env-setup';
import path from 'node:path';
import {renderProyek} from '../lib/render';
import {eksporSubtitle} from '../lib/proyek';
import {siapkanMusik} from '../lib/pipeline';
import {ROOT} from '../lib/jalur';
import {logError} from '../lib/log';

async function main() {
  const nama = process.argv[2];
  if (!nama) {
    console.log('Cara pakai: npm run render -- <nama-proyek>');
    process.exit(1);
  }
  await siapkanMusik(nama);
  eksporSubtitle(nama);
  const r = await renderProyek(nama, {onLog: (s) => console.log('•', s), onProgress: (p) => process.stdout.write(`\r… Render ${p}%   `)});
  console.log(`\n✔ ${path.relative(ROOT, r.video)} (${r.durasi.toFixed(1)} detik)`);
  if (r.thumbnail) console.log(`✔ ${path.relative(ROOT, r.thumbnail)}`);
}
main().catch((e) => {
  logError('npm run render', e);
  console.error('✖', e instanceof Error ? e.message : e);
  process.exit(1);
});
