// Ekspor aset visual buatan kode (SVG statis) ke proyek/aset & pustaka/.
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import type {DesainKarakter, JenisLatar, Waktu} from '../shared/tipe';
import {Karakter} from '../remotion/karakter/Karakter';
import {Latar, W, H} from '../remotion/latar/Latar';
import {Senjata} from '../remotion/efek/Senjata';
import {pastikan, tulisJson} from './jalur';

const diam = {x: 0, y: 0, zoom: 1, putar: 0};

function bungkus(isi: string, w: number, h: number, viewBox: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${isi}</svg>\n`;
}

// React mengeluh soal elemen SVG di luar <svg> saat render ke string; bungkus di <svg> lalu ambil isinya.
function svgString(el: React.ReactElement): string {
  const s = renderToStaticMarkup(React.createElement('svg', null, el));
  return s.replace(/^<svg>/, '').replace(/<\/svg>$/, '');
}

export function svgKarakter(d: DesainKarakter): string {
  const isi = svgString(React.createElement(Karakter, {desain: d, ekspresi: 'netral', aksi: 'diam', t: 0.5, mulut: 0, seed: 3}));
  return bungkus(`<g transform="translate(250 620)">${isi}</g>`, 500, 650, '0 0 500 650');
}

/** Gambar senjata adat (dibaringkan miring agar muat). */
export function svgSenjata(id: string): string {
  const isi = svgString(React.createElement(Senjata, {id, t: 0.3}));
  return bungkus(`<g transform="translate(200 150) rotate(-125) scale(0.62)">${isi}</g>`, 400, 300, '0 0 400 300');
}

export function svgLatar(jenis: JenisLatar, waktu: Waktu): string {
  const isi = svgString(React.createElement(Latar, {jenis, waktu, t: 0, kamera: diam, id: `${jenis}-${waktu}`}));
  return bungkus(isi, W, H, `0 0 ${W} ${H}`);
}

/** Simpan desain karakter + SVG ke folder aset proyek. */
export function eksporAsetProyek(dirProyek: string, desain: DesainKarakter[], latar: Array<[JenisLatar, Waktu]>): string[] {
  const dirK = pastikan(path.join(dirProyek, 'aset', 'karakter'));
  const dirL = pastikan(path.join(dirProyek, 'aset', 'latar'));
  const hasil: string[] = [];
  for (const d of desain) {
    tulisJson(path.join(dirK, `${d.id}.json`), d);
    fs.writeFileSync(path.join(dirK, `${d.id}.svg`), svgKarakter(d));
    hasil.push(`aset/karakter/${d.id}.svg`);
  }
  for (const [j, w] of latar) {
    const f = path.join(dirL, `${j}-${w}.svg`);
    if (!fs.existsSync(f)) fs.writeFileSync(f, svgLatar(j, w));
    hasil.push(`aset/latar/${j}-${w}.svg`);
  }
  return hasil;
}
