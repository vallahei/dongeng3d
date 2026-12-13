// Tes cepat: render 1 frame (tengah) tiap adegan ke cache/tes-frame/ + klip pendek 3 detik.
// Pakai: npm run tes:render -- <nama-proyek> [--klip]
import '../env-setup';
import path from 'node:path';
import {CACHE, pastikan} from '../lib/jalur';
import {siapkanProps} from '../lib/proyek';
import {renderFrame, renderProyek} from '../lib/render';

async function main() {
  const nama = process.argv[2] ?? 'contoh-pertama';
  const props = siapkanProps(nama, '');
  const dir = pastikan(path.join(CACHE, 'tes-frame', nama));
  console.log(`• ${props.adegan.length} adegan, total ${(props.totalFrame / props.storyboard.fps).toFixed(1)} detik`);
  const pilih = process.argv.find((a) => a.startsWith('--adegan='))?.split('=')[1]?.split(',').map(Number);
  for (const [i, a] of props.adegan.entries()) {
    if (pilih && !pilih.includes(i + 1)) continue;
    const f = a.mulaiFrame + Math.round(a.durasiFrame * 0.55);
    const out = path.join(dir, `${String(i + 1).padStart(2, '0')}-${a.id}.png`);
    await renderFrame(nama, f, out);
    console.log('✔', path.relative(CACHE, out));
  }
  if (process.argv.includes('--klip')) {
    const r = await renderProyek(nama, {rentang: [0, 89], keluaran: path.join(dir, 'klip-3detik.mp4'), denganThumbnail: false, onProgress: () => {}});
    console.log('✔ klip', path.relative(CACHE, r.video));
  }
}
main().catch((e) => {
  console.error('✖', e);
  process.exit(1);
});
