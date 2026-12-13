// Ekspor seluruh pustaka visual (karakter + latar) ke SVG statis di folder pustaka/,
// plus galeri.html untuk dilihat di browser. Semua gambar dibuat dari kode, tanpa layanan luar.
import '../env-setup';
import fs from 'node:fs';
import path from 'node:path';
import {PUSTAKA, pastikan} from '../lib/jalur';
import {svgKarakter, svgLatar} from '../lib/aset';
import {daftarDesainPustaka} from '../lib/proyek';
import {LATAR, WAKTU} from '../shared/tipe';
import {PRESET} from '../shared/preset';

const dirK = pastikan(path.join(PUSTAKA, 'karakter'));
const dirL = pastikan(path.join(PUSTAKA, 'latar'));
const kartu: string[] = [];

for (const d of daftarDesainPustaka()) {
  fs.writeFileSync(path.join(dirK, `${d.id}.svg`), svgKarakter(d));
  kartu.push(`<figure><img src="karakter/${d.id}.svg"><figcaption>${d.nama} <small>${d.id}</small></figcaption></figure>`);
  console.log(`✔ karakter/${d.id}.svg`);
}
const latar: string[] = [];
for (const j of LATAR) {
  for (const w of WAKTU) {
    fs.writeFileSync(path.join(dirL, `${j}-${w}.svg`), svgLatar(j, w));
    latar.push(`<figure><img src="latar/${j}-${w}.svg"><figcaption>${j} · ${w}</figcaption></figure>`);
  }
  console.log(`✔ latar/${j}-*.svg (${WAKTU.length} waktu)`);
}
fs.writeFileSync(path.join(pastikan(path.join(PUSTAKA, 'preset')), 'preset.json'), JSON.stringify(PRESET, null, 2) + '\n');
fs.writeFileSync(
  path.join(PUSTAKA, 'galeri.html'),
  `<!doctype html><meta charset="utf-8"><title>Pustaka Kamar Editor</title>
<style>body{background:#111318;color:#ddd;font-family:system-ui;padding:24px}h2{margin-top:32px}
.g{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;background:#1b1e26;border-radius:10px;padding:8px;text-align:center}
img{height:260px;display:block}small{color:#888}</style>
<h1>Pustaka Kamar Editor</h1><h2>Karakter</h2><div class="g">${kartu.join('')}</div>
<h2>Latar</h2><div class="g">${latar.join('')}</div>\n`,
);
console.log(`\nSelesai. Buka ${path.join(PUSTAKA, 'galeri.html')} di browser.`);
