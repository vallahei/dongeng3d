// npm run panduan → menulis PANDUAN.html (satu file, bisa dibuka tanpa internet) berisi SEMUA yang perlu
// diketahui: cara mulai, kamus kata kunci (latar, waktu, cuaca, budaya & senjata, musik, tokoh),
// tombol dashboard, dan solusi masalah. Isinya DIBACA LANGSUNG dari data aplikasi, jadi selalu cocok
// dengan versi yang terpasang.
import fs from 'node:fs';
import path from 'node:path';
import {ROOT as AKAR} from '../lib/jalur';
import {svgLatar, svgSenjata, svgTokohKerja, svgAlat, svgKendaraan, svgKarakter} from '../lib/aset';
import {PROFESI, terapkanProfesi} from '../shared/profesi';
import {ALAT} from '../shared/alat';
import {KENDARAAN} from '../shared/kendaraan';
import {LATAR, CUACA, EKSPRESI, AKSI, GERAK_KAMERA, TRANSISI, PARTIKEL, PROPERTI, type JenisLatar} from '../shared/tipe';
import {POLA_LATAR, POLA} from '../shared/desainOtomatis';
import {POLA_WAKTU, POLA_CUACA} from '../shared/suasana';
import {ADAT, ADAT_PER_ID, SENJATA, SENJATA_PER_ID} from '../shared/senjata';
import {GAYA_MUSIK, KATA_MUSIK} from '../shared/musik';
import {PRESET} from '../shared/preset';
import {EMOSI} from '../shared/emosi';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AdeganView} from '../remotion/Adegan';
import {rancangKarakter} from '../shared/desainOtomatis';
import {JUMLAH_BAWAAN, NAMA_FIGURAN, pilihFiguran, ringkasFiguran} from '../shared/figuran';
import {PERAN_FIGURAN, type Adegan, type DesainKarakter} from '../shared/tipe';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** Ubah pola regex menjadi daftar kata kunci yang mudah dibaca. */
function kata(re: RegExp): string[] {
  let src = re.source.replace(/\\b/g, '').replace(/\\s/g, ' ').replace(/\\/g, '');
  if (src.startsWith('(') && src.endsWith(')') && seimbang(src.slice(1, -1))) src = src.slice(1, -1);
  return pisahAtas(src)
    .map((x) =>
      x
        .replace(/ \?/g, ' ')
        .replace(/\(([^()]*)\)\?/g, (_, a) => `(${a.trim().replace(/\|/g, '/')})`)
        .replace(/\(([^()]*)\)/g, (_, a) => a.replace(/\|/g, '/'))
        .replace(/\?/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}
function seimbang(s: string) {
  let d = 0;
  for (const c of s) {
    if (c === '(') d++;
    if (c === ')') d--;
    if (d < 0) return false;
  }
  return d === 0;
}
function pisahAtas(s: string): string[] {
  const out: string[] = [];
  let d = 0;
  let cur = '';
  for (const c of s) {
    if (c === '(') d++;
    if (c === ')') d--;
    if (c === '|' && d === 0) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}
const chip = (xs: string[]) => xs.map((x) => `<span class="chip">${esc(x)}</span>`).join(' ');

const NAMA_LATAR: Record<JenisLatar, string> = {
  desa: 'Desa (rumah panggung, sawah berundak, kelapa)',
  gua: 'Gua (batu, kristal, berkas cahaya)',
  'hutan-bambu': 'Hutan bambu',
  puncak: 'Puncak gunung di atas awan',
  istana: 'Istana / keraton (joglo, gapura, tembok bata)',
  pantai: 'Pantai & laut (ombak, perahu layar)',
  padang: 'Padang / medan perang (panji-panji)',
  candi: 'Candi & arca',
  'hutan-tropis': 'Hutan tropis / rimba (pohon besar, pisang, pakis, akar gantung)',
  pegunungan: 'Pegunungan & gunung berapi (lembah, pinus, jalan setapak)',
  kota: 'Kota (gedung bertingkat, jalan raya, lampu jalan)',
  sawah: 'Sawah (padi, pematang, saung, orang-orangan sawah)',
  sungai: 'Sungai & air terjun (tebing, batu kali)',
  pasar: 'Pasar (lapak buah, lampion)',
  rumah: 'Dalam rumah (jendela, pintu, meja, pelita)',
  kuburan: 'Kuburan (nisan, pohon kamboja, kabut)',
  gurun: 'Gurun pasir (bukit pasir, kurma, tenda)',
  salju: 'Salju (gunung putih, pinus bersalju, butiran salju)',
  'kota-arab': 'Kota Arab kuno (rumah tanah liat, kurma, sumur, gentong)',
  kabah: "Ka'bah di lembah Makkah (dikelilingi rumah tanah & bukit cadas)",
  'istana-arab': 'Balairung raja Arab kuno (pilar batu, tirai, anglo api, berhala)',
  perkemahan: 'Perkemahan (tenda kanvas, api unggun, tali jemuran, hutan pinus)',
  'kemah-gurun': 'Kemah gurun / Badui (kemah bulu hitam, permadani, unta, api unggun)',
  'negeri-saba': "Negeri Saba (Yaman kuno: bendungan Ma'rib, kebun bertingkat, rumah menara, kuil matahari)",
  'istana-saba': 'Istana Ratu Balqis (balairung marmer zamrud & emas, jendela matahari, bertabur berlian)',
  'istana-kaca': 'Istana kaca Nabi Sulaiman (lantai kaca bening, di bawahnya sungai mengalir & ikan berenang)',
  'masjid-jauh': 'Masjid dari kejauhan (kubah & menara di atas bukit, kampung, jalan setapak menuju masjid)',
  'masjid-dekat': 'Masjid dari dekat (fasad, gerbang, kubah besar & dua menara, pelataran marmer, tempat wudu, beduk)',
  'masjid-dalam': 'Di dalam masjid (ruang salat: mihrab, mimbar, tiang & lengkung, lampu gantung, karpet bershaf)',
  laut: 'Laut lepas / tengah samudra (gelombang bergulung, lebih tinggi saat badai)',
  langit: 'Di atas awan / langit (lautan awan, awan melintas — untuk adegan terbang)',
};
const NAMA_WAKTU: Record<string, string> = {pagi: '🌅 Pagi', siang: '☀️ Siang', sore: '🌇 Sore', senja: '🌆 Senja (matahari terbenam)', malam: '🌙 Malam'};
const NAMA_CUACA: Record<string, string> = {cerah: '☀️ Cerah', terik: '🔥 Terik / panas menyengat', berawan: '⛅ Berawan', mendung: '☁️ Mendung', gerimis: '🌦 Gerimis', hujan: '🌧 Hujan', badai: '⛈ Badai petir', kabut: '🌫 Berkabut'};
const NAMA_ARKETIPE: Record<string, string> = {
  roh: 'Roh / hantu — tampil tembus cahaya',
  penjahat: 'Penjahat — topeng/ikat kepala gelap',
  ratu: 'Ratu — mahkota, kain panjang, kalung emas',
  raja: 'Raja — mahkota, kain, kalung emas',
  putri: 'Putri — rambut sanggul, selendang',
  pangeran: 'Pangeran — mahkota kecil/blangkon',
  patih: 'Patih / bangsawan — blangkon (zirah bila prajurit)',
  prajurit: 'Prajurit — helm & zirah, senjata adat',
  pendekar: 'Pendekar — ikat kepala, senjata',
  ulama: 'Ulama — sorban/peci & jubah',
  pertapa: 'Pertapa / resi — jubah, berjenggot',
  nelayan: 'Nelayan — caping',
  petani: 'Petani / rakyat miskin — caping, baju bertambal',
  saudagar: 'Saudagar — peci, baju mewah, kalung',
};

// ───────── isi ─────────
const latarKartu = LATAR.map((j) => {
  const pola = POLA_LATAR.find(([l]) => l === j)?.[1];
  return `<div class="kartu cari"><img loading="lazy" src="${dataUri(svgLatar(j, 'siang'))}" alt="${j}"><div><h4>${esc(NAMA_LATAR[j] ?? j)}</h4><code>${j}</code><p>Kata kunci di naskah:</p>${pola ? chip(kata(pola)) : '<em>(dipakai bila tidak ada petunjuk tempat lain)</em>'}</div></div>`;
}).join('\n');

const waktuBaris = POLA_WAKTU.map(([w, re]) => `<tr class="cari"><td>${NAMA_WAKTU[w]}</td><td>${chip(kata(re))}</td></tr>`).join('\n');
const cuacaBaris = CUACA.map((c) => {
  const re = POLA_CUACA.find(([x]) => x === c)?.[1];
  return `<tr class="cari"><td>${NAMA_CUACA[c]}</td><td>${re ? chip(kata(re)) : '—'}</td></tr>`;
}).join('\n');

const adatKartu = ADAT.map((a) => {
  const senjata = a.senjata
    .map((id) => SENJATA_PER_ID[id])
    .filter(Boolean)
    .map((s) => `<figure><img loading="lazy" src="${dataUri(svgSenjata(s.id))}" alt="${s.id}"><figcaption><b>${esc(s.nama)}</b><br><code>${s.id}</code></figcaption></figure>`)
    .join('');
  const musik = GAYA_MUSIK.filter((m) => m.adat === a.id).map((m) => m.nama);
  return `<div class="adat cari"><h4>${esc(a.nama)} <small>${esc(a.daerah)}</small></h4><p>Dikenali dari kata: ${chip(kata(a.kunci))}</p><div class="senjata">${senjata}</div>${musik.length ? `<p>🎵 Musik suku: ${chip(musik)}</p>` : ''}</div>`;
}).join('\n');

const senjataBaris = SENJATA.map((s) => `<tr class="cari"><td><img loading="lazy" class="mini" src="${dataUri(svgSenjata(s.id))}" alt=""></td><td><b>${esc(s.nama)}</b><br><code>${s.id}</code></td><td>${esc(s.keterangan)}</td><td>${esc(ADAT.filter((a) => a.senjata.includes(s.id)).map((a) => a.nama).join(', ') || 'Nusantara')}</td></tr>`).join('\n');

const musikBaris = GAYA_MUSIK.map((m) => {
  const kunci = KATA_MUSIK.find(([id]) => id === m.id)?.[1];
  const adat = m.adat ? ADAT.find((a) => a.id === m.adat)?.nama : '';
  return `<tr class="cari"><td><b>${esc(m.nama)}</b><br><code>${m.id}</code></td><td>${m.kelompok === 'suasana' ? 'Suasana' : `Suku · ${esc(adat ?? '')}`}</td><td>${esc(m.deskripsi)}</td><td>${kunci ? chip(kata(kunci)) : m.adat ? `otomatis bila cerita bernuansa ${esc(adat ?? '')}` : '—'}</td></tr>`;
}).join('\n');

// ───────── contoh panggung otomatis (digambar dari kode yang sama dengan video) ─────────
const ADAT_JAWA = ADAT.find((a) => a.id === 'jawa');
const contohDesain: Record<string, DesainKarakter> = Object.fromEntries(
  [
    rancangKarakter('Prabu Hayam Wuruk', 'raja Majapahit', 'contoh-raja', '', ADAT_JAWA),
    rancangKarakter('Gajah Mada', 'mahapatih Majapahit, sumpah palapa', 'contoh-patih', '', ADAT_JAWA),
    rancangKarakter('Raka', 'pemuda desa', 'contoh-raka', '', ADAT_JAWA),
    rancangKarakter('Sunan Kalijaga', 'sunan wali ulama', 'contoh-sunan', '', ADAT_JAWA),
  ].map((d) => [d.id, d]),
);
function svgAdegan(a: Adegan): string {
  const html = renderToStaticMarkup(
    React.createElement(AdeganView, {
      adegan: a,
      info: {id: a.id, mulaiFrame: 0, durasiFrame: 90, offsetAudioFrame: 0, amplitudo: [], kata: [], sfx: []},
      desain: contohDesain,
      preset: PRESET.kultivasi ?? Object.values(PRESET)[0],
      f: 45,
      fps: 30,
      denganTransisi: false,
    }),
  );
  const m = /<svg[\s\S]*<\/svg>/.exec(html);
  return (m?.[0] ?? '<svg/>').replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replace(/ width="100%" height="100%"/, '');
}
const contohA = (id: string, narasi: string, latar: Adegan['latar'], waktu: Adegan['waktu'], karakter: Adegan['karakter']): Adegan => ({id, narasi, latar, waktu, karakter, pembicara: 'narator', kamera: {gerak: 'diam'}, transisi: 'potong', partikel: 'tidak-ada'});
const CONTOH_PANGGUNG: Adegan[] = [
  contohA('p1', 'Di istana, Prabu Hayam Wuruk bertahta di hadapan para menteri.', 'istana', 'siang', [{id: 'contoh-raja', x: 0.5, ekspresi: 'netral', aksi: 'bicara'}]),
  contohA('p2', 'Pasukan Majapahit menyerbu ke medan tempur.', 'padang', 'sore', [{id: 'contoh-patih', x: 0.5, ekspresi: 'marah', aksi: 'siaga', memegang: 'keris'}]),
  contohA('p3', 'Pasar pagi itu ramai sekali.', 'pasar', 'pagi', [{id: 'contoh-raka', x: 0.5, ekspresi: 'senang', aksi: 'diam'}]),
  contohA('p4', 'Para santri mengaji bersama Sunan Kalijaga.', 'desa', 'senja', [{id: 'contoh-sunan', x: 0.5, ekspresi: 'senang', aksi: 'bicara'}]),
];
const panggungKartu = CONTOH_PANGGUNG.map(
  (a) => `<figure class="panggung cari"><img loading="lazy" src="${dataUri(svgAdegan(a))}" alt=""><figcaption>“${esc(a.narasi)}”<br><b>→ ${esc(ringkasFiguran(pilihFiguran(a, contohDesain)))}</b></figcaption></figure>`,
).join('\n');
const KATA_FIGURAN: Record<string, string> = {
  pengawal: 'otomatis di istana; atau kata: pengawal, penjaga, hulubalang, bhayangkara, prajurit, dikawal',
  dayang: 'raja/ratu/putri di istana; atau kata: dayang, pelayan, abdi dalem, emban, inang',
  pasukan: 'perang, pertempuran, pasukan, bala tentara, menyerbu, laskar, armada, menaklukkan, medan tempur',
  pejabat: 'sidang, para menteri/pejabat/bangsawan, menghadap, paseban, balairung, penobatan, sumpah',
  warga: 'warga, penduduk, rakyat, orang-orang, kerumunan, ramai, berkumpul, gotong royong; otomatis di kota & pasar',
  pedagang: 'otomatis di pasar; atau kata: pedagang, berdagang, dagangan, pembeli',
  petani: 'otomatis di sawah (siang); atau kata: petani, menanam, panen, membajak, ladang',
  santri: 'santri, para murid, jamaah, pengajian, pesantren, mengaji, berguru',
  penonton: 'penonton, bersorak, menyaksikan, sayembara, pertunjukan, arena, gelanggang',
  perkemah: 'otomatis di latar perkemahan & kemah gurun (duduk bersila di depan kemah / mengelilingi api unggun); atau kata: berkemah, di depan tenda, mengelilingi api unggun',
  penyulut: 'otomatis bila adegan menyebut menyalakan/memperbesar api, kayu bakar, atau api untuk membakar (kisah Nabi Ibrahim)',
};
const figuranBaris = PERAN_FIGURAN.map((p) => `<tr class="cari"><td><b>${esc(NAMA_FIGURAN[p])}</b><br><code>${p}</code> · ${JUMLAH_BAWAAN[p]} orang</td><td>${esc(KATA_FIGURAN[p])}</td></tr>`).join('\n');

// ── Profesi, alat kerja & kendaraan ──
const acak = (n: number) => () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
const profesiKartu = PROFESI.map((pr, i) => {
  const cewek = i % 3 === 2;
  const d = rancangKarakter(cewek ? 'Sari' : 'Andi', cewek ? 'perempuan muda' : 'lelaki muda', `contoh-${pr.id}`);
  terapkanProfesi(d, pr, {perempuan: cewek, tua: false, anak: /pelajar/.test(pr.id), r: acak(i + 7), teks: pr.nama});
  return `<div class="kartu cari"><img loading="lazy" src="${dataUri(svgTokohKerja(d))}" alt=""><div><h4>${esc(pr.nama)} <small>${esc(pr.kelompok)}</small></h4><p>${esc(pr.busana)}</p>${chip(kata(pr.kunci).slice(0, 10))}</div></div>`;
}).join('\n');
const contohTukang = rancangKarakter('Andi', 'lelaki muda', 'contoh-alat');

// ── Kisah para nabi & Arab kuno ──
const tokohArab: Array<[string, string, string]> = [
  ['Raja Namrud', 'raja penyembah berhala', 'Raja penyembah berhala: bisht berlis emas, sorban raja bertahta permata, kalung emas, pedang di pinggang'],
  ['Abu Lahab', 'pembesar Quraisy, saudagar kaya', 'Pembesar Quraisy: bisht di atas gamis, sorban, jenggot lebat'],
  ['Prajurit Quraisy', 'prajurit', 'Prajurit: keffiyeh/imamah, zirah atau gamis, pedang Arab di pinggang, tombak'],
  ['Pemuda Quraisy', 'pemuda', 'Warga lelaki: gamis, keffiyeh dengan igal'],
  ['Kakek Badui', 'kakek tua', 'Orang tua: gamis, imamah berekor, jenggot panjang'],
  ['Gadis Makkah', 'gadis', 'Perempuan: abaya & cadar'],
  ['Hindun', 'istri pembesar Quraisy, ratu', 'Bangsawan perempuan: abaya berlis emas, kerudung, kalung'],
  ['Perampok Gurun', 'perampok', 'Penjahat: keffiyeh gelap menutup wajah, khanjar di pinggang'],
];
const kartuArab = tokohArab
  .map(([n, p, ket]) => {
    const d = rancangKarakter(n, p, `contoh-arab-${n}`, '', ADAT_PER_ID.arab);
    return `<div class="kartu cari"><img loading="lazy" src="${dataUri(svgKarakter(d))}" alt=""><div><h4>${esc(n)}</h4><p>${esc(ket)}</p></div></div>`;
  })
  .join('\n');
const nurContoh = rancangKarakter('Nabi Ibrahim', 'nabi', 'contoh-nabi');
const latarArabKartu = (['kota-arab', 'kabah', 'istana-arab'] as const)
  .map((j) => `<div class="kartu cari"><img loading="lazy" src="${dataUri(svgLatar(j, j === 'istana-arab' ? 'malam' : 'sore'))}" alt=""><div><h4>${esc(NAMA_LATAR[j])}</h4><code>${j}</code></div></div>`)
  .join('\n');
const rambutKartu = ([['gondrong', 'tipis', 'tebal'], ['keriting', 'lebat', 'tebal'], ['kuncir', 'runcing', 'melintang'], ['ikal', 'tidak', 'tidak'], ['kepang-dua', 'tidak', 'tidak'], ['cepak', 'pendek', 'tipis']] as const)
  .map(([g, j, k], i) => {
    const d = rancangKarakter(i >= 3 && i < 5 ? 'Sari' : 'Andi', i >= 3 && i < 5 ? 'perempuan muda' : 'lelaki dewasa', `contoh-rambut-${g}`);
    Object.assign(d, {gayaRambut: g, jenggot: j, kumis: k, tutupKepala: undefined, ikatKepala: undefined});
    return `<div class="kartu cari"><img loading="lazy" src="${dataUri(svgKarakter(d))}" alt=""><div><h4>Rambut ${g}</h4><p>jenggot ${j} · kumis ${k}</p></div></div>`;
  })
  .join('\n');
const alatBaris = ALAT.map((a) => `<tr class="cari"><td><img loading="lazy" style="width:96px;height:92px" src="${dataUri(svgAlat(contohTukang, a.id))}" alt=""></td><td><b>${esc(a.nama)}</b><br><code>${a.id}</code><br><small>${esc(a.kelompok)}</small></td><td>${chip(kata(a.kunci))}</td><td>${a.kerja ? chip(kata(a.kerja)) : '—'}</td></tr>`).join('\n');
const NAMA_JENIS = {darat: '🚗 Darat', air: '⛵ Air', udara: '✈️ Udara', hewan: '🐎 Tunggangan hewan', dongeng: '🐉 Dongeng'} as const;
const contohPenumpang = rancangKarakter('Raka', 'pemuda desa', 'contoh-penumpang');
const kendaraanKartu = (Object.keys(NAMA_JENIS) as Array<keyof typeof NAMA_JENIS>).map((j) =>
  `<h3>${NAMA_JENIS[j]}</h3><div class="kendaraan">${KENDARAAN.filter((k) => k.jenis === j).map((k) => `<figure class="cari"><img loading="lazy" src="${dataUri(svgKendaraan(k.id, contohPenumpang))}" alt=""><figcaption><b>${esc(k.nama)}</b> <code>${k.id}</code><br>${chip(kata(new RegExp(k.kata)).slice(0, 6))}</figcaption></figure>`).join('')}</div>`,
).join('\n');

const tokohBaris = POLA.map(([a, re]) => `<tr class="cari"><td><b>${esc(NAMA_ARKETIPE[a] ?? a)}</b></td><td>${chip(kata(re))}</td></tr>`).join('\n');
const presetBaris = Object.values(PRESET).map((p) => `<tr class="cari"><td><b>${esc(p.nama)}</b><br><code>${p.id}</code></td><td>${esc(p.deskripsi)}</td></tr>`).join('\n');

const tanggal = new Date().toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'});

const html = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Panduan Lengkap KAMAR EDITOR</title>
<style>
:root{--bg:#14111c;--kartu:#1e1a29;--garis:#2f2a3d;--teks:#ece8f4;--redup:#a89fbc;--emas:#f5a83b;--hijau:#5fd08a}
*{box-sizing:border-box}body{margin:0;font:15px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--teks)}
header{position:sticky;top:0;z-index:5;background:#0f0c16ee;backdrop-filter:blur(6px);border-bottom:1px solid var(--garis);padding:10px 20px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
header h1{font-size:18px;margin:0;letter-spacing:.08em}header h1 b{color:var(--emas)}
#cari{flex:1;min-width:220px;padding:9px 14px;border-radius:10px;border:1px solid var(--garis);background:#1a1624;color:var(--teks);font-size:15px}
#jumlah{color:var(--redup);font-size:13px}
.tata{display:grid;grid-template-columns:230px 1fr;gap:24px;max-width:1300px;margin:0 auto;padding:20px}
nav{position:sticky;top:70px;align-self:start;font-size:14px}nav a{display:block;color:var(--redup);text-decoration:none;padding:4px 8px;border-radius:6px}nav a:hover{background:var(--kartu);color:var(--teks)}
@media(max-width:900px){.tata{grid-template-columns:1fr}nav{position:static;display:flex;flex-wrap:wrap;gap:4px}}
section{background:var(--kartu);border:1px solid var(--garis);border-radius:14px;padding:18px 22px;margin-bottom:22px}
h2{margin:0 0 10px;font-size:21px}h3{margin:18px 0 6px;color:var(--emas)}h4{margin:0 0 4px}h4 small{color:var(--redup);font-weight:normal}
a{color:var(--emas)}
code{background:#2a2438;padding:1px 6px;border-radius:5px;font-size:12.5px;color:#ffd38a}
.chip{display:inline-block;background:#2b2540;border:1px solid #3b3354;border-radius:999px;padding:1px 9px;margin:2px 1px;font-size:12.5px}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid var(--garis);padding:7px 8px;text-align:left;vertical-align:top}th{color:var(--redup);font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.kartu{display:flex;gap:12px;background:#17131f;border:1px solid var(--garis);border-radius:12px;padding:10px}.kartu img{width:96px;height:170px;border-radius:8px;object-fit:cover;flex:none}
.kartu p{margin:6px 0 2px;color:var(--redup);font-size:13px}
.adat{background:#17131f;border:1px solid var(--garis);border-radius:12px;padding:12px;margin-bottom:10px}.adat p{margin:6px 0}
.panggungan{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.panggung{margin:0;background:#17131f;border:1px solid var(--garis);border-radius:12px;padding:8px;font-size:13px;color:var(--redup)}.panggung img{width:100%;border-radius:8px;display:block;margin-bottom:6px}.panggung b{color:var(--emas)}
.kendaraan{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.kendaraan figure{margin:0;background:#17131f;border:1px solid var(--garis);border-radius:12px;padding:6px;font-size:12.5px}.kendaraan img{width:100%;border-radius:8px;display:block}
.senjata{display:flex;flex-wrap:wrap;gap:8px}.senjata figure{margin:0;width:120px;text-align:center;font-size:12.5px;background:#1f1a2b;border-radius:10px;padding:6px}.senjata img{width:100px;height:100px}
img.mini{width:56px;height:56px}
ol li,ul li{margin:4px 0}.tip{border-left:4px solid var(--hijau);background:#17261e;padding:10px 14px;border-radius:8px;margin:10px 0}
.awas{border-left:4px solid var(--emas);background:#2a2214;padding:10px 14px;border-radius:8px;margin:10px 0}
.contoh{background:#0f0c16;border:1px solid var(--garis);border-radius:10px;padding:10px 14px;font-family:ui-monospace,Consolas,monospace;font-size:13.5px;white-space:pre-wrap}
.sembunyi{display:none!important}mark{background:#f5a83b55;color:inherit}
footer{color:var(--redup);text-align:center;font-size:13px;padding:20px}
</style></head><body>
<header><h1>📖 PANDUAN <b>KAMAR EDITOR</b></h1><input id="cari" type="search" placeholder="Cari apa saja… misal: hujan, keris, Aceh, kota, render lambat, 401" autofocus><span id="jumlah"></span></header>
<div class="tata">
<nav>
<a href="#mulai">🚀 Mulai cepat</a><a href="#update">🔄 Update tanpa kehilangan proyek</a><a href="#naskah">✍️ Menulis naskah yang "dimengerti"</a>
<a href="#gemini">✨ Naskah dari Gemini</a><a href="#emosi">🎭 Emosi & suara tokoh</a><a href="#hapus">🗑 Pindah & hapus video</a>
<a href="#latar">🏞 Latar (${LATAR.length})</a><a href="#waktu">🌦 Waktu & cuaca</a><a href="#tokoh">🎭 Tokoh & pakaian</a><a href="#panggung">👑 Panggung: figuran & singgasana</a><a href="#profesi">👷 Profesi & seragam (${PROFESI.length})</a><a href="#alat">🛠 Alat kerja (${ALAT.length})</a><a href="#kendaraan">🚗 Kendaraan & tunggangan (${KENDARAAN.length})</a><a href="#nabi">🕌 Kisah nabi & Arab kuno</a><a href="#adat">⚔️ Budaya & senjata adat</a>
<a href="#senjata">🗡 Semua senjata (${SENJATA.length})</a><a href="#musik">🎵 Musik (${GAYA_MUSIK.length})</a><a href="#gaya">🎨 Gaya video</a><a href="#dashboard">🖥 Tombol di dashboard</a>
<a href="#pilihan">🎬 Pilihan adegan</a><a href="#masalah">🛠 Masalah & solusi</a><a href="#folder">📁 Letak file</a>
</nav>
<main>

<section id="mulai" class="cari"><h2>🚀 Mulai cepat</h2>
<ol>
<li><b>Isi kunci sekali saja.</b> Buka file <code>.env</code> di folder KAMAR EDITOR (pakai Notepad), isi <code>ELEVENLABS_API_KEY=</code> dengan key dari elevenlabs.io → Profile → API Keys. <i>Disarankan (gratis):</i> <code>GEMINI_API_KEY=</code> dari aistudio.google.com/apikey agar naskah ditulis Gemini (lihat <a href="#gemini">Naskah dari Gemini</a>). <i>Opsional:</i> <code>ANTHROPIC_API_KEY=</code> untuk Claude. Jangan pernah membagikan isi .env.</li>
<li><b>Klik dua kali <code>MULAI.bat</code>.</b> Pertama kali agak lama (mengunduh semua yang dibutuhkan ke dalam folder ini). Browser terbuka di <code>http://localhost:3000</code>. Jangan tutup jendela hitamnya selama memakai aplikasi.</li>
<li><b>Paling cepat — cukup ketik judul:</b> <b>＋ Buat Video Baru</b> → ketik judul (mis. <i>Polisi Jujur dan Ojol Misterius</i>) → <b>🎬 Jalankan Pipeline</b>. Naskah, tokoh berpakaian sesuai peran, suara tiap tokoh, emosi & mimik wajah, musik, dan <b>hook 3 detik pertama</b> (teks besar + kilat + hentakan suara) dibuat otomatis. Teks hook bisa diubah di tab <b>Subtitle & Gaya → Hook pembuka</b>.</li>
<li><b>Atau tulis cerita sendiri:</b> klik <b>📝 Penulis Naskah</b> → tulis ide (atau klik <b>Cari Inspirasi Otomatis</b>) → pilih durasi → buat → periksa/ubah baris → <b>Kirim ke Studio Video</b>.</li>
<li><b>Periksa video:</b> di <b>🎬 Studio Video</b>, putar pratinjau. Ubah adegan yang kurang pas di tab <b>Adegan</b>.</li>
<li><b>Render:</b> tab <b>Render</b> → <b>⚡ Render Cepat</b> untuk cek alur, lalu <b>Render Video</b> untuk hasil akhir. File MP4 ada di <code>proyek\\&lt;nama&gt;\\render\\</code> (tombol <b>Buka Folder Hasil</b>).</li>
</ol>
<div class="tip">💡 Semua serba otomatis: tokoh, pakaian, latar, waktu, cuaca, senjata adat, dan musik dipilih dari isi naskah. Anda cukup menulis cerita yang jelas (lihat bagian <a href="#naskah">Menulis naskah</a>).</div>
</section>

<section id="update" class="cari"><h2>🔄 Update tanpa kehilangan proyek</h2>
<ul>
<li><b>Cara termudah:</b> klik dua kali <code>PERBARUI.bat</code>. Aplikasi mengunduh versi terbaru dan hanya mengganti file aplikasi.</li>
<li><b>Cara manual:</b> unduh <code>KAMAR_EDITOR_UPDATE.zip</code>, ekstrak, buka folder <code>KAMAR_EDITOR_UPDATE</code>, Ctrl+A → Ctrl+C, buka folder KAMAR EDITOR Anda → Ctrl+V → pilih <b>"Ganti file dalam tujuan"</b>.</li>
<li><b>Yang TIDAK pernah disentuh update:</b> <code>.env</code>, <code>proyek\\</code>, <code>naskah\\</code>, <code>cache\\</code>, <code>alat\\</code>, <code>log\\</code>, dan karakter buatan Anda.</li>
</ul>
<div class="tip">✅ Figuran, singgasana & posisi duduk (lihat <a href="#panggung">Panggung otomatis</a>) langsung berlaku untuk proyek lama — cukup buka & render ulang.</div>
<div class="awas">⚠ Latar lama tidak berubah sendiri setelah update. Buka proyeknya lalu klik <b>🎨 Latar otomatis</b> (di atas timeline) untuk menerapkan latar, waktu & cuaca baru, lalu render ulang. Untuk tokoh/senjata/musik baru, kirim ulang naskahnya dari Penulis Naskah.</div>
</section>

<section id="naskah" class="cari"><h2>✍️ Menulis naskah yang "dimengerti" aplikasi</h2>
<p>Aplikasi membaca <b>setiap kalimat</b> naskah. Semakin jelas kalimatnya menyebut <b>tempat · waktu · cuaca · tokoh · senjata</b>, semakin tepat videonya. Yang tidak disebut akan meneruskan adegan sebelumnya.</p>
<div class="contoh">1. Pagi itu, di desa kecil yang damai, Raka bangun dengan semangat.          → desa · pagi
2. Menjelang sore, awan gelap berkumpul di atas sawah.                       → sawah · sore · mendung
3. Lalu hujan turun deras mengguyur kampung.                                  → desa · hujan (terus turun)
4. Petir menyambar ketika Raka menghunus kerisnya di tengah malam.           → badai · malam · Raka memegang keris
5. Ia berlindung di dalam kamar, menatap badai dari jendela.                 → rumah · badai terlihat di jendela
6. Keesokan harinya, kabut tebal menyelimuti pegunungan.                      → pegunungan · pagi · kabut
7. Hujan reda. Di pasar, para pedagang kembali membuka lapak.                → pasar · cerah</div>
<h3>Tips agar hasilnya pas</h3>
<ul>
<li><b>Sebut tempat</b> dengan kata dari <a href="#latar">kamus latar</a> (pasar, istana, hutan, sungai, kamar, kuburan, kota…).</li>
<li><b>Sebut waktu/cuaca</b> kalau penting: "malam itu", "menjelang sore", "hujan deras", "kabut tebal", "matahari terik".</li>
<li><b>Sebut budaya/daerah sekali</b> (Majapahit, Aceh, Dayak, Minang…) → pakaian, senjata adat, dan musik suku ikut menyesuaikan.</li>
<li><b>Sebut gelar/peran tokoh</b> (Raja, Patih, Prajurit, Ulama, Nelayan, Teuku…) → penampilannya otomatis ditiru.</li>
<li><b>Sebut senjatanya</b> ("menghunus rencong", "mengangkat mandau") → tokoh memegang senjata itu.</li>
<li>Dialog tokoh: pilih pembicara di Penulis Naskah agar suara tokoh berbeda dari narator.</li>
</ul>
</section>

<section id="gemini" class="cari"><h2>✨ Naskah dari Google Gemini</h2>
<p>Ada dua cara, keduanya gratis:</p>
<ol>
<li><b>Tanpa kunci (gemini.google.com):</b> Penulis Naskah → <b>Naskah Baru → 📋 Tempel naskah</b> → isi ide &amp; durasi → <b>📋 Salin prompt untuk Gemini</b> → buka <a href="https://gemini.google.com/app">gemini.google.com</a>, tempel (Ctrl+V) &amp; kirim → salin seluruh jawaban Gemini ke kotak <i>Teks naskah</i> → <b>Buat dari Teks</b>.</li>
<li><b>Otomatis (kunci gratis):</b> buka <a href="https://aistudio.google.com/apikey">aistudio.google.com/apikey</a> → <i>Create API key</i> → klik ikon salin → tambahkan baris <code>GEMINI_API_KEY=</code> lalu tempel kuncinya <b>apa adanya</b> tepat setelah tanda <code>=</code> (jangan ditambah huruf apa pun, tanpa spasi/tanda kutip) di file <code>.env</code>. Chip di atas dashboard berubah menjadi <b>Gemini · aktif</b>. Semua tombol ✨ tulis, 🔎 cari inspirasi (pencarian Google), perpanjang/persingkat, dan arahan visual memakai Gemini.</li>
</ol>
<p>Format yang dibaca Kamar Editor:</p>
<div class="contoh"># Pangeran yang Terusir

## Tokoh
- **Pangeran Arya** — pangeran muda. Pakaian: jubah biru tua bersulam emas, celana putih. Aksesoris: mahkota emas, keris. Suara: muda, tegas.
- **Mbah Sura** — dukun jahat. Pakaian: baju hitam lusuh, sarung cokelat. Aksesoris: ikat kepala merah. Ciri: jenggot panjang, rambut beruban. Suara: serak, tua, licik.

## Naskah
1. [istana · malam · hujan] (misterius) Malam itu, petir menyambar menara istana...
2. RATU KENCANA (menangis): Arya... jangan pergi, Nak!
3. MBAH SURA (tertawa): Hahaha! Pangeran kecil tersesat rupanya!</div>
<table>
<tr class="cari"><td><b>Pakaian</b></td><td>warna + jenis: jubah, gamis, kebaya, kemben, beskap, surjan, batik, sarung, jarik, zirah/baju besi, baju, kemeja, celana, sabuk, sepatu. "bersulam emas" → hiasan baju. "lusuh/bertambal" → baju bertambal.</td></tr>
<tr class="cari"><td><b>Aksesoris</b></td><td>mahkota, blangkon, caping, peci/kopiah, sorban, helm, kerudung/jilbab, ikat kepala/udeng, kalung/mutiara, selendang, topeng/cadar, jubah kebesaran, senjata adat (keris, kujang, rencong, mandau, tombak…).</td></tr>
<tr class="cari"><td><b>Ciri</b></td><td>rambut (panjang, sanggul, kepang, diikat, pendek, botak, beruban, warna), jenggot/kumis/brewok, kulit (sawo matang, langsat, gelap), bertubuh besar/kecil, tembus pandang (arwah).</td></tr>
<tr class="cari"><td><b>Warna</b></td><td>merah, merah marun, merah muda, jingga, kuning, emas, hijau (tua/muda), tosca, biru (tua/muda/dongker), nila, ungu, cokelat (tua/muda), krem, gading, putih, hitam, abu-abu, perak.</td></tr>
</table>
<div class="tip">Busana yang ditulis di naskah dipakai di video itu. Tokoh yang sudah ada di Pustaka tidak ditimpa — busana khususnya disimpan di folder proyek.</div>
</section>

<section id="emosi" class="cari"><h2>🎭 Emosi & suara tiap tokoh</h2>
<p>Tulis emosi di depan kalimat — <code>RAKA (marah): …</code> atau <code>(berbisik) …</code> — atau pilih di Penulis Naskah (kolom 😐 di tiap baris) / tab Adegan → <i>Emosi / cara bicara</i>. Emosi mengubah <b>nada suara ElevenLabs</b> dan <b>ekspresi wajah</b> pembicara.</p>
<table><tr><th>Emosi</th><th>Wajah</th><th>Nada suara</th></tr>
${Object.entries(EMOSI).map(([k, e]) => `<tr class="cari"><td><b>${e.label}</b> <code>${k}</code></td><td>${e.ekspresi}</td><td>${e.stability < 0.35 ? 'sangat ekspresif' : e.stability < 0.5 ? 'ekspresif' : 'tenang & stabil'}, ${e.speed > 1.02 ? 'lebih cepat' : e.speed < 0.97 ? 'lebih pelan' : 'kecepatan biasa'}</td></tr>`).join('')}
</table>
<h3>Suara tokoh otomatis</h3>
<p>Setiap tokoh yang berdialog otomatis mendapat <b>voice ElevenLabs sendiri</b> (berbeda dari narator dan dari tokoh lain) yang cocok dengan profilnya: laki-laki/perempuan, muda/dewasa/tua, dan kata di <code>Suara: …</code> (berat, lembut, serak, tegas, hangat, ceria, licik…). Pilihan disimpan di desain tokoh, jadi suaranya sama di video berikutnya. Ganti kapan saja di tab Pustaka (voice bawaan tokoh) atau tab Adegan (voice khusus satu adegan).</p>
<div class="awas">Tokoh yang dialognya sudah punya suara tidak diganti otomatis, supaya kredit ElevenLabs tidak terpakai ulang.</div>
</section>

<section id="hapus" class="cari"><h2>🗑 Memindahkan adegan & menghapus video</h2>
<ul>
<li><b>Pindah adegan:</b> seret klip di timeline ke posisi mana pun, atau pilih <b>↔ Pindah ke…</b> di atas timeline. Suara, tokoh, dan efeknya ikut pindah. Di Penulis Naskah, tiap baris punya pilihan <b>↔</b>.</li>
<li><b>Hapus video:</b> arahkan mouse ke proyek di panel kiri → <b>🗑</b>, atau tab Render → <i>Hapus video ini</i>. Yang dihapus <b>hanya file video (MP4)</b>.</li>
<li><b>Data tetap aman:</b> naskah (<code>naskah\\</code>), tokoh beserta pakaian & aksesorisnya (<code>pustaka\\karakter</code>), suara narator & tokoh, SFX, musik, subtitle, dan storyboard dipindah ke <b>📦 Arsip data</b> (<code>KAMAR_EDITOR\\arsip\\</code>).</li>
<li><b>↩ Pulihkan</b> di 📦 Arsip data menjadikannya proyek lagi — tinggal render, tanpa membuat suara ulang.</li>
<li><b>Hapus file video</b> (tab Render) menghapus MP4 saja; proyek tetap di daftar.</li>
</ul>
</section>

<section id="latar"><h2>🏞 Latar (${LATAR.length} tempat × 5 waktu × 8 cuaca)</h2>
<p>Latar dipilih dari kata pertama yang cocok di kalimat (urutan di bawah = urutan prioritas). Bisa diganti manual di tab <b>Adegan → Latar</b>.</p>
<div class="grid">${latarKartu}</div></section>

<section id="waktu"><h2>🌦 Waktu & cuaca</h2>
<h3>Waktu</h3><table><tr><th>Waktu</th><th>Kata kunci</th></tr>${waktuBaris}</table>
<h3>Cuaca / keadaan</h3><table><tr><th>Cuaca</th><th>Kata kunci</th></tr>${cuacaBaris}</table>
<div class="tip">💡 Hujan/mendung <b>bertahan</b> ke adegan berikutnya sampai naskah menyebut "hujan reda"/"langit cerah" atau tempat berganti. Dari dalam rumah, hujan & badai terlihat di jendela. Atur manual di tab <b>Adegan → Waktu</b> dan <b>Cuaca / keadaan</b>.</div>
</section>

<section id="tokoh"><h2>🎭 Tokoh & pakaian otomatis</h2>
<p>Tokoh dicari dari naskah (termasuk yang hanya disebut narator), lalu penampilannya ditiru dari perannya. Tokoh yang sama selalu tampil sama di video berikutnya. Ubah warna/pakaian di tab <b>Pustaka</b>.</p>
<table><tr><th>Peran → penampilan</th><th>Dikenali dari kata</th></tr>${tokohBaris}</table>
<p>Perempuan dikenali dari kata seperti ibu, putri, ratu, nyai, cut, dewi, atau akhiran nama (‑wati, ‑sari, ‑ningsih…). Tokoh tua dari kakek, nenek, resi, empu, mbah. Budaya cerita (lihat bawah) menentukan tutup kepala adat: iket Sunda, udeng Bali, peci Melayu/Aceh, ikat merah Dayak, dll.</p>
</section>

<section id="panggung" class="cari"><h2>👑 Panggung otomatis: figuran, singgasana & posisi duduk</h2>
<p>Setiap render, sutradara membaca narasi tiap adegan lalu <b>mengisi panggung</b>: raja/ratu di istana duduk di <b>singgasana emas</b> lengkap dengan payung kebesaran, kipas bulu merak & karpet merah, dijaga <b>pengawal bertombak</b> dan ditemani <b>dayang</b>; para menteri duduk bersila menghadap. Adegan perang diisi barisan <b>pasukan</b>, pasar diisi <b>pedagang & warga</b>, dst. Raja & pangeran memakai <b>jubah kebesaran</b>. Busana & senjata figuran ikut budaya cerita (Jawa, Aceh, Dayak, …).</p>
<div class="panggungan">${panggungKartu}</div>
<h3>Pemeran latar (figuran)</h3>
<table><tr><th>Figuran</th><th>Muncul bila…</th></tr>${figuranBaris}</table>
<h3>Posisi duduk</h3>
<table>
<tr class="cari"><td><b>👑 Singgasana</b></td><td>Raja/ratu (atau pangeran/putri bila tak ada raja) yang diam/berbicara di latar istana, atau naskah menyebut: singgasana, takhta, bertahta, bersemayam.</td></tr>
<tr class="cari"><td><b>🪑 Kursi</b></td><td>Kata "duduk" di rumah/istana/kota.</td></tr>
<tr class="cari"><td><b>🧘 Bersila</b></td><td>Kata: bersila, bersimpuh, duduk di lantai/tikar/tanah, lesehan; atau "duduk" di luar ruangan.</td></tr>
</table>
<div class="tip">💡 Adegan yang <b>sepi</b> (kata: sendiri, sendirian, sunyi, termenung, bersembunyi, mimpi) serta gua, kuburan, puncak & salju sengaja <b>tanpa</b> figuran. Hantu/roh juga tidak ditemani figuran.</div>
<div class="tip">✋ Atur manual di tab <b>Adegan → 🎬 Panggung</b>: <i>Otomatis</i> (bawaan), <i>Atur sendiri</i> (geser jumlah tiap figuran), atau <i>Tanpa figuran</i>. Posisi duduk tiap tokoh di <b>Karakter → Posisi tubuh</b>. Proyek lama langsung ikut — cukup render ulang.</div>
</section>

<section id="profesi"><h2>👷 Profesi & seragam (${PROFESI.length})</h2>
<p>Bukan cuma busana kerajaan: tokoh modern otomatis memakai <b>seragam sesuai pekerjaannya</b> — kemeja & dasi kantoran, PNS, loreng TNI, seragam polisi, jas putih dokter, rompi & helm proyek kuli bangunan, caping petani, nelayan, koki, ojol, pilot, astronot, hingga penyihir & bajak laut. Profesi dikenali dari peran tokoh (<i>"Bripka Budi, polisi lalu lintas"</i>) atau dari narasi (<i>"seorang dokter bernama Sari"</i>, <i>"Pak Darto si kuli bangunan"</i>).</p>
<div class="contoh">Pak Darto, seorang kuli bangunan, mengangkat pasir dengan sekop.
Bripka Budi naik motor polisi menuju perempatan.
Dokter Sari bergegas naik ambulans.
Bu guru Ani menulis di papan tulis.</div>
<div class="tip">💡 Pakaian yang ditulis di naskah tetap menang: <i>"memakai jaket kulit hitam dan kacamata"</i>, <i>"berkemeja biru di balik jas putih"</i>, <i>"rompi oranye"</i>, <i>"berdasi merah"</i>, <i>"stetoskop di leher"</i>. Figuran di kota (warga, penonton) juga ikut berpakaian modern, pengawal jadi polisi/satpam dan pasukan jadi TNI.</div>
<div class="grid">${profesiKartu}</div>
<div class="tip">✋ Atur manual di tab <b>Pustaka</b> → karakter: pilih <b>Profesi</b> (langsung mengganti seragam), <b>Alat kerja</b>, <b>Gantungan leher</b>, centang <b>Berkacamata</b>, <b>Berdasi</b>, <b>Garis pemantul</b>.</div>
</section>

<section id="alat"><h2>🛠 Alat kerja (${ALAT.length})</h2>
<p>Tokoh <b>memegang alat yang sedang dipakainya</b>. Cukup sebut alatnya (<i>"membawa cangkul"</i>) atau kata kerjanya (<i>"mencangkul"</i>, <i>"memancing"</i>, <i>"memotret"</i>, <i>"menelepon"</i>). Alat diberikan ke tokoh yang namanya disebut paling dekat sebelum kata itu. Kata umum seperti <i>bekerja / sibuk</i> memberi alat bawaan profesinya (petani → cangkul, nelayan → jala, wartawan → kamera…).</p>
<table><tr><th></th><th>Alat</th><th>Kata benda</th><th>Kata kerja (sedang dipakai)</th></tr>${alatBaris}</table>
<div class="tip">✋ Pilih manual di tab <b>Adegan → Memegang senjata / alat</b> (kelompok 🛠 Alat kerja).</div>
</section>

<section id="kendaraan"><h2>🚗 Kendaraan & tunggangan (${KENDARAAN.length})</h2>
<p>Kendaraan nyata & dongeng. Tulis <i>"naik / menaiki / mengendarai / menunggangi / menumpang / terbang dengan"</i> + kendaraan, atau kata satu seperti <i>bersepeda, berkuda, mendayung</i> → tokoh <b>duduk di atas/di dalamnya</b> dan bergerak. Kendaraan yang hanya disebut (<i>"sebuah truk melintas"</i>, <i>"perahu tertambat di dermaga"</i>) muncul sebagai properti diparkir atau melintas.</p>
<div class="contoh">Raka bersepeda menyusuri desa.
Sang penyihir terbang dengan sapu terbang di atas kota.
Putri naik kereta kencana menuju istana.
Sebuah kapal besar berlayar di kejauhan.</div>
${kendaraanKartu}
<div class="tip">✋ Pilih manual di tab <b>Adegan → Naik kendaraan / tunggangan</b> per tokoh. Kendaraan juga ada di daftar <b>Properti</b>.</div>
</section>

<section id="nabi"><h2>🕌 Kisah para nabi & Arab kuno</h2>
<p>Cerita zaman para nabi dikenali dari kata seperti <i>Makkah, Madinah, Quraisy, jahiliyah, Ka'bah, berhala, Hubal, Namrud, Abrahah, unta, gurun, nabi, rasul</i>. Semua otomatis ikut: latar <b>kota Arab kuno</b> (rumah tanah liat, kurma, sumur), <b>Ka'bah</b> di lembah Makkah, <b>balairung raja Arab</b> (pilar batu, tirai, anglo api, deretan berhala); busana <b>gamis, bisht berlis emas, abaya, cadar, imamah, keffiyeh + igal, sorban raja</b>; <b>pedang Arab (saif) di pinggang</b>, khanjar & tombak; figuran ikut berbusana Arab; musik <b>Gurun Arab (hijaz)</b> atau <b>Renungan Hijaz</b>. Desa → kota Arab, istana → balairung raja Arab, sawah/hutan → gurun.</p>
<div class="awas">🤲 <b>Nabi, rasul & malaikat tidak digambar wujudnya.</b> Tokoh bernama <i>Nabi …, Rasul …, Rasulullah, Malaikat …, Jibril, Mikail</i> (atau berperan "nabi"/"malaikat", atau deskripsinya "tampil sebagai cahaya") muncul sebagai <b>cahaya (nur)</b> yang berdenyut saat berbicara — suaranya tetap terdengar. Sahabat, raja penyembah berhala, dan warga digambar biasa. Bisa juga dicentang manual: Pustaka → karakter → <b>Tampil sebagai cahaya</b>.</div>
<div class="grid"><div class="kartu cari"><img loading="lazy" src="${dataUri(svgKarakter(nurContoh))}" alt="" style="background:#c9b08a"><div><h4>Nabi / rasul / malaikat</h4><p>Tampil sebagai cahaya</p></div></div>${kartuArab}</div>
<div class="grid">${latarArabKartu}</div>
<p><b>Berhala</b> muncul otomatis bila narasi menyebut <i>berhala, patung sesembahan, Hubal, Lata, Uzza, Manat</i>: Hubal/emas → berhala emas, kayu → berhala kayu, "menghancurkan berhala" → berhala batu, selain itu deretan berhala. Pilih manual di tab Adegan → Properti: <code>berhala-batu</code>, <code>berhala-emas</code>, <code>berhala-kayu</code>, <code>deretan-berhala</code>, <code>pohon-kurma</code>.</p>
<div class="contoh">## Tokoh
- **Nabi Ibrahim** — nabi. Tampil sebagai cahaya. Suara: tenang & berwibawa.
- **Raja Namrud** — raja penyembah berhala. Pakaian: jubah luar hitam berlis emas, gamis putih. Aksesoris: sorban raja merah, pedang di pinggang, kalung emas. Ciri: jenggot lebat, kumis melintang, rambut keriting.
- **Sarah** — perempuan beriman. Pakaian: abaya biru tua, kerudung krem.

## Naskah
1. [kota Arab · pagi] (tegang) Siapa yang berani menghancurkan berhala sang raja?
2. [istana raja Arab · siang] Raja Namrud duduk di singgasana, dikelilingi berhala emas.
3. [Ka'bah · senja] Cahaya wahyu turun di lembah Makkah.</div>
<h3>Rambut, jenggot & kumis</h3>
<p>Tulis di deskripsi tokoh: rambut <i>pendek, cepak, gondrong/sebahu, keriting/kribo, ikal/bergelombang, kuncir/ekor kuda, kepang, kepang dua, sanggul, panjang, botak</i>; jenggot <i>tipis, pendek/rapi, lebat/brewok, runcing/kambing, panjang/putih</i>; kumis <i>tipis, tebal, melintang/baplang</i>. Senjata di pinggang: <i>"pedang di pinggang", "keris terselip di pinggang", "menyandang golok"</i>.</p>
<div class="grid">${rambutKartu}</div>
<div class="tip">✋ Atur manual di tab <b>Pustaka</b> → karakter: Gaya rambut, Jenggot, Kumis, Tutup kepala (imamah, keffiyeh, cadar, sorban-raja), Pakaian (gamis, bisht, abaya), <b>Senjata di pinggang</b>, dan <b>Tampil sebagai cahaya</b>.</div>
</section>

<section id="adat"><h2>⚔️ Budaya & senjata adat (${ADAT.length} budaya)</h2>
<p>Budaya cerita dikenali dari kata di judul/naskah. Prajurit membawa tombak/senjata utama, raja & patih membawa senjata pusaka, pendekar & penjahat membawa senjata kedua. Pilih manual di tab <b>Adegan → Memegang senjata</b>.</p>
${adatKartu}</section>

<section id="senjata"><h2>🗡 Semua senjata (${SENJATA.length})</h2><table><tr><th></th><th>Senjata</th><th>Keterangan</th><th>Budaya</th></tr>${senjataBaris}</table></section>

<section id="musik"><h2>🎵 Musik pengiring (${GAYA_MUSIK.length} gaya)</h2>
<p>Semua musik disusun oleh kode — orisinal, bebas royalti, tidak memakai kredit ElevenLabs. <b>Otomatis:</b> cerita horor/perang/tegang dapat musik itu; kalau tidak, cerita bernuansa suku dapat alunan sukunya; selain itu dipilih dari suasana. Ganti di tab <b>Subtitle & Gaya → Musik pengiring</b> (ada ▶ Dengar contoh dan 🎵 Susun ulang). Musik sendiri: taruh file mp3 di <code>proyek\\&lt;nama&gt;\\musik\\</code>.</p>
<table><tr><th>Musik</th><th>Jenis</th><th>Nuansa</th><th>Dipilih otomatis bila ada kata</th></tr>${musikBaris}</table></section>

<section id="gaya" class="cari"><h2>🎨 Gaya video (preset)</h2><table><tr><th>Gaya</th><th>Keterangan</th></tr>${presetBaris}</table></section>

<section id="dashboard" class="cari"><h2>🖥 Tombol di dashboard</h2>
<table>
<tr class="cari"><td><b>🎬 Studio Video / 📝 Penulis Naskah</b></td><td>Pindah antara editor video dan penulis naskah (satu aplikasi).</td></tr>
<tr class="cari"><td><b>＋ Buat Video Baru</b></td><td>Buat video langsung dari satu ide.</td></tr>
<tr class="cari"><td><b>🎨 Latar otomatis</b></td><td>Di atas timeline. Mengatur ulang latar, waktu & cuaca SEMUA adegan dari narasinya (narasi & suara tidak berubah). Pakai untuk proyek lama.</td></tr>
<tr class="cari"><td><b>◀ ▶ / ↔ Pindah ke… / ＋ Adegan / Hapus</b></td><td>Geser, pindahkan ke urutan mana pun (atau seret klipnya), tambah, atau hapus adegan di timeline.</td></tr>
<tr class="cari"><td><b>🗑 (panel kiri) / 📦 Arsip data</b></td><td>Hapus video (MP4) — naskah, tokoh, suara, musik tetap disimpan di Arsip dan bisa dipulihkan.</td></tr>
<tr class="cari"><td><b>📋 Salin prompt untuk Gemini</b></td><td>Naskah Baru → Tempel naskah. Prompt siap tempel ke gemini.google.com; jawabannya ditempel balik.</td></tr>
<tr class="cari"><td><b>Tab Adegan</b></td><td>Narasi, pembicara, voice, latar, waktu, cuaca, kamera, transisi, partikel, <b>🎬 Panggung</b> (figuran otomatis/atur sendiri/tanpa), tokoh (ekspresi, aksi, posisi, posisi tubuh/duduk, senjata).</td></tr>
<tr class="cari"><td><b>Tab Suara</b></td><td>Pilih voice (▶ dengar contoh), setelan suara, perkiraan kredit, <b>Generate Ulang Suara</b>.</td></tr>
<tr class="cari"><td><b>Tab Subtitle & Gaya</b></td><td>Judul, gaya video, musik pengiring, volume musik & ducking, font & warna subtitle, thumbnail.</td></tr>
<tr class="cari"><td><b>Tab Pustaka</b></td><td>Semua karakter (ubah pakaian/warna/senjata bawaan), latar, daftar senjata adat per suku, daftar musik.</td></tr>
<tr class="cari"><td><b>Tab Render</b></td><td>⚡ Render Cepat (cek alur), Render Video (final), Buka Folder Hasil.</td></tr>
<tr class="cari"><td><b>Cari Inspirasi Otomatis</b></td><td>Di Penulis Naskah: mencari bahan cerita (Gemini + Google, Claude + web, atau Wikipedia) lalu menulis naskah sesuai durasi.</td></tr>
</table></section>

<section id="pilihan" class="cari"><h2>🎬 Pilihan adegan</h2>
<table>
<tr class="cari"><td><b>Ekspresi</b></td><td>${chip([...EKSPRESI])}</td></tr>
<tr class="cari"><td><b>Aksi</b></td><td>${chip([...AKSI])}</td></tr>
<tr class="cari"><td><b>Gerak kamera</b></td><td>${chip([...GERAK_KAMERA])}</td></tr>
<tr class="cari"><td><b>Transisi</b></td><td>${chip([...TRANSISI])}</td></tr>
<tr class="cari"><td><b>Partikel</b></td><td>${chip([...PARTIKEL])}</td></tr>
<tr class="cari"><td><b>Properti</b></td><td>${chip([...PROPERTI])}</td></tr>
</table></section>

<section id="masalah" class="cari"><h2>🛠 Masalah & solusi</h2>
<table>
<tr class="cari"><td><b>"API key ElevenLabs ditolak (401)" / "kunci bermasalah"</b></td><td>Key di <code>.env</code> salah, terpotong, atau ada spasi. Salin ulang key dari elevenlabs.io → Profile → API Keys, simpan .env, tutup jendela hitam, buka lagi MULAI.bat.</td></tr>
<tr class="cari"><td><b>Tidak ada suara narator/tokoh</b></td><td>Key belum diisi atau kredit habis → video dibuat dalam mode pratinjau (tanpa suara). Isi key / tunggu kredit, lalu tab Suara → Generate Ulang Suara.</td></tr>
<tr class="cari"><td><b>Kredit ElevenLabs cepat habis</b></td><td>Lihat perkiraan karakter di tab Suara. Suara yang sudah dibuat disimpan di cache dan tidak dibayar ulang selama teks & voice sama. Musik tidak memakai kredit.</td></tr>
<tr class="cari"><td><b>"Voice ini dari Voice Library"</b></td><td>Voice library butuh paket berbayar — pilih voice "premade".</td></tr>
<tr class="cari"><td><b>Tidak ada efek suara (SFX)</b></td><td>Key tidak punya izin Sound Effects. Buat key baru dengan izin Text to Speech + Sound Effects + Voices (read).</td></tr>
<tr class="cari"><td><b>Latar/tokoh proyek lama tidak berubah</b></td><td>Proyek lama menyimpan pilihan lamanya. Klik <b>🎨 Latar otomatis</b>, atau kirim ulang naskah dari Penulis Naskah.</td></tr>
<tr class="cari"><td><b>Latar kurang pas</b></td><td>Tambahkan kata tempat di narasi (lihat <a href="#latar">kamus latar</a>) atau pilih manual di tab Adegan.</td></tr>
<tr class="cari"><td><b>Render lama</b></td><td>Wajar: tiap frame digambar (±2–4 menit per menit video). Pakai ⚡ Render Cepat untuk cek, render final sekali saja. Tutup aplikasi berat lain.</td></tr>
<tr class="cari"><td><b>Muncul peringatan saat menutup</b></td><td>Tutup lewat jendela hitam (Ctrl+C lalu Y, atau klik X). Proyek sudah tersimpan otomatis.</td></tr>
<tr class="cari"><td><b>Error saat pasang / npm error</b></td><td>Periksa internet, lalu jalankan <code>MULAI.bat pasang</code>. Detail error ada di <code>log\\error.log</code>.</td></tr>
<tr class="cari"><td><b>"Port 3000 sedang dipakai" / "Port 3001 is already in use"</b></td><td>Artinya Kamar Editor lama masih berjalan di jendela lain. Versi baru menutupnya otomatis. Kalau masih muncul: tutup SEMUA jendela hitam, lalu klik MULAI.bat sekali saja.</td></tr>
<tr class="cari"><td><b>Browser tidak terbuka</b></td><td>Buka sendiri <code>http://localhost:3000</code> selama jendela hitam masih terbuka.</td></tr>
<tr class="cari"><td><b>Naskah terlalu umum</b></td><td>Isi <code>GEMINI_API_KEY</code> (gratis, aistudio.google.com/apikey) di .env, atau pakai tombol <b>📋 Salin prompt untuk Gemini</b>.</td></tr>
<tr class="cari"><td><b>"Kuota gratis Gemini sedang habis (429)"</b></td><td>Batas gratis per menit/hari tercapai. Tunggu sebentar lalu coba lagi; sementara itu penulis lokal dipakai otomatis.</td></tr>
<tr class="cari"><td><b>"GEMINI_API_KEY tidak valid"</b></td><td>Salin ulang kunci dari aistudio.google.com/apikey dengan ikon salin, tempel apa adanya (jangan diketik/ditambah huruf), tanpa spasi, di baris <code>GEMINI_API_KEY=</code>. Pesan merah di dashboard menampilkan alasan penolakan dari Google.</td></tr>
<tr class="cari"><td><b>Semua tokoh bersuara sama</b></td><td>Proyek lama: tokoh yang dialognya sudah bersuara tidak diganti otomatis. Pilih voice tokoh di tab Pustaka, lalu tab Suara → Generate Ulang Suara.</td></tr>
</table></section>

<section id="folder" class="cari"><h2>📁 Letak file</h2>
<table>
<tr class="cari"><td><code>.env</code></td><td>Kunci API Anda (jangan dibagikan).</td></tr>
<tr class="cari"><td><code>proyek\\&lt;nama&gt;\\</code></td><td>Satu folder per video: storyboard.json, suara, musik, subtitle, <b>render\\ (MP4 hasil)</b>.</td></tr>
<tr class="cari"><td><code>naskah\\</code></td><td>Naskah dari Penulis Naskah (.json & .md).</td></tr>
<tr class="cari"><td><code>arsip\\</code></td><td>Data video yang dihapus (naskah, suara, musik, tokoh, storyboard) — pulihkan dari 📦 Arsip data.</td></tr>
<tr class="cari"><td><code>pustaka\\</code></td><td>Karakter, latar, preset; buka <code>pustaka\\galeri.html</code> untuk melihat semuanya.</td></tr>
<tr class="cari"><td><code>log\\</code></td><td>keputusan.md (catatan keputusan) & error.log.</td></tr>
<tr class="cari"><td><code>cache\\, alat\\, app\\node_modules\\</code></td><td>Unduhan otomatis (boleh dihapus; akan diunduh ulang).</td></tr>
</table></section>
</main></div>
<footer>Dibuat otomatis dari data aplikasi · ${esc(tanggal)} · ${LATAR.length} latar · ${CUACA.length} cuaca · ${ADAT.length} budaya · ${SENJATA.length} senjata · ${GAYA_MUSIK.length} musik</footer>
<script>
const kotak=document.getElementById('cari'),jumlah=document.getElementById('jumlah');
const item=[...document.querySelectorAll('.cari')];
function saring(){const q=kotak.value.trim().toLowerCase();let n=0;
 for(const el of item){const cocok=!q||el.textContent.toLowerCase().includes(q);el.classList.toggle('sembunyi',!cocok);if(cocok&&q)n++;}
 for(const s of document.querySelectorAll('section')){const ada=!q||s.classList.contains('cari')&&!s.classList.contains('sembunyi')||[...s.querySelectorAll('.cari')].some(e=>!e.classList.contains('sembunyi'));s.classList.toggle('sembunyi',!ada);}
 jumlah.textContent=q?n+' hasil':'';}
kotak.addEventListener('input',saring);
</script>
</body></html>`;

const keluar = path.join(AKAR, 'PANDUAN.html');
fs.writeFileSync(keluar, html);
console.log(`✔ ${keluar} (${(html.length / 1024).toFixed(0)} KB)`);
