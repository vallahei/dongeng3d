// Latar berlapis (parallax) yang digambar sebagai SVG: desa, gua, hutan, gunung, istana, pantai, kota, pasar, rumah, dll.
// Setiap lapisan punya "kedalaman": makin dekat, makin besar pergeserannya saat kamera bergerak.
import React from 'react';
import type {Cuaca, JenisLatar, Waktu} from '../../shared/tipe';
import {campur, nada, GARIS} from '../warna';
import {Pendar} from '../efek/Pendar';
import {DeretanBerhala} from '../efek/Berhala';
import {KemahKanvas as KemahKanvasAsli, KemahBadui as KemahBaduiAsli, LingkarBatu} from '../efek/Kemah';
import {Api} from '../efek/Api';
import {bisaDiatur} from '../Benda';
import {Unta} from '../efek/Kendaraan';
import {Berlian, Kilau, CakramMatahari} from '../efek/Singgasana';

export const W = 1080;
export const H = 1920;

export interface Kamera {
  x: number;
  y: number;
  zoom: number;
  putar: number;
}

export const Lapisan: React.FC<{d: number; k: Kamera; children: React.ReactNode}> = ({d, k, children}) => {
  const z = 1 + (k.zoom - 1) * d;
  return <g transform={`translate(${W / 2} ${H / 2}) rotate(${k.putar * d}) scale(${z}) translate(${-W / 2 - k.x * d} ${-H / 2 - k.y * d})`}>{children}</g>;
};

function acak(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Palet {
  langit: [string, string, string];
  matahari: string;
  bulan: boolean;
  kabut: string;
  cahaya: number; // 0 gelap .. 1 terang
  yMatahari: number; // ketinggian matahari di layar
  // ── cuaca (diisi oleh paletCuaca) ──
  awan?: number; // 0..1 tutupan awan
  awanWarna?: string;
  tanpaMatahari?: boolean; // matahari/bulan/bintang tertutup awan
  petir?: boolean;
  terik?: boolean;
}

export const PALET: Record<Waktu, Palet> = {
  pagi: {langit: ['#7cc8f2', '#bfe6f7', '#ffe7c2'], matahari: '#fff2b3', bulan: false, kabut: '#eaf6ff', cahaya: 1, yMatahari: 420},
  siang: {langit: ['#3d9be0', '#8fd0f5', '#d6f1ff'], matahari: '#fffbe0', bulan: false, kabut: '#ffffff', cahaya: 1, yMatahari: 330},
  senja: {langit: ['#2a1d4f', '#c4486a', '#ffb067'], matahari: '#ffd27a', bulan: false, kabut: '#ffc9a0', cahaya: 0.75, yMatahari: 900},
  malam: {langit: ['#070b1f', '#16244d', '#2f4a7a'], matahari: '#f4f1d0', bulan: true, kabut: '#5d7ab0', cahaya: 0.4, yMatahari: 330},
  sore: {langit: ['#4a8fd0', '#f0c890', '#ffd9a0'], matahari: '#ffe08a', bulan: false, kabut: '#ffe6c4', cahaya: 0.9, yMatahari: 640},
};

/** Palet waktu yang diubah oleh cuaca: langit kelabu saat mendung/hujan, lebih menyala saat terik. */
export function paletCuaca(waktu: Waktu, cuaca: Cuaca = 'cerah'): Palet {
  const p = PALET[waktu] ?? PALET.siang;
  const kelabu = (c: string, warna: string, t: number) => campur(c, warna, t);
  switch (cuaca) {
    case 'terik':
      return {...p, langit: [nada(p.langit[0], -0.05), campur(p.langit[1], '#ffffff', 0.1), campur(p.langit[2], '#fff2b0', 0.5)], matahari: '#fffef0', kabut: '#fff6d8', terik: true, cahaya: Math.min(1, p.cahaya + 0.1)};
    case 'berawan':
      return {...p, awan: 0.45, awanWarna: p.bulan ? '#3a4668' : campur('#ffffff', p.langit[1], 0.25)};
    case 'mendung':
      return {...p, langit: [kelabu(p.langit[0], '#6a7280', 0.7), kelabu(p.langit[1], '#8a929c', 0.7), kelabu(p.langit[2], '#a8aeb6', 0.7)], kabut: '#b8bec6', cahaya: p.cahaya * 0.8, awan: 0.85, awanWarna: p.bulan ? '#2a3044' : '#8a909a', tanpaMatahari: true};
    case 'gerimis':
      return {...p, langit: [kelabu(p.langit[0], '#6a7280', 0.65), kelabu(p.langit[1], '#8a929c', 0.65), kelabu(p.langit[2], '#a0a8b2', 0.65)], kabut: '#b0b8c2', cahaya: p.cahaya * 0.78, awan: 0.8, awanWarna: p.bulan ? '#262c40' : '#7e8590', tanpaMatahari: true};
    case 'hujan':
      return {...p, langit: [kelabu(p.langit[0], '#3e4552', 0.8), kelabu(p.langit[1], '#5c6470', 0.8), kelabu(p.langit[2], '#7c848e', 0.8)], kabut: '#8e98a4', cahaya: p.cahaya * 0.62, awan: 1, awanWarna: p.bulan ? '#1c2030' : '#5a606c', tanpaMatahari: true};
    case 'badai':
      return {...p, langit: [kelabu(p.langit[0], '#1e2230', 0.88), kelabu(p.langit[1], '#353b4a', 0.88), kelabu(p.langit[2], '#4c5462', 0.88)], kabut: '#6a7484', cahaya: p.cahaya * 0.5, awan: 1, awanWarna: '#262a36', tanpaMatahari: true, petir: true};
    case 'kabut':
      return {...p, langit: [campur(p.langit[0], '#c8ccd2', 0.5), campur(p.langit[1], '#d8dce0', 0.6), campur(p.langit[2], '#e4e6e8', 0.7)], kabut: p.bulan ? '#8a94a8' : '#eef0f2', cahaya: p.cahaya * 0.9, tanpaMatahari: p.bulan};
    default:
      return p;
  }
}

/** Kilatan petir (0..1) yang berulang secara deterministik. */
export function kilatPetir(t: number): number {
  const siklus = 4.7;
  const f = t % siklus;
  if (f < 0.08) return 1;
  if (f > 0.16 && f < 0.24) return 0.7;
  return 0;
}

/** Warna objek disesuaikan waktu: dicampur dengan warna langit bawah & digelapkan saat malam. */
function sesuai(c: string, p: Palet, jarak = 0): string {
  const x = campur(c, p.langit[2], jarak);
  return p.cahaya < 1 ? campur(x, p.langit[0], (1 - p.cahaya) * 0.55) : x;
}

function Langit({p, t, id}: {p: Palet; t: number; id: string}) {
  const r = acak(42);
  return (
    <g>
      <defs>
        <linearGradient id={`langit-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.langit[0]} />
          <stop offset="0.55" stopColor={p.langit[1]} />
          <stop offset="1" stopColor={p.langit[2]} />
        </linearGradient>
        <radialGradient id={`sinar-${id}`}>
          <stop offset="0" stopColor={p.matahari} stopOpacity={0.9} />
          <stop offset="0.25" stopColor={p.matahari} stopOpacity={0.35} />
          <stop offset="1" stopColor={p.matahari} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill={`url(#langit-${id})`} />
      {p.tanpaMatahari ? null : p.bulan ? (
        <g>
          {Array.from({length: 90}).map((_, i) => {
            const x = r() * (W + 600) - 300;
            const y = r() * 1100 - 200;
            const k = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + r() * 2) + i));
            return <circle key={i} cx={x} cy={y} r={1 + r() * 2.4} fill="#fff" opacity={k} />;
          })}
          <circle cx={780} cy={330} r={260} fill={`url(#sinar-${id})`} opacity={0.6} />
          <circle cx={780} cy={330} r={86} fill="#f7f3d6" />
          <circle cx={812} cy={312} r={70} fill={p.langit[0]} opacity={0.15} />
          <circle cx={750} cy={350} r={14} fill="#e2dcb5" />
          <circle cx={800} cy={300} r={9} fill="#e2dcb5" />
        </g>
      ) : (
        <g>
          <circle cx={760} cy={p.yMatahari} r={420} fill={`url(#sinar-${id})`} />
          <circle cx={760} cy={p.yMatahari} r={p.yMatahari > 800 ? 130 : p.yMatahari > 500 ? 105 : 90} fill={p.matahari} />
          {p.terik ? <circle cx={760} cy={p.yMatahari} r={640} fill={`url(#sinar-${id})`} opacity={0.6} /> : null}
        </g>
      )}
      {p.awan ? <TutupanAwan p={p} t={t} /> : null}
      {p.petir && kilatPetir(t) > 0 ? <Petir t={t} /> : null}
    </g>
  );
}

function TutupanAwan({p, t}: {p: Palet; t: number}) {
  const r = acak(7);
  const n = Math.round(6 + (p.awan ?? 0) * 12);
  const warna = p.awanWarna ?? '#ffffff';
  return (
    <g>
      {(p.awan ?? 0) > 0.7 ? <rect x={-700} y={-600} width={W + 1400} height={900} fill={warna} opacity={0.85} /> : null}
      {Array.from({length: n}).map((_, i) => {
        const v = 6 + r() * 10;
        const x = ((r() * (W + 1400) + t * v) % (W + 1400)) - 700;
        const y = -60 + r() * ((p.awan ?? 0) > 0.7 ? 700 : 560);
        const s = 1 + r() * 1.4;
        return <Awan key={i} x={x} y={y} s={s} warna={i % 2 ? warna : nada(warna, -0.08)} op={0.75 + r() * 0.25} />;
      })}
    </g>
  );
}

function Petir({t}: {t: number}) {
  const ke = Math.floor(t / 4.7);
  const r = acak(ke * 31 + 5);
  const x0 = 150 + r() * 780;
  let d = `M ${x0} -50`;
  let x = x0;
  for (let y = 40; y < 900; y += 90) {
    x += (r() - 0.5) * 160;
    d += ` L ${x} ${y}`;
  }
  return (
    <g opacity={kilatPetir(t)}>
      <path d={d} stroke="#e8f0ff" strokeWidth={22} fill="none" opacity={0.35} strokeLinejoin="round" />
      <path d={d} stroke="#ffffff" strokeWidth={7} fill="none" strokeLinejoin="round" />
    </g>
  );
}

function Awan({x, y, s, warna, op = 0.9}: {x: number; y: number; s: number; warna: string; op?: number}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <ellipse cx={0} cy={0} rx={120} ry={46} fill={warna} />
      <ellipse cx={-70} cy={10} rx={80} ry={36} fill={warna} />
      <ellipse cx={60} cy={-24} rx={80} ry={52} fill={warna} />
      <ellipse cx={130} cy={10} rx={70} ry={32} fill={warna} />
    </g>
  );
}

function Pegunungan({y, tinggi, warna, seed, puncak = 5}: {y: number; tinggi: number; warna: string; seed: number; puncak?: number}) {
  const r = acak(seed);
  const xs: string[] = [`M -700 ${H + 400}`, `L -700 ${y}`];
  const lebar = (W + 1400) / puncak;
  for (let i = 0; i <= puncak; i++) {
    const x0 = -700 + i * lebar;
    xs.push(`Q ${x0 + lebar * 0.25} ${y - tinggi * (0.5 + r() * 0.6)} ${x0 + lebar * 0.5} ${y - tinggi * (0.6 + r() * 0.5)}`);
    xs.push(`T ${x0 + lebar} ${y - r() * tinggi * 0.2}`);
  }
  xs.push(`L ${W + 700} ${H + 400} Z`);
  return <path d={xs.join(' ')} fill={warna} />;
}

// ───────────────────────── DESA ─────────────────────────
function GubukAsli({x, y, s, p, lampu}: {x: number; y: number; s: number; p: Palet; lampu: boolean}) {
  const kayu = sesuai('#8a5a34', p);
  const atap = sesuai('#b88a3e', p);
  const dinding = sesuai('#d8b47a', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-100, -40, 40, 100].map((px) => (
        <rect key={px} x={px - 7} y={-60} width={14} height={60} fill={kayu} stroke={GARIS} strokeWidth={4} />
      ))}
      <rect x={-130} y={-70} width={260} height={14} fill={kayu} stroke={GARIS} strokeWidth={4} />
      <rect x={-115} y={-210} width={230} height={140} fill={dinding} stroke={GARIS} strokeWidth={5} />
      {[-80, -40, 0, 40, 80].map((px) => (
        <line key={px} x1={px} y1={-206} x2={px} y2={-74} stroke={nada(dinding, -0.18)} strokeWidth={3} />
      ))}
      <rect x={-30} y={-170} width={60} height={96} fill={nada(kayu, -0.25)} stroke={GARIS} strokeWidth={4} />
      <rect x={52} y={-180} width={44} height={40} fill={lampu ? '#ffcf6b' : nada(kayu, -0.4)} stroke={GARIS} strokeWidth={4} />
      {lampu ? <Pendar cx={74} cy={-160} rx={110} warna="#ffcf6b" op={0.8} /> : null}
      <path d="M -170 -200 L 0 -330 L 170 -200 Z" fill={atap} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      {[-120, -80, -40, 0, 40, 80, 120].map((px) => (
        <line key={px} x1={px * 0.25} y1={-310} x2={px} y2={-204} stroke={nada(atap, -0.2)} strokeWidth={3} />
      ))}
    </g>
  );
}

function KelapaAsli({x, y, s, p, t, seed}: {x: number; y: number; s: number; p: Palet; t: number; seed: number}) {
  const batang = sesuai('#7b5a3a', p);
  const daun = sesuai('#2f8f4e', p);
  const goy = Math.sin(t * 1.2 + seed) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M -10 0 Q 20 -200 ${10 + goy} -420 L ${30 + goy} -420 Q 40 -200 14 0 Z`} fill={batang} stroke={GARIS} strokeWidth={5} />
      <g transform={`translate(${20 + goy} -420) rotate(${goy})`}>
        {[-160, -120, -70, -20, 20, 70, 120, 160].map((a, i) => (
          <path key={i} d="M 0 0 Q 70 -40 150 30 Q 80 -10 0 10 Z" fill={i % 2 ? daun : nada(daun, -0.15)} stroke={GARIS} strokeWidth={4} transform={`rotate(${a + 90})`} />
        ))}
        <circle cx={-8} cy={10} r={12} fill={sesuai('#6b4a1e', p)} stroke={GARIS} strokeWidth={3} />
        <circle cx={10} cy={14} r={12} fill={sesuai('#6b4a1e', p)} stroke={GARIS} strokeWidth={3} />
      </g>
    </g>
  );
}

function Rumput({y, warna, seed, t, padat = 60, tinggi = 40}: {y: number; warna: string; seed: number; t: number; padat?: number; tinggi?: number}) {
  const r = acak(seed);
  return (
    <g>
      {Array.from({length: padat}).map((_, i) => {
        const x = -400 + r() * (W + 800);
        const h = tinggi * (0.6 + r() * 0.8);
        const goy = Math.sin(t * 2 + x * 0.02) * 6;
        return <path key={i} d={`M ${x - 8} ${y} Q ${x + goy} ${y - h} ${x + goy * 1.5 + 4} ${y - h * 1.1} Q ${x + 2} ${y - h * 0.5} ${x + 8} ${y} Z`} fill={warna} />;
      })}
    </g>
  );
}

function Desa({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan;
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Awan x={150 + ((t * 8) % 1600) - 300} y={420} s={1.2} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.8} />
        <Awan x={820 - ((t * 5) % 1600) + 300} y={260} s={0.9} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.7} />
        <Pegunungan y={1040} tinggi={420} warna={sesuai('#6f8fb4', p, 0.45)} seed={3} puncak={3} />
      </Lapisan>
      <Lapisan d={0.25} k={k}>
        <Pegunungan y={1120} tinggi={260} warna={sesuai('#4f7a6a', p, 0.3)} seed={8} puncak={4} />
        <rect x={-700} y={1060} width={W + 1400} height={120} fill={p.kabut} opacity={0.28} />
      </Lapisan>
      <Lapisan d={0.5} k={k}>
        {/* sawah berundak */}
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M -700 ${1160 + i * 70} Q 200 ${1120 + i * 70} 540 ${1150 + i * 70} T ${W + 700} ${1140 + i * 70} L ${W + 700} ${1320 + i * 70} L -700 ${1320 + i * 70} Z`}
            fill={sesuai(['#7cbf4a', '#69ad3f', '#5a9c38', '#4d8a30'][i], p)}
            stroke={nada(sesuai('#4d8a30', p), -0.2)}
            strokeWidth={3}
          />
        ))}
        <Kelapa x={-80} y={1240} s={0.8} p={p} t={t} seed={1} />
        <Gubuk x={250} y={1250} s={0.75} p={p} lampu={malam} />
        <Gubuk x={900} y={1230} s={0.65} p={p} lampu={malam} />
        <Kelapa x={1120} y={1260} s={0.9} p={p} t={t} seed={2} />
        <Kelapa x={620} y={1220} s={0.6} p={p} t={t} seed={3} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1500 Q 540 1440 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#8a6a43', p)} />
        <path d={`M -700 1560 Q 540 1500 ${W + 700} 1570 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#a2804f', p)} />
        <Rumput y={1540} warna={sesuai('#4d8a30', p)} seed={11} t={t} padat={40} />
        {[120, 820].map((x) => (
          <g key={x}>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={x + i * 40} y={1440} width={12} height={90} fill={sesuai('#7b5a3a', p)} stroke={GARIS} strokeWidth={3} />
            ))}
            <rect x={x - 10} y={1462} width={150} height={10} fill={sesuai('#7b5a3a', p)} stroke={GARIS} strokeWidth={3} />
          </g>
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── GUA ─────────────────────────
function Gua({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const r = acak(77);
  const batu = '#2c2638';
  const batu2 = '#3d3550';
  const kristal = '#5ff0ff';
  const sinar = 0.55 + Math.sin(t * 1.5) * 0.08;
  return (
    <g>
      <defs>
        <radialGradient id={`gua-${id}`} cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" stopColor="#3f3a5e" />
          <stop offset="1" stopColor="#0d0b16" />
        </radialGradient>
        <linearGradient id={`berkas-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.bulan ? '#bcd4ff' : '#fff3c4'} stopOpacity={0.8} />
          <stop offset="1" stopColor={p.bulan ? '#bcd4ff' : '#fff3c4'} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Lapisan d={0.1} k={k}>
        <rect x={-700} y={-700} width={W + 1400} height={H + 1400} fill={`url(#gua-${id})`} />
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        {/* dinding batu jauh */}
        <path d="M -700 -300 L 260 -300 Q 140 400 220 900 Q 80 1200 -700 1300 Z" fill={batu2} />
        <path d="M 1780 -300 L 820 -300 Q 960 500 860 900 Q 1000 1200 1780 1300 Z" fill={batu2} />
        {/* bukaan langit-langit + berkas cahaya */}
        <ellipse cx={560} cy={-40} rx={170} ry={70} fill={p.langit[1]} />
        <path d={`M 400 -40 L 720 -40 L 860 1500 L 260 1500 Z`} fill={`url(#berkas-${id})`} opacity={sinar} />
      </Lapisan>
      <Lapisan d={0.55} k={k}>
        {/* stalaktit */}
        {Array.from({length: 14}).map((_, i) => {
          const x = -300 + i * 120 + r() * 60;
          const h = 160 + r() * 260;
          return <path key={i} d={`M ${x - 40} -100 L ${x + 40} -100 L ${x + 4} ${h} Z`} fill={i % 2 ? batu : batu2} stroke={GARIS} strokeWidth={4} />;
        })}
        {/* kristal bercahaya */}
        {[
          [140, 1180, 1],
          [960, 1120, 0.8],
          [60, 900, 0.6],
          [1040, 820, 0.7],
        ].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <Pendar cx={0} cy={-60} rx={190} ry={200} warna={kristal} op={0.35 + 0.15 * Math.sin(t * 2 + i)} />
            {[-40, 0, 36].map((dx, j) => (
              <path key={j} d={`M ${dx - 18} 0 L ${dx} ${-130 + j * 30} L ${dx + 18} 0 Z`} fill={j === 1 ? kristal : nada(kristal, -0.25)} stroke={GARIS} strokeWidth={4} opacity={0.95} />
            ))}
          </g>
        ))}
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1480 Q 300 1420 540 1460 T ${W + 700} 1470 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill="#2a2433" />
        <path d={`M -700 1580 Q 540 1520 ${W + 700} 1590 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill="#211c2a" />
        {Array.from({length: 18}).map((_, i) => (
          <ellipse key={i} cx={-300 + r() * 1700} cy={1560 + r() * 300} rx={20 + r() * 40} ry={10 + r() * 16} fill={batu2} stroke={GARIS} strokeWidth={3} />
        ))}
        <ellipse cx={540} cy={1480} rx={420} ry={60} fill={p.bulan ? '#bcd4ff' : '#fff3c4'} opacity={0.12 * sinar} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── HUTAN BAMBU ─────────────────────────
function BambuAsli({x, y0, tinggi, lebar, warna, t, seed}: {x: number; y0: number; tinggi: number; lebar: number; warna: string; t: number; seed: number}) {
  const goy = Math.sin(t * 0.9 + seed) * 10;
  const ruas = Math.floor(tinggi / 150);
  return (
    <g>
      <path d={`M ${x - lebar / 2} ${y0} L ${x - lebar / 2 + goy} ${y0 - tinggi} L ${x + lebar / 2 + goy} ${y0 - tinggi} L ${x + lebar / 2} ${y0} Z`} fill={warna} stroke={GARIS} strokeWidth={3} />
      {Array.from({length: ruas}).map((_, i) => {
        const yy = y0 - (i + 1) * 150;
        const gx = (goy * (i + 1) * 150) / tinggi;
        return <line key={i} x1={x - lebar / 2 + gx - 2} y1={yy} x2={x + lebar / 2 + gx + 2} y2={yy} stroke={nada(warna, -0.3)} strokeWidth={5} />;
      })}
      {[0.35, 0.6, 0.8].map((k, i) => {
        const yy = y0 - tinggi * k;
        const gx = goy * k;
        return (
          <path
            key={i}
            d={`M ${x + gx} ${yy} q ${(i % 2 ? -1 : 1) * 70} -10 ${(i % 2 ? -1 : 1) * 120} 30 q ${(i % 2 ? 1 : -1) * 60} -20 ${(i % 2 ? 1 : -1) * 120} -30 Z`}
            fill={nada(warna, 0.1)}
            stroke={GARIS}
            strokeWidth={2.5}
          />
        );
      })}
    </g>
  );
}

function HutanBambu({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const r = acak(5);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.2} k={k}>
        {Array.from({length: 16}).map((_, i) => (
          <Bambu key={i} x={-400 + i * 120 + r() * 40} y0={1500} tinggi={1300 + r() * 500} lebar={26} warna={sesuai('#7fae8a', p, 0.55)} t={t} seed={i} />
        ))}
        <rect x={-700} y={900} width={W + 1400} height={700} fill={p.kabut} opacity={0.35} />
      </Lapisan>
      <Lapisan d={0.5} k={k}>
        {Array.from({length: 10}).map((_, i) => (
          <Bambu key={i} x={-350 + i * 190 + r() * 60} y0={1560} tinggi={1500 + r() * 500} lebar={40} warna={sesuai('#5c9a4c', p, 0.2)} t={t} seed={i + 20} />
        ))}
        <rect x={-700} y={1250} width={W + 1400} height={400} fill={p.kabut} opacity={0.22} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1500 Q 540 1450 ${W + 700} 1510 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#4f6b33', p)} />
        <path d={`M -700 1600 Q 540 1560 ${W + 700} 1620 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#5f7d3c', p)} />
        <Rumput y={1530} warna={sesuai('#3f6b2a', p)} seed={4} t={t} padat={60} tinggi={50} />
      </Lapisan>
      <Lapisan d={1.35} k={k}>
        <Bambu x={-60} y0={H + 200} tinggi={2600} lebar={70} warna={sesuai('#2f5a2a', p)} t={t} seed={91} />
        <Bambu x={1150} y0={H + 200} tinggi={2600} lebar={80} warna={sesuai('#2f5a2a', p)} t={t} seed={92} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── PUNCAK ─────────────────────────
function PinusAsli({x, y, s, warna}: {x: number; y: number; s: number; warna: string}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-12} y={-80} width={24} height={80} fill="#5a3a24" stroke={GARIS} strokeWidth={4} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${-120 + i * 25} ${-60 - i * 90} L 0 ${-230 - i * 90} L ${120 - i * 25} ${-60 - i * 90} Z`} fill={nada(warna, -i * 0.06)} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      ))}
    </g>
  );
}

function Puncak({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const awan = campur('#ffffff', p.langit[2], 0.4);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <Pegunungan y={1150} tinggi={500} warna={sesuai('#7c86b0', p, 0.5)} seed={21} puncak={3} />
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        {/* lautan awan */}
        {Array.from({length: 9}).map((_, i) => (
          <Awan key={i} x={-300 + i * 200 + ((t * (10 + i * 2)) % 200)} y={1180 + (i % 3) * 40} s={1.6} warna={awan} op={0.95} />
        ))}
        <rect x={-700} y={1220} width={W + 1400} height={500} fill={awan} />
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <Pinus x={80} y={1420} s={1.1} warna={sesuai('#2e6b4a', p)} />
        <Pinus x={980} y={1380} s={0.9} warna={sesuai('#2e6b4a', p)} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1520 L -100 1440 L 300 1470 L 700 1430 L 1200 1480 L ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#6d625a', p)} stroke={GARIS} strokeWidth={5} />
        <path d={`M -700 1640 L 200 1590 L 600 1620 L ${W + 700} 1600 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#564c45', p)} />
        <path d="M 140 1470 L 220 1520 M 760 1450 L 840 1510 M 460 1600 L 520 1660" stroke={nada(sesuai('#6d625a', p), -0.3)} strokeWidth={5} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── ISTANA ─────────────────────────
function JogloAsli({x, y, s, p, lampu}: {x: number; y: number; s: number; p: Palet; lampu: boolean}) {
  const kayu = sesuai('#7a4a2a', p);
  const atap = sesuai('#8a3a2a', p);
  const emas = sesuai('#e0b050', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-330} y={-30} width={660} height={40} fill={sesuai('#c9b79a', p)} stroke={GARIS} strokeWidth={5} />
      <rect x={-300} y={-60} width={600} height={34} fill={sesuai('#d8c8aa', p)} stroke={GARIS} strokeWidth={5} />
      {[-240, -120, 0, 120, 240].map((px) => (
        <g key={px}>
          <rect x={px - 14} y={-330} width={28} height={272} fill={kayu} stroke={GARIS} strokeWidth={4} />
          <rect x={px - 20} y={-330} width={40} height={16} fill={emas} stroke={GARIS} strokeWidth={3} />
        </g>
      ))}
      {lampu ? [-180, 180].map((px) => <Pendar key={px} cx={px} cy={-220} rx={120} warna="#ffcf6b" op={0.7} />) : null}
      {lampu ? [-180, 180].map((px) => <circle key={px} cx={px} cy={-220} r={14} fill="#ffd77a" stroke={GARIS} strokeWidth={3} />) : null}
      <path d="M -380 -320 L -180 -430 L 180 -430 L 380 -320 Z" fill={atap} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -180 -430 L -90 -560 L 90 -560 L 180 -430 Z" fill={nada(atap, -0.12)} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -90 -560 L 0 -610 L 90 -560 Z" fill={nada(atap, -0.2)} stroke={GARIS} strokeWidth={5} />
      <path d="M -380 -320 L 380 -320" stroke={emas} strokeWidth={10} />
      <circle cx={0} cy={-612} r={14} fill={emas} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

function GapuraAsli({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
  const bata = sesuai('#b5563a', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-1, 1].map((k) => (
        <g key={k} transform={`scale(${k} 1)`}>
          <path d="M 40 0 L 40 -300 L 60 -330 L 60 -380 L 80 -400 L 80 -440 L 100 -470 L 120 -440 L 120 -400 L 140 -380 L 140 -330 L 160 -300 L 160 0 Z" fill={bata} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
          {[-60, -120, -180, -240].map((yy) => (
            <line key={yy} x1={44} y1={yy} x2={156} y2={yy} stroke={nada(bata, -0.25)} strokeWidth={4} />
          ))}
        </g>
      ))}
    </g>
  );
}

function Istana({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan;
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Awan x={200 + ((t * 6) % 1600) - 300} y={380} s={1.1} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.7} />
        <Pegunungan y={1060} tinggi={380} warna={sesuai('#7a8fb0', p, 0.45)} seed={14} puncak={3} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <rect x={-700} y={1060} width={W + 1400} height={300} fill={sesuai('#6a8a5a', p, 0.2)} />
        <rect x={-700} y={1100} width={W + 1400} height={90} fill={sesuai('#b5563a', p, 0.15)} stroke={GARIS} strokeWidth={4} />
        {Array.from({length: 22}).map((_, i) => (
          <rect key={i} x={-700 + i * 110} y={1080} width={60} height={30} fill={sesuai('#b5563a', p, 0.15)} stroke={GARIS} strokeWidth={3} />
        ))}
      </Lapisan>
      <Lapisan d={0.55} k={k}>
        <Joglo x={540} y={1330} s={0.9} p={p} lampu={malam} />
        <Kelapa x={-60} y={1330} s={0.75} p={p} t={t} seed={5} />
        <Kelapa x={1140} y={1330} s={0.8} p={p} t={t} seed={6} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <rect x={-700} y={1470} width={W + 1400} height={H} fill={sesuai('#cdbb98', p)} />
        {Array.from({length: 14}).map((_, i) => (
          <line key={i} x1={-700 + i * 200} y1={1470} x2={-1400 + i * 300} y2={H + 600} stroke={nada(sesuai('#cdbb98', p), -0.15)} strokeWidth={4} />
        ))}
        <path d={`M -700 1470 L ${W + 700} 1470`} stroke={GARIS} strokeWidth={5} />
      </Lapisan>
      <Lapisan d={1.3} k={k}>
        <Gapura x={-120} y={H + 120} s={1.3} p={p} />
        <Gapura x={1200} y={H + 120} s={1.3} p={p} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── PANTAI ─────────────────────────
function PerahuAsli({x, y, s, p, t}: {x: number; y: number; s: number; p: Palet; t: number}) {
  const goy = Math.sin(t * 1.6) * 8;
  return (
    <g transform={`translate(${x} ${y + goy}) scale(${s}) rotate(${Math.sin(t * 1.3) * 3})`}>
      <path d="M -160 0 Q 0 60 160 0 L 130 -30 L -130 -30 Z" fill={sesuai('#8a4a2a', p)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      <line x1={0} y1={-30} x2={0} y2={-300} stroke={GARIS} strokeWidth={8} />
      <path d="M 6 -290 Q 120 -170 6 -50 Z" fill={sesuai('#f0e6d0', p)} stroke={GARIS} strokeWidth={4} />
      <path d="M -6 -260 Q -90 -170 -6 -70 Z" fill={sesuai('#c0392b', p)} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

function Pantai({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const laut = sesuai('#2f7fb0', p, 0.15);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Awan x={100 + ((t * 7) % 1600) - 300} y={360} s={1.3} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.8} />
        <Awan x={900 - ((t * 4) % 1600) + 300} y={520} s={0.8} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.6} />
        <Pegunungan y={1020} tinggi={160} warna={sesuai('#6f8fb4', p, 0.55)} seed={31} puncak={2} />
      </Lapisan>
      <Lapisan d={0.25} k={k}>
        <rect x={-700} y={1000} width={W + 1400} height={700} fill={laut} />
        {p.bulan ? <rect x={680} y={1000} width={200} height={500} fill="#f7f3d6" opacity={0.12} /> : null}
        {Array.from({length: 9}).map((_, i) => (
          <path key={i} d={`M ${-600 + ((i * 260 + t * 30) % 2400)} ${1040 + (i % 4) * 70} q 30 -12 60 0`} stroke={nada(laut, 0.35)} strokeWidth={5} fill="none" strokeLinecap="round" />
        ))}
      </Lapisan>
      <Lapisan d={0.45} k={k}>
        <Perahu x={760} y={1180} s={0.6} p={p} t={t} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        {[0, 1, 2].map((i) => {
          const y = 1400 + i * 30 + Math.sin(t * 1.5 + i) * 14;
          return <path key={i} d={`M -700 ${y} Q 0 ${y - 40} 540 ${y} T ${W + 700} ${y} L ${W + 700} ${y + 30} L -700 ${y + 30} Z`} fill={i === 2 ? '#ffffff' : nada(laut, 0.2 + i * 0.15)} opacity={i === 2 ? 0.7 : 0.9} />;
        })}
        <path d={`M -700 1500 Q 540 1450 ${W + 700} 1510 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#e8d29a', p)} />
        <path d={`M -700 1640 Q 540 1600 ${W + 700} 1650 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#d9bf80', p)} />
        <Kelapa x={1080} y={1560} s={1.1} p={p} t={t} seed={8} />
        <ellipse cx={160} cy={1700} rx={30} ry={12} fill={sesuai('#f2e0c0', p)} stroke={GARIS} strokeWidth={3} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── PADANG (medan / lapangan terbuka) ─────────────────────────
function PanjiAsli({x, y, s, warna, t, seed}: {x: number; y: number; s: number; warna: string; t: number; seed: number}) {
  const k = Math.sin(t * 4 + seed) * 12;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1={0} y1={0} x2={0} y2={-360} stroke={GARIS} strokeWidth={8} />
      <path d={`M 0 -350 Q 70 ${-350 + k} 140 ${-330 + k} L 140 ${-250 + k} Q 70 ${-270 + k} 0 -260 Z`} fill={warna} stroke={GARIS} strokeWidth={4} />
      <path d={`M 0 -310 Q 70 ${-310 + k} 140 ${-290 + k}`} stroke="#ffffff" strokeWidth={14} fill="none" />
    </g>
  );
}

function Padang({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Awan x={300 + ((t * 9) % 1600) - 300} y={300} s={1.4} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.75} />
        <Pegunungan y={1080} tinggi={300} warna={sesuai('#8a90a8', p, 0.5)} seed={44} puncak={4} />
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        <path d={`M -700 1100 Q 300 1040 ${W + 700} 1110 L ${W + 700} 1400 L -700 1400 Z`} fill={sesuai('#a8b060', p, 0.25)} />
        {Array.from({length: 10}).map((_, i) => (
          <Panji key={i} x={-200 + i * 150} y={1130 + (i % 2) * 10} s={0.35} warna={sesuai(i % 2 ? '#c0392b' : '#d9a441', p)} t={t} seed={i} />
        ))}
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        <path d={`M -700 1300 Q 540 1240 ${W + 700} 1310 L ${W + 700} 1600 L -700 1600 Z`} fill={sesuai('#b8a858', p)} />
        <Panji x={120} y={1360} s={0.8} warna={sesuai('#c0392b', p)} t={t} seed={21} />
        <Panji x={960} y={1340} s={0.7} warna={sesuai('#c0392b', p)} t={t} seed={22} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1480 Q 540 1430 ${W + 700} 1490 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#c2a860', p)} />
        <path d={`M -700 1620 Q 540 1580 ${W + 700} 1630 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#a89048', p)} />
        <Rumput y={1520} warna={sesuai('#8a8a3a', p)} seed={17} t={t} padat={70} tinggi={60} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── CANDI ─────────────────────────
function BangunanCandiAsli({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
  const batu = sesuai('#8a8478', p);
  const tingkat = [
    [-300, 0, 600, 90],
    [-250, -90, 500, 90],
    [-200, -180, 400, 100],
    [-150, -280, 300, 90],
    [-100, -370, 200, 80],
    [-55, -450, 110, 70],
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {tingkat.map(([tx, ty, w, h], i) => (
        <g key={i}>
          <rect x={tx} y={ty - h} width={w} height={h} fill={nada(batu, -i * 0.03)} stroke={GARIS} strokeWidth={5} />
          <line x1={tx} y1={ty - h * 0.35} x2={tx + w} y2={ty - h * 0.35} stroke={nada(batu, -0.25)} strokeWidth={4} />
        </g>
      ))}
      <path d="M -40 -520 Q 0 -640 40 -520 Z" fill={nada(batu, -0.1)} stroke={GARIS} strokeWidth={5} />
      <rect x={-45} y={-90} width={90} height={90} fill={nada(batu, -0.5)} stroke={GARIS} strokeWidth={5} />
      <path d="M -60 -90 Q 0 -150 60 -90" fill="none" stroke={GARIS} strokeWidth={6} />
    </g>
  );
}

function Candi({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const batu = sesuai('#8a8478', p);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <Pegunungan y={1080} tinggi={460} warna={sesuai('#6f86a4', p, 0.5)} seed={51} puncak={2} />
        <rect x={-700} y={1000} width={W + 1400} height={160} fill={p.kabut} opacity={0.3} />
      </Lapisan>
      <Lapisan d={0.4} k={k}>
        <rect x={-700} y={1150} width={W + 1400} height={400} fill={sesuai('#5f8a4a', p, 0.2)} />
        <BangunanCandi x={540} y={1340} s={0.95} p={p} />
        <Kelapa x={60} y={1300} s={0.7} p={p} t={t} seed={9} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <rect x={-700} y={1480} width={W + 1400} height={H} fill={sesuai('#7a7468', p)} />
        {Array.from({length: 40}).map((_, i) => (
          <rect key={i} x={-700 + (i % 10) * 250 + (Math.floor(i / 10) % 2) * 125} y={1480 + Math.floor(i / 10) * 110} width={250} height={110} fill="none" stroke={nada(batu, -0.3)} strokeWidth={4} />
        ))}
        {[80, 1000].map((x, i) => (
          <g key={i} transform={`translate(${x} 1520)`}>
            <rect x={-50} y={-160} width={100} height={160} fill={batu} stroke={GARIS} strokeWidth={5} />
            <circle cx={0} cy={-200} r={50} fill={nada(batu, 0.1)} stroke={GARIS} strokeWidth={5} />
            <path d="M -20 -200 Q 0 -180 20 -200" stroke={GARIS} strokeWidth={4} fill="none" />
          </g>
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── HUTAN TROPIS ─────────────────────────
function PohonRimbaAsli({x, y, s, p, warna, seed}: {x: number; y: number; s: number; p: Palet; warna: string; seed: number}) {
  const r = acak(seed);
  const batang = sesuai('#5a4030', p);
  const daun = sesuai(warna, p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -70 0 Q -30 -40 -28 -200 L -24 -520 L 24 -520 L 28 -200 Q 30 -40 70 0 Z" fill={batang} stroke={GARIS} strokeWidth={5} />
      <path d="M -24 -380 Q -90 -430 -130 -500 M 24 -420 Q 100 -460 140 -540" stroke={batang} strokeWidth={18} fill="none" strokeLinecap="round" />
      {Array.from({length: 9}).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return <ellipse key={i} cx={Math.cos(a) * 150 + (r() - 0.5) * 40} cy={-560 + Math.sin(a) * 80} rx={110 + r() * 40} ry={70 + r() * 20} fill={nada(daun, (i % 3) * 0.06 - 0.06)} stroke={GARIS} strokeWidth={4} />;
      })}
      <ellipse cx={0} cy={-580} rx={150} ry={90} fill={nada(daun, 0.08)} stroke={GARIS} strokeWidth={4} />
      {[-120, -40, 70, 140].map((lx, i) => (
        <path key={i} d={`M ${lx} -500 Q ${lx + 18} ${-330 - i * 30} ${lx - 6} ${-180 - i * 40}`} stroke={sesuai('#3f6a2a', p)} strokeWidth={6} fill="none" />
      ))}
    </g>
  );
}

function PisangAsli({x, y, s, p, t, seed}: {x: number; y: number; s: number; p: Palet; t: number; seed: number}) {
  const daun = sesuai('#4caf50', p);
  const goy = Math.sin(t * 1.4 + seed) * 5;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -18 0 L -12 -260 L 12 -260 L 18 0 Z" fill={sesuai('#7a9a4a', p)} stroke={GARIS} strokeWidth={4} />
      {[-150, -110, -60, 60, 110, 150].map((a, i) => (
        <g key={i} transform={`translate(0 -250) rotate(${a * 0.6 + goy})`}>
          <path d="M 0 0 Q 60 -190 0 -300 Q -60 -190 0 0 Z" fill={i % 2 ? daun : nada(daun, -0.12)} stroke={GARIS} strokeWidth={4} />
          <line x1={0} y1={0} x2={0} y2={-290} stroke={nada(daun, -0.3)} strokeWidth={3} />
        </g>
      ))}
    </g>
  );
}

function PakisAsli({x, y, s, warna, t, seed}: {x: number; y: number; s: number; warna: string; t: number; seed: number}) {
  const goy = Math.sin(t * 2 + seed) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-70, -40, -12, 12, 40, 70].map((a, i) => (
        <path key={i} d="M 0 0 Q 20 -90 0 -170 Q -20 -90 0 0 Z" fill={nada(warna, (i % 2) * -0.1)} stroke={GARIS} strokeWidth={3} transform={`rotate(${a + goy})`} />
      ))}
    </g>
  );
}

function HutanTropis({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Pegunungan y={1000} tinggi={380} warna={sesuai('#4f8a6a', p, 0.5)} seed={61} puncak={3} />
        <rect x={-700} y={880} width={W + 1400} height={300} fill={p.kabut} opacity={0.35} />
      </Lapisan>
      <Lapisan d={0.25} k={k}>
        {Array.from({length: 8}).map((_, i) => (
          <PohonRimba key={i} x={-400 + i * 260} y={1250} s={0.7} p={p} warna={campur('#3f8a4a', p.langit[2], 0.4)} seed={i + 3} />
        ))}
        <rect x={-700} y={1000} width={W + 1400} height={300} fill={p.kabut} opacity={0.3} />
      </Lapisan>
      <Lapisan d={0.5} k={k}>
        <PohonRimba x={-60} y={1500} s={1.1} p={p} warna="#2f7a3a" seed={21} />
        <PohonRimba x={1120} y={1490} s={1.2} p={p} warna="#327f3c" seed={22} />
        <Pisang x={300} y={1470} s={0.9} p={p} t={t} seed={1} />
        <Pisang x={820} y={1460} s={0.8} p={p} t={t} seed={2} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1500 Q 540 1450 ${W + 700} 1510 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#3f5a2a', p)} />
        <path d={`M -700 1620 Q 540 1580 ${W + 700} 1630 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#4a6a30', p)} />
        <Rumput y={1530} warna={sesuai('#2f5a22', p)} seed={63} t={t} padat={70} tinggi={50} />
        <Pakis x={120} y={1540} s={0.9} warna={sesuai('#3f8a3a', p)} t={t} seed={4} />
        <Pakis x={960} y={1550} s={1} warna={sesuai('#3f8a3a', p)} t={t} seed={5} />
      </Lapisan>
      <Lapisan d={1.35} k={k}>
        {[-160, 1240].map((x, i) => (
          <g key={i} transform={`translate(${x} 0)`}>
            {[0, 1, 2, 3].map((j) => (
              <path key={j} d={`M 0 ${-100 + j * 260} Q ${i ? -40 : 40} ${200 + j * 260} ${i ? -10 : 10} ${420 + j * 260}`} stroke={sesuai('#355a24', p)} strokeWidth={10} fill="none" />
            ))}
            <ellipse cx={i ? -40 : 40} cy={-40} rx={260} ry={160} fill={sesuai('#1f4a20', p)} />
          </g>
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── PEGUNUNGAN (lembah & gunung berapi) ─────────────────────────
function LatarPegunungan({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const asap = campur('#e8e8e8', p.langit[1], 0.4);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.1} k={k}>
        {[0, 1, 2, 3].map((i) => {
          const f = (t * 0.25 + i * 0.25) % 1;
          return <circle key={i} cx={560 + f * 90} cy={560 - f * 300} r={50 + f * 90} fill={asap} opacity={0.7 * (1 - f)} />;
        })}
        <path d="M -100 1150 L 470 590 Q 540 560 610 590 L 1180 1150 Z" fill={sesuai('#7a7fa0', p, 0.45)} stroke={nada(sesuai('#7a7fa0', p, 0.45), -0.1)} strokeWidth={4} />
        <path d="M 470 590 Q 540 560 610 590 L 650 640 L 600 620 L 560 660 L 520 620 L 470 650 L 430 630 Z" fill={sesuai('#d8d4e0', p, 0.3)} />
      </Lapisan>
      <Lapisan d={0.2} k={k}>
        <Pegunungan y={1150} tinggi={420} warna={sesuai('#5a7a8a', p, 0.35)} seed={71} puncak={3} />
        <rect x={-700} y={1060} width={W + 1400} height={140} fill={p.kabut} opacity={0.35} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <Pegunungan y={1260} tinggi={300} warna={sesuai('#3f6a4a', p, 0.2)} seed={72} puncak={4} />
        {Array.from({length: 14}).map((_, i) => (
          <Pinus key={i} x={-500 + i * 160} y={1250 + (i % 3) * 20} s={0.35} warna={sesuai('#2f5a3a', p, 0.15)} />
        ))}
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        <path d={`M -700 1380 Q 300 1300 ${W + 700} 1390 L ${W + 700} 1600 L -700 1600 Z`} fill={sesuai('#5a8a3a', p)} />
        <Pinus x={60} y={1420} s={0.9} warna={sesuai('#2e6b4a', p)} />
        <Pinus x={1000} y={1410} s={1} warna={sesuai('#2e6b4a', p)} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1500 Q 540 1460 ${W + 700} 1510 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#6a8a3a', p)} />
        <path d={`M 300 ${H + 600} Q 480 1700 560 1500 L 620 1500 Q 600 1700 760 ${H + 600} Z`} fill={sesuai('#a08a60', p)} />
        <Rumput y={1530} warna={sesuai('#4a7a2a', p)} seed={73} t={t} padat={50} tinggi={45} />
        <ellipse cx={180} cy={1640} rx={70} ry={34} fill={sesuai('#7a746a', p)} stroke={GARIS} strokeWidth={4} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── KOTA ─────────────────────────
function GedungAsli({x, y, w, h, warna, p, seed, lampu}: {x: number; y: number; w: number; h: number; warna: string; p: Palet; seed: number; lampu: boolean}) {
  const r = acak(seed);
  const kol = Math.max(2, Math.floor(w / 50));
  const bar = Math.max(2, Math.floor(h / 70));
  const kaca = lampu ? '#ffd56b' : sesuai('#bfe0f5', p);
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill={warna} stroke={GARIS} strokeWidth={4} />
      <rect x={x - 6} y={y - h - 14} width={w + 12} height={16} fill={nada(warna, -0.15)} stroke={GARIS} strokeWidth={3} />
      {Array.from({length: kol * bar}).map((_, i) => {
        const cx = x + 14 + (i % kol) * ((w - 28) / kol);
        const cy = y - h + 20 + Math.floor(i / kol) * ((h - 40) / bar);
        const nyala = lampu ? r() > 0.35 : true;
        return <rect key={i} x={cx} y={cy} width={(w - 28) / kol - 12} height={(h - 40) / bar - 18} fill={nyala ? kaca : nada(warna, -0.35)} opacity={0.9} />;
      })}
    </g>
  );
}

function Kota({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const r = acak(81);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Awan x={300 + ((t * 6) % 1600) - 300} y={340} s={1.1} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.6} />
        {Array.from({length: 18}).map((_, i) => {
          const h = 300 + r() * 450;
          return <rect key={i} x={-600 + i * 130} y={1250 - h} width={120} height={h} fill={sesuai('#7a88a8', p, 0.55)} />;
        })}
        <rect x={-700} y={1150} width={W + 1400} height={120} fill={p.kabut} opacity={0.3} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        {[
          [-420, 200, 640, '#8a94b0'], [-200, 220, 520, '#a08a7a'], [40, 180, 760, '#7f9aa8'], [240, 240, 560, '#9a8aa0'],
          [500, 200, 700, '#8aa0a0'], [720, 230, 520, '#a8967a'], [970, 190, 640, '#8a94b0'], [1180, 220, 480, '#9a8aa0'],
        ].map(([x, w, h, c], i) => (
          <Gedung key={i} x={x as number} y={1400} w={w as number} h={h as number} warna={sesuai(c as string, p, 0.15)} p={p} seed={i + 30} lampu={malam} />
        ))}
      </Lapisan>
      <Lapisan d={1} k={k}>
        <rect x={-700} y={1400} width={W + 1400} height={120} fill={sesuai('#b8b0a4', p)} stroke={GARIS} strokeWidth={4} />
        {Array.from({length: 16}).map((_, i) => (
          <line key={i} x1={-700 + i * 160} y1={1400} x2={-700 + i * 160} y2={1520} stroke={nada(sesuai('#b8b0a4', p), -0.2)} strokeWidth={3} />
        ))}
        <rect x={-700} y={1520} width={W + 1400} height={26} fill={sesuai('#8a8478', p)} stroke={GARIS} strokeWidth={4} />
        <rect x={-700} y={1546} width={W + 1400} height={H} fill={sesuai('#4a4a52', p)} />
        {Array.from({length: 8}).map((_, i) => (
          <rect key={i} x={-600 + i * 300} y={1720} width={150} height={16} fill="#f2f2f2" opacity={0.8} />
        ))}
        {[100, 980].map((x) => (
          <g key={x}>
            <rect x={x - 7} y={1080} width={14} height={440} fill={sesuai('#3a3a44', p)} stroke={GARIS} strokeWidth={3} />
            <path d={`M ${x} 1090 Q ${x + 60} 1060 ${x + 90} 1090`} stroke={sesuai('#3a3a44', p)} strokeWidth={10} fill="none" />
            <rect x={x + 70} y={1088} width={44} height={18} rx={6} fill={malam ? '#ffe08a' : '#ddd'} stroke={GARIS} strokeWidth={3} />
            {malam ? <Pendar cx={x + 92} cy={1110} rx={140} warna="#ffd56b" op={0.7} /> : null}
          </g>
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── SAWAH ─────────────────────────
function Sawah({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const air = sesuai('#9ad0e0', p, 0.2);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Awan x={200 + ((t * 7) % 1600) - 300} y={400} s={1.2} warna={campur('#ffffff', p.langit[1], 0.35)} op={0.8} />
        <Pegunungan y={1000} tinggi={460} warna={sesuai('#6f8fb4', p, 0.45)} seed={91} puncak={2} />
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        {Array.from({length: 7}).map((_, i) => (
          <path key={i} d={`M -700 ${1020 + i * 50} Q 0 ${1000 + i * 50 + (i % 2) * 20} 540 ${1030 + i * 50} T ${W + 700} ${1020 + i * 50} L ${W + 700} ${1080 + i * 50} L -700 ${1080 + i * 50} Z`} fill={sesuai(i % 2 ? '#8ccf4a' : '#79bd42', p, 0.15)} stroke={nada(sesuai('#5a9a30', p), -0.1)} strokeWidth={3} />
        ))}
      </Lapisan>
      <Lapisan d={0.55} k={k}>
        <path d={`M -700 1330 Q 540 1290 ${W + 700} 1340 L ${W + 700} 1480 L -700 1480 Z`} fill={air} />
        {Array.from({length: 40}).map((_, i) => (
          <path key={i} d={`M ${-500 + (i % 20) * 110} ${1360 + Math.floor(i / 20) * 60} l -8 -40 M ${-500 + (i % 20) * 110} ${1360 + Math.floor(i / 20) * 60} l 8 -40 M ${-500 + (i % 20) * 110} ${1360 + Math.floor(i / 20) * 60} l 0 -46`} stroke={sesuai('#4f9a30', p)} strokeWidth={4} />
        ))}
        <Gubuk x={860} y={1320} s={0.45} p={p} lampu={p.bulan} />
        <Kelapa x={1100} y={1330} s={0.7} p={p} t={t} seed={12} />
        <g transform="translate(200 1330)">
          <line x1={0} y1={0} x2={0} y2={-150} stroke={sesuai('#7b5a3a', p)} strokeWidth={8} />
          <line x1={-60} y1={-110} x2={60} y2={-110} stroke={sesuai('#7b5a3a', p)} strokeWidth={8} />
          <path d={`M -60 -110 L ${-70 + Math.sin(t * 3) * 6} -60 M 60 -110 L ${70 + Math.sin(t * 3) * 6} -60`} stroke={sesuai('#c0392b', p)} strokeWidth={10} />
          <path d="M -40 -150 L 0 -190 L 40 -150 Z" fill={sesuai('#d8b060', p)} stroke={GARIS} strokeWidth={3} />
        </g>
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1490 Q 540 1460 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#9a7a4a', p)} />
        <path d={`M -700 1580 Q 540 1550 ${W + 700} 1590 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#7cbf4a', p)} />
        <Rumput y={1590} warna={sesuai('#5a9a30', p)} seed={93} t={t} padat={60} tinggi={55} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── SUNGAI & AIR TERJUN ─────────────────────────
function Sungai({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const air = sesuai('#4aa0c8', p, 0.15);
  const tebing = sesuai('#6a6258', p, 0.1);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <Pegunungan y={1000} tinggi={400} warna={sesuai('#5f8a8a', p, 0.45)} seed={101} puncak={3} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <path d="M -700 1300 L -700 760 Q -200 700 300 820 L 360 1300 Z" fill={tebing} stroke={GARIS} strokeWidth={5} />
        <path d="M 720 1300 L 780 840 Q 1200 720 1800 780 L 1800 1300 Z" fill={tebing} stroke={GARIS} strokeWidth={5} />
        <path d="M -700 760 Q -200 700 300 820 L 300 860 Q -200 750 -700 810 Z M 780 840 Q 1200 720 1800 780 L 1800 830 Q 1200 770 780 890 Z" fill={sesuai('#4a8a3a', p)} />
        <rect x={330} y={820} width={420} height={480} fill={nada(air, 0.25)} />
        {Array.from({length: 12}).map((_, i) => (
          <line key={i} x1={350 + i * 35} y1={820 + ((t * 300 + i * 60) % 480)} x2={350 + i * 35} y2={880 + ((t * 300 + i * 60) % 480)} stroke="#ffffff" strokeWidth={6} opacity={0.6} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={360 + i * 90} cy={1300 + Math.sin(t * 4 + i) * 8} r={60} fill="#ffffff" opacity={0.55} />
        ))}
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        <path d={`M -700 1300 Q 540 1270 ${W + 700} 1300 L ${W + 700} 1480 L -700 1480 Z`} fill={air} />
        {Array.from({length: 10}).map((_, i) => (
          <path key={i} d={`M ${-600 + ((i * 230 + t * 60) % 2300)} ${1330 + (i % 4) * 35} q 30 -10 60 0`} stroke={nada(air, 0.4)} strokeWidth={5} fill="none" strokeLinecap="round" />
        ))}
        <ellipse cx={120} cy={1420} rx={110} ry={50} fill={sesuai('#7a746a', p)} stroke={GARIS} strokeWidth={4} />
        <ellipse cx={900} cy={1400} rx={90} ry={40} fill={sesuai('#7a746a', p)} stroke={GARIS} strokeWidth={4} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1490 Q 540 1460 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#8a7a5a', p)} />
        <path d={`M -700 1600 Q 540 1570 ${W + 700} 1610 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#5a8a3a', p)} />
        <Rumput y={1600} warna={sesuai('#3f7a2a', p)} seed={103} t={t} padat={50} tinggi={50} />
        {[200, 420, 760, 940].map((x, i) => (
          <ellipse key={i} cx={x} cy={1530 + (i % 2) * 20} rx={30 + i * 4} ry={14} fill={sesuai('#9a948a', p)} stroke={GARIS} strokeWidth={3} />
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── PASAR ─────────────────────────
function LapakAsli({x, y, s, p, warna, malam, seed}: {x: number; y: number; s: number; p: Palet; warna: string; malam: boolean; seed: number}) {
  const r = acak(seed);
  const kayu = sesuai('#7b5a3a', p);
  const buah = ['#e74c3c', '#f1c40f', '#e67e22', '#27ae60', '#8e44ad'];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-170} y={-300} width={14} height={300} fill={kayu} stroke={GARIS} strokeWidth={3} />
      <rect x={156} y={-300} width={14} height={300} fill={kayu} stroke={GARIS} strokeWidth={3} />
      <path d="M -200 -300 L 200 -300 L 170 -380 L -170 -380 Z" fill={sesuai(warna, p)} stroke={GARIS} strokeWidth={4} />
      {[-150, -90, -30, 30, 90, 150].map((sx, i) => (
        <path key={i} d={`M ${sx - 30} -300 L ${sx + 30} -300 L ${sx + 30} -280 Q ${sx} -265 ${sx - 30} -280 Z`} fill={i % 2 ? '#ffffff' : sesuai(warna, p)} stroke={GARIS} strokeWidth={3} />
      ))}
      <rect x={-180} y={-110} width={360} height={110} fill={sesuai('#a07a4a', p)} stroke={GARIS} strokeWidth={4} />
      {[-120, 0, 120].map((bx, i) => (
        <g key={i}>
          <path d={`M ${bx - 50} -110 Q ${bx} -60 ${bx + 50} -110 Z`} fill={sesuai('#c8a060', p)} stroke={GARIS} strokeWidth={3} />
          {Array.from({length: 5}).map((_, j) => (
            <circle key={j} cx={bx - 30 + j * 15} cy={-118 - (j % 2) * 12} r={13} fill={sesuai(buah[Math.floor(r() * buah.length)], p)} stroke={GARIS} strokeWidth={2} />
          ))}
        </g>
      ))}
      {malam ? (
        <g>
          <circle cx={0} cy={-260} r={16} fill="#ffcf6b" stroke={GARIS} strokeWidth={3} />
          <Pendar cx={0} cy={-240} rx={170} warna="#ffcf6b" op={0.75} />
        </g>
      ) : null}
    </g>
  );
}

function Pasar({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <Pegunungan y={1080} tinggi={300} warna={sesuai('#7a8fb0', p, 0.45)} seed={111} puncak={3} />
        <Kelapa x={-40} y={1220} s={0.7} p={p} t={t} seed={13} />
        <Kelapa x={1120} y={1200} s={0.8} p={p} t={t} seed={14} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <rect x={-700} y={1150} width={W + 1400} height={300} fill={sesuai('#b8a07a', p, 0.2)} />
        {[-300, 60, 420, 780, 1140].map((x, i) => (
          <Lapak key={i} x={x} y={1260} s={0.5} p={p} warna={['#2f7fb0', '#c0392b', '#27ae60', '#d9a441', '#8e44ad'][i]} malam={malam} seed={i + 40} />
        ))}
        {/* tali lampion */}
        <path d="M -700 1000 Q 540 1080 1780 1000" stroke={GARIS} strokeWidth={3} fill="none" />
        {Array.from({length: 10}).map((_, i) => (
          <circle key={i} cx={-500 + i * 230} cy={1020 + Math.sin((i / 9) * Math.PI) * 50} r={14} fill={malam ? '#ffcf6b' : sesuai(i % 2 ? '#c0392b' : '#f1c40f', p)} stroke={GARIS} strokeWidth={3} />
        ))}
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <Lapak x={60} y={1470} s={0.85} p={p} warna="#c0392b" malam={malam} seed={51} />
        <Lapak x={1030} y={1460} s={0.85} p={p} warna="#2f7fb0" malam={malam} seed={52} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1480 Q 540 1460 ${W + 700} 1490 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#a88a5a', p)} />
        <path d={`M -700 1640 Q 540 1610 ${W + 700} 1650 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#957848', p)} />
        {[[250, 1560], [820, 1570]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M -45 0 L -35 -60 L 35 -60 L 45 0 Z" fill={sesuai('#c8a060', p)} stroke={GARIS} strokeWidth={4} />
            {[-20, 0, 20].map((bx) => (
              <circle key={bx} cx={bx} cy={-68} r={14} fill={sesuai(i ? '#e67e22' : '#27ae60', p)} stroke={GARIS} strokeWidth={2} />
            ))}
          </g>
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── RUMAH (dalam ruangan) ─────────────────────────
function Rumah({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const terang = malam ? 0.55 : 1;
  const kayu = campur('#9a6a40', '#1a1020', 1 - terang);
  const kayu2 = nada(kayu, -0.15);
  const api = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 13) * 0.05;
  return (
    <g>
      <Lapisan d={0.3} k={k}>
        <rect x={-700} y={-600} width={W + 1400} height={H + 1200} fill={kayu} />
        {Array.from({length: 24}).map((_, i) => (
          <line key={i} x1={-700 + i * 110} y1={-600} x2={-700 + i * 110} y2={1500} stroke={kayu2} strokeWidth={6} />
        ))}
        {/* jendela */}
        <g transform="translate(250 760)">
          <rect x={-170} y={-230} width={340} height={360} fill={p.langit[1]} stroke={GARIS} strokeWidth={8} />
          <rect x={-170} y={-60} width={340} height={190} fill={p.langit[2]} />
          {p.tanpaMatahari ? null : p.bulan ? <circle cx={60} cy={-140} r={36} fill="#f7f3d6" /> : <circle cx={60} cy={-120} r={40} fill={p.matahari} />}
          {p.awan && p.awan > 0.7 ? Array.from({length: 14}).map((_, i) => <line key={i} x1={-150 + i * 24 + ((t * 40) % 24)} y1={-220 + ((t * 900 + i * 97) % 300)} x2={-158 + i * 24 + ((t * 40) % 24)} y2={-190 + ((t * 900 + i * 97) % 300)} stroke="#d8e6ff" strokeWidth={3} opacity={0.6} />) : null}
          <path d={`M -170 70 Q -60 20 60 60 T 170 50 L 170 130 L -170 130 Z`} fill={sesuai('#4f7a6a', p, 0.3)} />
          <line x1={0} y1={-230} x2={0} y2={130} stroke={kayu2} strokeWidth={12} />
          <line x1={-170} y1={-50} x2={170} y2={-50} stroke={kayu2} strokeWidth={12} />
          <rect x={-200} y={130} width={400} height={24} fill={kayu2} stroke={GARIS} strokeWidth={4} />
          {!malam ? <path d="M -170 154 L 170 154 L 330 700 L -330 700 Z" fill="#fff6c8" opacity={0.18} /> : null}
        </g>
        {/* pintu */}
        <g transform="translate(830 1500)">
          <rect x={-120} y={-560} width={240} height={560} fill={nada(kayu, -0.3)} stroke={GARIS} strokeWidth={6} />
          <rect x={-90} y={-520} width={80} height={220} fill="none" stroke={GARIS} strokeWidth={4} />
          <rect x={10} y={-520} width={80} height={220} fill="none" stroke={GARIS} strokeWidth={4} />
          <circle cx={80} cy={-260} r={10} fill="#d9a441" stroke={GARIS} strokeWidth={3} />
        </g>
        {/* lukisan */}
        <rect x={560} y={520} width={150} height={190} fill={campur('#c8a060', '#1a1020', 1 - terang)} stroke={GARIS} strokeWidth={6} />
        <path d="M 575 690 L 620 610 L 650 650 L 690 590 L 695 690 Z" fill={campur('#5a8a5a', '#1a1020', 1 - terang)} />
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        {/* meja & pelita */}
        <g transform="translate(-20 1480)">
          <rect x={-180} y={-180} width={360} height={30} fill={nada(kayu, -0.2)} stroke={GARIS} strokeWidth={5} />
          <rect x={-160} y={-150} width={20} height={150} fill={nada(kayu, -0.3)} stroke={GARIS} strokeWidth={4} />
          <rect x={140} y={-150} width={20} height={150} fill={nada(kayu, -0.3)} stroke={GARIS} strokeWidth={4} />
          <path d="M -30 -180 L 30 -180 L 20 -220 L -20 -220 Z" fill="#b08a40" stroke={GARIS} strokeWidth={4} />
          <path d={`M 0 -222 Q ${-12} ${-250} 0 ${-222 - 46 * api} Q 12 -250 0 -222 Z`} fill="#ffb347" />
          {malam ? <Pendar cx={0} cy={-260} rx={420 * api} warna="#ffcf6b" op={0.55} /> : null}
          <ellipse cx={110} cy={-190} rx={40} ry={10} fill="#e8e0d0" stroke={GARIS} strokeWidth={3} />
        </g>
      </Lapisan>
      <Lapisan d={1} k={k}>
        <rect x={-700} y={1490} width={W + 1400} height={H} fill={nada(kayu, -0.25)} />
        {Array.from({length: 8}).map((_, i) => (
          <line key={i} x1={-700} y1={1520 + i * 70} x2={W + 700} y2={1520 + i * 70} stroke={nada(kayu, -0.4)} strokeWidth={4} />
        ))}
        <path d={`M -700 1490 L ${W + 700} 1490`} stroke={GARIS} strokeWidth={6} />
        <ellipse cx={540} cy={1660} rx={380} ry={70} fill={campur('#8a3a3a', '#1a1020', 1 - terang)} opacity={0.8} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── KUBURAN ─────────────────────────
function NisanAsli({x, y, s, warna, miring = 0}: {x: number; y: number; s: number; warna: string; miring?: number}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${miring})`}>
      <path d="M -40 0 L -40 -110 Q 0 -150 40 -110 L 40 0 Z" fill={warna} stroke={GARIS} strokeWidth={5} />
      <line x1={-20} y1={-80} x2={20} y2={-80} stroke={nada(warna, -0.35)} strokeWidth={5} />
      <line x1={-20} y1={-55} x2={20} y2={-55} stroke={nada(warna, -0.35)} strokeWidth={5} />
      <ellipse cx={0} cy={4} rx={70} ry={14} fill={nada(warna, -0.4)} opacity={0.6} />
    </g>
  );
}

function KambojaAsli({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
  const batang = sesuai('#6a5a50', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -20 0 Q -10 -150 -60 -260 M -10 -120 Q 30 -200 80 -260 M -30 -200 Q -100 -230 -140 -300" stroke={batang} strokeWidth={26} fill="none" strokeLinecap="round" />
      {[[-60, -280], [80, -280], [-140, -320], [10, -230]].map(([cx, cy], i) => (
        <g key={i}>
          <ellipse cx={cx} cy={cy} rx={70} ry={40} fill={sesuai('#3a6a3a', p)} stroke={GARIS} strokeWidth={4} />
          {[0, 1, 2].map((j) => (
            <circle key={j} cx={cx - 30 + j * 28} cy={cy - 14 + (j % 2) * 16} r={10} fill={sesuai('#fff8e8', p)} stroke={sesuai('#f1c40f', p)} strokeWidth={3} />
          ))}
        </g>
      ))}
    </g>
  );
}

function Kuburan({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const batu = sesuai('#9a968e', p);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <Pegunungan y={1150} tinggi={260} warna={sesuai('#4a5a6a', p, 0.4)} seed={121} puncak={3} />
        {Array.from({length: 9}).map((_, i) => (
          <path key={i} d={`M ${-500 + i * 230} 1150 l 0 -160 M ${-500 + i * 230} 1050 l -40 -40 M ${-500 + i * 230} 1080 l 50 -50`} stroke={sesuai('#2a2a34', p, 0.3)} strokeWidth={10} strokeLinecap="round" />
        ))}
      </Lapisan>
      <Lapisan d={0.4} k={k}>
        <path d={`M -700 1250 Q 540 1200 ${W + 700} 1260 L ${W + 700} 1600 L -700 1600 Z`} fill={sesuai('#4a6a3a', p, 0.2)} />
        {Array.from({length: 12}).map((_, i) => (
          <Nisan key={i} x={-450 + i * 175} y={1290 + (i % 3) * 25} s={0.5} warna={nada(batu, -0.1)} miring={(i % 4) * 3 - 4} />
        ))}
        <rect x={-700} y={1220} width={W + 1400} height={160} fill={p.kabut} opacity={0.4 + Math.sin(t) * 0.05} />
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <Kamboja x={980} y={1460} s={1} p={p} />
        <Nisan x={170} y={1450} s={1} warna={batu} miring={-4} />
        <Nisan x={760} y={1440} s={0.9} warna={batu} miring={5} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1490 Q 540 1460 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#5a5a3a', p)} />
        <path d={`M -700 1620 Q 540 1590 ${W + 700} 1630 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#4a4a30', p)} />
        <Rumput y={1520} warna={sesuai('#3a4a2a', p)} seed={123} t={t} padat={60} tinggi={50} />
        <rect x={-700} y={1440} width={W + 1400} height={200} fill={p.kabut} opacity={0.22 + Math.sin(t * 0.7) * 0.06} />
      </Lapisan>
    </g>
  );
}

// ───────────────────────── GURUN ─────────────────────────
function TendaAsli({x, y, s, p, malam}: {x: number; y: number; s: number; p: Palet; malam: boolean}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -200 0 L 0 -220 L 200 0 Z" fill={sesuai('#e0d0b0', p)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      <path d="M -200 0 L 0 -220 L -60 0 Z" fill={sesuai('#c8b090', p)} stroke={GARIS} strokeWidth={4} />
      <path d="M -40 0 L 0 -120 L 40 0 Z" fill={malam ? '#ffcf6b' : sesuai('#5a3a2a', p)} stroke={GARIS} strokeWidth={4} />
      {malam ? <Pendar cx={0} cy={-40} rx={160} warna="#ffcf6b" op={0.6} /> : null}
    </g>
  );
}

function Gurun({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const pasir = '#e8c080';
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <path d={`M -700 1150 Q -300 980 100 1120 Q 500 1000 900 1110 Q 1300 960 ${W + 700} 1120 L ${W + 700} 1400 L -700 1400 Z`} fill={sesuai('#d8a870', p, 0.4)} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <path d={`M -700 1300 Q -100 1150 400 1280 Q 900 1160 ${W + 700} 1290 L ${W + 700} 1600 L -700 1600 Z`} fill={sesuai('#e0b478', p, 0.15)} />
        <Tenda x={760} y={1290} s={0.6} p={p} malam={p.bulan || p.cahaya < 0.8} />
        <Kelapa x={300} y={1290} s={0.6} p={p} t={t} seed={15} />
        <Kelapa x={380} y={1300} s={0.5} p={p} t={t} seed={16} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1500 Q 200 1420 700 1500 T ${W + 700} 1490 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai(pasir, p)} />
        <path d={`M -700 1650 Q 300 1590 800 1660 T ${W + 700} 1650 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#d8ac68', p)} />
        {Array.from({length: 6}).map((_, i) => (
          <path key={i} d={`M ${-300 + i * 300} ${1560 + (i % 2) * 40} q 60 -14 120 0`} stroke={nada(sesuai(pasir, p), -0.15)} strokeWidth={4} fill="none" />
        ))}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── SALJU ─────────────────────────
function Salju({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const putih = sesuai('#f4f8ff', p);
  const r = acak(131);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <Pegunungan y={1150} tinggi={560} warna={sesuai('#c8d4e8', p, 0.35)} seed={132} puncak={3} />
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <Pegunungan y={1280} tinggi={300} warna={sesuai('#dfe8f4', p, 0.2)} seed={133} puncak={4} />
        {Array.from({length: 12}).map((_, i) => (
          <g key={i}>
            <Pinus x={-500 + i * 190} y={1300 + (i % 3) * 20} s={0.45} warna={sesuai('#2f5a4a', p, 0.2)} />
            <path d={`M ${-500 + i * 190 - 40} ${1300 + (i % 3) * 20 - 150} L ${-500 + i * 190} ${1300 + (i % 3) * 20 - 190} L ${-500 + i * 190 + 40} ${1300 + (i % 3) * 20 - 150} Z`} fill={putih} />
          </g>
        ))}
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1490 Q 540 1440 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={putih} />
        <path d={`M -700 1640 Q 540 1600 ${W + 700} 1650 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={nada(putih, -0.06)} />
        <Pinus x={60} y={1520} s={1.1} warna={sesuai('#2e5a4a', p)} />
        <path d="M 10 1340 L 60 1290 L 110 1340 Z M -20 1430 L 60 1380 L 140 1430 Z" fill={putih} />
      </Lapisan>
      <Lapisan d={1.2} k={k}>
        {Array.from({length: 70}).map((_, i) => {
          const x0 = r() * (W + 400) - 200;
          const v = 60 + r() * 90;
          const y = ((r() * H + t * v) % (H + 200)) - 100;
          return <circle key={i} cx={x0 + Math.sin(t + i) * 20} cy={y} r={3 + r() * 5} fill="#ffffff" opacity={0.85} />;
        })}
      </Lapisan>
    </g>
  );
}


// ───────────────────────── KOTA ARAB KUNO (zaman kenabian) ─────────────────────────
/** Pohon kurma: batang bersisik, pelepah panjang melengkung, tandan buah oranye. */
function KurmaAsli({x, y, s, p, t, seed, buah = true}: {x: number; y: number; s: number; p: Palet; t: number; seed: number; buah?: boolean}) {
  const batang = sesuai('#8a6a44', p);
  const daun = sesuai('#5f8a3a', p);
  const goy = Math.sin(t * 1.1 + seed) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M -16 0 Q -6 -220 ${goy} -460 L ${24 + goy} -460 Q 26 -220 16 0 Z`} fill={batang} stroke={GARIS} strokeWidth={5} />
      {Array.from({length: 11}).map((_, i) => (
        <path key={i} d={`M ${-14 + i * 0.4} ${-30 - i * 40} q 16 -10 30 0`} stroke={nada(batang, -0.25)} strokeWidth={4} fill="none" />
      ))}
      <g transform={`translate(${12 + goy} -460)`}>
        {[-170, -140, -110, -75, -40, -10, 20, 55, 90, 125, 160].map((a, i) => (
          <g key={i} transform={`rotate(${a + goy * 2})`}>
            <path d="M 0 0 Q 90 -50 190 10 Q 95 -22 0 12 Z" fill={i % 2 ? daun : nada(daun, -0.18)} stroke={GARIS} strokeWidth={4} />
            {[40, 80, 120, 160].map((d) => (
              <path key={d} d={`M ${d} ${-14 + d * 0.06} l 10 22`} stroke={nada(daun, -0.3)} strokeWidth={3} />
            ))}
          </g>
        ))}
        {buah
          ? [-26, 26].map((bx) => (
              <g key={bx} transform={`translate(${bx} 18)`}>
                <path d="M 0 -10 L 0 30" stroke={sesuai('#c88a2a', p)} strokeWidth={4} />
                {Array.from({length: 9}).map((_, j) => (
                  <ellipse key={j} cx={((j % 3) - 1) * 11} cy={18 + Math.floor(j / 3) * 13} rx={7} ry={9} fill={sesuai(j % 2 ? '#c8641e' : '#a8481a', p)} stroke={GARIS} strokeWidth={2} />
                ))}
              </g>
            ))
          : null}
      </g>
    </g>
  );
}

/** Rumah bata lumpur (tanah liat) beratap datar: tembok tebal, jendela kecil, balok kayu menonjol, pagar atap. */
function RumahTanahAsli({x, y, w, h, p, seed, lampu, tingkat = 1}: {x: number; y: number; w: number; h: number; p: Palet; seed: number; lampu: boolean; tingkat?: number}) {
  const r = acak(seed);
  const tembok = sesuai(['#c9a06a', '#b98d58', '#d4ad78', '#bf9460'][seed % 4], p);
  const gelap = nada(tembok, -0.2);
  const kayu = sesuai('#6a4a2a', p);
  const jendela = lampu ? '#ffcf6b' : sesuai('#3a2a1c', p);
  const tinggiTotal = h * tingkat;
  return (
    <g>
      {/* badan: tepi sedikit miring & membulat seperti tanah liat */}
      <path d={`M ${x} ${y} L ${x + 6} ${y - tinggiTotal + 10} Q ${x + 8} ${y - tinggiTotal} ${x + 20} ${y - tinggiTotal} L ${x + w - 20} ${y - tinggiTotal} Q ${x + w - 8} ${y - tinggiTotal} ${x + w - 6} ${y - tinggiTotal + 10} L ${x + w} ${y} Z`} fill={tembok} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      {/* pagar atap bergerigi */}
      {Array.from({length: Math.max(2, Math.floor(w / 40))}).map((_, i, a) => {
        const lb = (w - 24) / a.length;
        return <rect key={i} x={x + 12 + i * lb} y={y - tinggiTotal - 16} width={lb * 0.55} height={18} rx={4} fill={tembok} stroke={GARIS} strokeWidth={3} />;
      })}
      {/* balok kayu penopang atap yang menonjol */}
      {Array.from({length: Math.max(2, Math.floor(w / 46))}).map((_, i, a) => (
        <rect key={i} x={x + 18 + i * ((w - 36) / Math.max(1, a.length - 1)) - 5} y={y - tinggiTotal + 16} width={10} height={10} fill={kayu} stroke={GARIS} strokeWidth={2} />
      ))}
      {/* noda/retak tanah liat */}
      {Array.from({length: 4}).map((_, i) => (
        <path key={i} d={`M ${x + 20 + r() * (w - 50)} ${y - 20 - r() * (tinggiTotal - 50)} q 8 4 14 -2`} stroke={gelap} strokeWidth={3} fill="none" opacity={0.6} />
      ))}
      {/* garis lantai untuk rumah bertingkat */}
      {tingkat > 1 ? <line x1={x + 4} x2={x + w - 4} y1={y - h} y2={y - h} stroke={gelap} strokeWidth={4} /> : null}
      {/* pintu kayu melengkung */}
      <path d={`M ${x + w * 0.38} ${y} L ${x + w * 0.38} ${y - h * 0.55} Q ${x + w * 0.5} ${y - h * 0.72} ${x + w * 0.62} ${y - h * 0.55} L ${x + w * 0.62} ${y} Z`} fill={kayu} stroke={GARIS} strokeWidth={4} />
      <line x1={x + w * 0.5} x2={x + w * 0.5} y1={y} y2={y - h * 0.62} stroke={nada(kayu, -0.3)} strokeWidth={3} />
      {/* jendela kecil berkisi */}
      {Array.from({length: tingkat}).flatMap((_, lt) =>
        [0.18, 0.82].map((fx, j) => {
          const jx = x + w * fx - 13;
          const jy = y - h * lt - h * 0.72;
          return (
            <g key={`${lt}-${j}`}>
              <rect x={jx} y={jy} width={26} height={30} rx={3} fill={jendela} stroke={GARIS} strokeWidth={3} />
              <line x1={jx + 13} x2={jx + 13} y1={jy} y2={jy + 30} stroke={kayu} strokeWidth={3} />
              {lampu ? <Pendar cx={jx + 13} cy={jy + 15} rx={40} warna="#ffcf6b" op={0.45} /> : null}
            </g>
          );
        }),
      )}
      {/* kain peneduh di sebagian rumah */}
      {seed % 3 === 0 ? <path d={`M ${x + w * 0.25} ${y - h * 0.62} L ${x + w * 0.75} ${y - h * 0.62} L ${x + w * 0.82} ${y - h * 0.45} L ${x + w * 0.18} ${y - h * 0.45} Z`} fill={sesuai(['#b03a2e', '#2e6fa0', '#d9a441'][seed % 3], p)} stroke={GARIS} strokeWidth={3} opacity={0.95} /> : null}
    </g>
  );
}

function SumurAsli({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
  const batu = sesuai('#a89070', p);
  const kayu = sesuai('#6a4a2a', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -80 0 L -80 -70 Q 0 -86 80 -70 L 80 0 Z" fill={batu} stroke={GARIS} strokeWidth={5} />
      <ellipse cx={0} cy={-72} rx={80} ry={14} fill={nada(batu, -0.3)} stroke={GARIS} strokeWidth={4} />
      {[-50, -10, 30].map((bx) => <rect key={bx} x={bx} y={-50} width={26} height={16} rx={4} fill={nada(batu, -0.1)} stroke={GARIS} strokeWidth={2} />)}
      <path d="M -70 -70 L -60 -190 M 70 -70 L 60 -190 M -70 -190 L 70 -190" stroke={kayu} strokeWidth={10} strokeLinecap="round" />
      <circle cx={0} cy={-190} r={14} fill={kayu} stroke={GARIS} strokeWidth={3} />
      <line x1={0} y1={-190} x2={0} y2={-110} stroke={sesuai('#c8a878', p)} strokeWidth={3} />
      <path d="M -16 -110 L 16 -110 L 12 -84 L -12 -84 Z" fill={kayu} stroke={GARIS} strokeWidth={3} />
    </g>
  );
}

function GentongAsli({x, y, s, p, warna = '#b0663a'}: {x: number; y: number; s: number; p: Palet; warna?: string}) {
  const c = sesuai(warna, p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -22 -90 L 22 -90 L 20 -74 Q 52 -56 46 -24 Q 40 0 0 0 Q -40 0 -46 -24 Q -52 -56 -20 -74 Z" fill={c} stroke={GARIS} strokeWidth={4} />
      <path d="M -40 -44 Q 0 -34 40 -44" stroke={nada(c, -0.25)} strokeWidth={4} fill="none" />
    </g>
  );
}

/** Pegunungan batu cadas khas Hijaz (cokelat, bergerigi tajam). */
function BukitCadas({y, tinggi, warna, seed}: {y: number; tinggi: number; warna: string; seed: number}) {
  const r = acak(seed);
  let d = `M -700 ${y}`;
  for (let x = -700; x <= W + 700; x += 70) d += ` L ${x + r() * 30} ${y - tinggi * (0.35 + r() * 0.65)}`;
  d += ` L ${W + 700} ${y + 400} L -700 ${y + 400} Z`;
  return (
    <g>
      <path d={d} fill={warna} stroke={nada(warna, -0.2)} strokeWidth={4} strokeLinejoin="round" />
      {Array.from({length: 14}).map((_, i) => (
        <path key={i} d={`M ${-600 + i * 170 + r() * 40} ${y - tinggi * 0.3} l ${20 + r() * 30} ${60 + r() * 60}`} stroke={nada(warna, -0.18)} strokeWidth={4} />
      ))}
    </g>
  );
}

function KotaArab({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const tanah = sesuai('#d2ae78', p);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <BukitCadas y={1060} tinggi={420} warna={sesuai('#9a6e4a', p, 0.45)} seed={171} />
      </Lapisan>
      <Lapisan d={0.22} k={k}>
        <BukitCadas y={1150} tinggi={260} warna={sesuai('#b07e52', p, 0.3)} seed={172} />
        {/* rumah-rumah jauh di lereng */}
        {[-420, -300, -170, 980, 1110, 1240].map((x, i) => (
          <RumahTanah key={i} x={x} y={1150 - (i % 3) * 30} w={100 + (i % 2) * 30} h={70} p={p} seed={i + 60} lampu={malam && i % 2 === 0} />
        ))}
      </Lapisan>
      <Lapisan d={0.4} k={k}>
        <rect x={-700} y={1250} width={W + 1400} height={300} fill={sesuai('#c8a06c', p, 0.1)} />
        <Kurma x={-120} y={1280} s={0.55} p={p} t={t} seed={3} buah={false} />
        {[[-380, 150, 120, 2], [-210, 200, 110, 1], [20, 170, 130, 2], [230, 210, 105, 1], [470, 160, 125, 2], [660, 220, 110, 1], [900, 180, 135, 2], [1110, 200, 115, 1], [1330, 170, 120, 2]].map(([x, w, h, tk], i) => (
          <RumahTanah key={i} x={x} y={1290} w={w} h={h} p={p} seed={i + 70} lampu={malam && i % 3 !== 1} tingkat={tk} />
        ))}
        <Kurma x={600} y={1300} s={0.6} p={p} t={t} seed={4} />
        <Kurma x={1180} y={1295} s={0.5} p={p} t={t} seed={5} buah={false} />
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <RumahTanah x={-330} y={1470} w={300} h={210} p={p} seed={91} lampu={malam} tingkat={2} />
        <RumahTanah x={1080} y={1460} w={320} h={200} p={p} seed={93} lampu={malam} tingkat={2} />
        <Kurma x={-60} y={1480} s={0.85} p={p} t={t} seed={6} />
        <Kurma x={1060} y={1470} s={0.8} p={p} t={t} seed={7} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1480 Q 540 1450 ${W + 700} 1490 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={tanah} />
        <path d={`M -700 1650 Q 540 1610 ${W + 700} 1660 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={nada(tanah, -0.07)} />
        {Array.from({length: 9}).map((_, i) => (
          <ellipse key={i} cx={-250 + i * 190} cy={1600 + (i % 3) * 70} rx={24} ry={8} fill={nada(tanah, -0.18)} />
        ))}
        <Sumur x={850} y={1600} s={0.75} p={p} />
        <Gentong x={190} y={1590} s={0.8} p={p} />
        <Gentong x={250} y={1600} s={0.65} p={p} warna="#9a5a30" />
        {malam ? <Pendar cx={540} cy={1520} rx={420} warna="#ffb25a" op={0.15} /> : null}
      </Lapisan>
    </g>
  );
}

/** Ka'bah di lembah Makkah, dikelilingi bukit cadas & rumah tanah. Berhala ditaruh sutradara sebagai properti bila disebut. */
function Kabah({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const tanah = sesuai('#d8b884', p);
  const hitam = sesuai('#18161a', p);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <BukitCadas y={1080} tinggi={480} warna={sesuai('#8e664a', p, 0.45)} seed={181} />
      </Lapisan>
      <Lapisan d={0.25} k={k}>
        <BukitCadas y={1180} tinggi={240} warna={sesuai('#a87a52', p, 0.3)} seed={182} />
        {[-260, -80, 90, 960, 1110, 1290].map((x, i) => (
          <RumahTanah key={i} x={x} y={1200 - (i % 3) * 24} w={110 + (i % 2) * 30} h={80} p={p} seed={i + 120} lampu={malam && i % 2 === 1} />
        ))}
      </Lapisan>
      <Lapisan d={0.45} k={k}>
        {/* pelataran */}
        <ellipse cx={540} cy={1330} rx={900} ry={110} fill={sesuai('#e6cfa2', p, 0.1)} stroke={nada(tanah, -0.15)} strokeWidth={4} />
        {/* Ka'bah: kubus berselubung hitam dengan pita emas */}
        <g transform="translate(540 1320)">
          <path d="M -230 0 L -230 -400 L 120 -400 L 120 0 Z" fill={hitam} stroke={GARIS} strokeWidth={6} />
          <path d="M 120 0 L 120 -400 L 230 -360 L 230 30 Z" fill={nada(hitam, 0.08)} stroke={GARIS} strokeWidth={6} />
          <path d="M -230 -400 L 120 -400 L 230 -360 L -120 -360 Z" fill={nada(hitam, 0.15)} stroke={GARIS} strokeWidth={5} />
          <path d="M -230 -300 L 120 -300 L 120 -268 L -230 -268 Z" fill={sesuai('#d9a93a', p)} stroke={GARIS} strokeWidth={3} />
          <path d="M 120 -300 L 230 -262 L 230 -230 L 120 -268 Z" fill={nada(sesuai('#d9a93a', p), -0.15)} stroke={GARIS} strokeWidth={3} />
          {Array.from({length: 10}).map((_, i) => (
            <path key={i} d={`M ${-215 + i * 34} -284 q 8 -8 16 0 q 8 8 16 0`} stroke={sesuai('#8a6a1a', p)} strokeWidth={2} fill="none" />
          ))}
          {/* pintu emas */}
          <rect x={-40} y={-210} width={70} height={130} rx={4} fill={sesuai('#c8962e', p)} stroke={GARIS} strokeWidth={4} />
          <line x1={-5} x2={-5} y1={-210} y2={-80} stroke={GARIS} strokeWidth={3} />
          {malam ? <Pendar cx={-50} cy={-200} rx={380} warna="#ffd58a" op={0.18} /> : null}
        </g>
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1490 Q 540 1460 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={tanah} />
        <path d={`M -700 1660 Q 540 1620 ${W + 700} 1670 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={nada(tanah, -0.07)} />
        <Gentong x={90} y={1600} s={0.7} p={p} />
        <Kurma x={1120} y={1560} s={0.75} p={p} t={t} seed={8} />
      </Lapisan>
    </g>
  );
}

/** Balairung raja Arab kuno (penyembah berhala): pilar batu, lengkung, tirai, anglo api, permadani, deretan berhala. */
function IstanaArab({p, t, k}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const terang = malam ? 0.6 : 0.95;
  const batu = campur('#c9a878', '#1a1020', 1 - terang);
  const batu2 = nada(batu, -0.14);
  const tirai = campur('#8a1f2b', '#1a1020', 1 - terang);
  const emas = campur('#d9a93a', '#1a1020', 1 - terang);
  const api = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 13) * 0.05;
  const Anglo = ({x, y, s}: {x: number; y: number; s: number}) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -18 0 L -8 -170 L 8 -170 L 18 0 Z" fill={nada(emas, -0.25)} stroke={GARIS} strokeWidth={5} />
      <path d="M -60 -170 Q 0 -130 60 -170 L 50 -200 L -50 -200 Z" fill={emas} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M -44 -200 Q -50 ${-250 - 30 * api} -14 ${-300 * api} Q -4 -250 8 ${-270 * api} Q 24 ${-330 * api} 44 -200 Z`} fill="#ff7a2a" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M -22 -200 Q -24 ${-240 * api} 0 ${-262 * api} Q 22 ${-236 * api} 22 -200 Z`} fill="#ffd25a" />
      <Pendar cx={0} cy={-240} rx={360 * api} warna="#ffb347" op={malam ? 0.5 : 0.25} />
    </g>
  );
  const Pilar = ({x}: {x: number}) => (
    <g transform={`translate(${x} 0)`}>
      <rect x={-46} y={260} width={92} height={1230} fill={batu} stroke={GARIS} strokeWidth={6} />
      <rect x={-46} y={260} width={30} height={1230} fill="#000" opacity={0.12} />
      {[420, 700, 980, 1260].map((y) => <line key={y} x1={-46} x2={46} y1={y} y2={y} stroke={batu2} strokeWidth={4} />)}
      <path d="M -70 260 L 70 260 L 56 220 L -56 220 Z" fill={emas} stroke={GARIS} strokeWidth={5} />
      <rect x={-64} y={1450} width={128} height={44} fill={batu2} stroke={GARIS} strokeWidth={5} />
    </g>
  );
  return (
    <g>
      <Lapisan d={0.2} k={k}>
        <rect x={-700} y={-600} width={W + 1400} height={H + 1200} fill={batu} />
        {Array.from({length: 26}).map((_, i) => (
          <line key={i} x1={-700} x2={W + 700} y1={-200 + i * 70} y2={-200 + i * 70} stroke={batu2} strokeWidth={3} opacity={0.6} />
        ))}
        {/* lengkung terbuka ke langit */}
        {[-260, 540, 1340].map((cx, i) => (
          <g key={i}>
            <path d={`M ${cx - 190} 1300 L ${cx - 190} 640 Q ${cx} 360 ${cx + 190} 640 L ${cx + 190} 1300 Z`} fill={p.langit[1]} stroke={GARIS} strokeWidth={8} />
            <path d={`M ${cx - 190} 1300 L ${cx - 190} 980 L ${cx + 190} 980 L ${cx + 190} 1300 Z`} fill={p.langit[2]} />
            <path d={`M ${cx - 190} 1300 L ${cx - 190} 1160 Q ${cx - 60} 1080 ${cx + 40} 1150 Q ${cx + 120} 1100 ${cx + 190} 1170 L ${cx + 190} 1300 Z`} fill={campur('#b88a5a', '#1a1020', 1 - terang)} />
            {p.bulan && i === 1 ? <circle cx={cx + 60} cy={760} r={40} fill="#f7f3d6" /> : null}
            <path d={`M ${cx - 210} 1300 L ${cx - 210} 640 Q ${cx} 330 ${cx + 210} 640 L ${cx + 210} 1300`} fill="none" stroke={emas} strokeWidth={10} />
          </g>
        ))}
        {/* hiasan pita di atas */}
        <rect x={-700} y={180} width={W + 1400} height={40} fill={emas} stroke={GARIS} strokeWidth={5} />
        {Array.from({length: 30}).map((_, i) => (
          <path key={i} d={`M ${-680 + i * 84} 220 l 42 40 l 42 -40`} fill={tirai} stroke={GARIS} strokeWidth={3} />
        ))}
      </Lapisan>
      <Lapisan d={0.45} k={k}>
        {/* ceruk berhala di belakang singgasana */}
        <g transform="translate(540 1420)">
          <path d="M -260 0 L -260 -520 Q 0 -700 260 -520 L 260 0 Z" fill={nada(batu, -0.3)} stroke={GARIS} strokeWidth={7} />
          <g transform="translate(0 -10) scale(0.9)">
            <DeretanBerhala t={t} />
          </g>
        </g>
        {/* tirai merah */}
        {[-10, 1090].map((x, i) => (
          <path key={i} d={`M ${x - 120} 220 L ${x + 120} 220 Q ${x + 90 + Math.sin(t * 1.5 + i) * 6} 900 ${x + 130} 1480 L ${x - 130} 1480 Q ${x - 90} 900 ${x - 120} 220 Z`} fill={tirai} stroke={GARIS} strokeWidth={6} />
        ))}
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <Pilar x={140} />
        <Pilar x={940} />
        <Anglo x={290} y={1490} s={0.9} />
        <Anglo x={790} y={1490} s={0.9} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <rect x={-700} y={1490} width={W + 1400} height={H} fill={nada(batu, -0.22)} />
        {Array.from({length: 14}).map((_, i) => (
          <line key={i} x1={-700 + i * 200} y1={1490} x2={-1300 + i * 260} y2={H + 600} stroke={nada(batu, -0.32)} strokeWidth={4} />
        ))}
        <path d={`M -700 1490 L ${W + 700} 1490`} stroke={GARIS} strokeWidth={6} />
        {/* permadani */}
        <path d="M 260 1530 L 820 1530 L 980 1900 L 100 1900 Z" fill={tirai} stroke={GARIS} strokeWidth={5} />
        <path d="M 300 1560 L 780 1560 L 920 1870 L 160 1870 Z" fill="none" stroke={emas} strokeWidth={8} />
        {malam ? <Pendar cx={540} cy={1400} rx={600} warna="#ff9a3a" op={0.18} /> : null}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── NEGERI SABA (Yaman kuno) ─────────────────────────
/** Rumah menara khas Yaman: bata lumpur bertingkat, bingkai jendela kapur putih, jendela bulat kaca warna. */
function RumahMenaraAsli({x, y, w, tingkat, p, seed, lampu}: {x: number; y: number; w: number; tingkat: number; p: Palet; seed: number; lampu: boolean}) {
  const tembok = sesuai(['#a8683e', '#b87a48', '#9a5c36', '#c08a58'][seed % 4], p);
  const putih = sesuai('#f4eee2', p);
  const kaca = lampu ? '#ffd27a' : sesuai('#3a2a22', p);
  const tl = 92;
  const h = tingkat * tl;
  const nj = Math.max(1, Math.floor(w / 54));
  return (
    <g>
      <path d={`M ${x} ${y} L ${x + 5} ${y - h} L ${x + w - 5} ${y - h} L ${x + w} ${y} Z`} fill={tembok} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      {/* pagar atap berkapur */}
      <rect x={x + 2} y={y - h - 14} width={w - 4} height={16} fill={putih} stroke={GARIS} strokeWidth={3} />
      {Array.from({length: Math.max(2, Math.floor(w / 30))}).map((_, i, a) => (
        <path key={i} d={`M ${x + 6 + (i * (w - 12)) / a.length} ${y - h - 14} l ${(w - 12) / a.length / 2} -14 l ${(w - 12) / a.length / 2} 14`} fill={putih} stroke={GARIS} strokeWidth={2} />
      ))}
      {Array.from({length: tingkat}).map((_, lt) => (
        <g key={lt}>
          <line x1={x + 4} x2={x + w - 4} y1={y - lt * tl - tl + 6} y2={y - lt * tl - tl + 6} stroke={putih} strokeWidth={5} opacity={0.85} />
          {Array.from({length: nj}).map((_, j) => {
            const cx = x + ((j + 0.5) * w) / nj;
            const cy = y - lt * tl - tl * 0.5;
            if (lt === 0 && j === Math.floor(nj / 2)) return null;
            return (
              <g key={j}>
                <rect x={cx - 15} y={cy - 18} width={30} height={34} fill={putih} stroke={GARIS} strokeWidth={3} />
                <rect x={cx - 9} y={cy - 10} width={18} height={24} fill={kaca} />
                {/* qamariya: jendela setengah lingkaran berkaca warna */}
                <path d={`M ${cx - 13} ${cy - 20} A 13 13 0 0 1 ${cx + 13} ${cy - 20} Z`} fill={lampu ? '#ffb347' : sesuai('#4fa0c8', p)} stroke={GARIS} strokeWidth={2.5} />
              </g>
            );
          })}
        </g>
      ))}
      {/* pintu kayu */}
      <path d={`M ${x + w / 2 - 18} ${y} L ${x + w / 2 - 18} ${y - 56} Q ${x + w / 2} ${y - 74} ${x + w / 2 + 18} ${y - 56} L ${x + w / 2 + 18} ${y} Z`} fill={sesuai('#5a3a22', p)} stroke={GARIS} strokeWidth={3} />
    </g>
  );
}

/** Pohon kemenyan (frankincense) yang meliuk, khas Saba. */
function PohonKemenyanAsli({x, y, s, p, seed}: {x: number; y: number; s: number; p: Palet; seed: number}) {
  const r = acak(seed);
  const daun = sesuai('#5e8a3a', p);
  const batang = sesuai('#8a6a4a', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -10 0 Q -18 -60 -4 -110 Q 10 -150 -20 -190 M 0 -110 Q 30 -140 46 -180 M -6 -150 Q -50 -170 -60 -200" fill="none" stroke={GARIS} strokeWidth={22} strokeLinecap="round" />
      <path d="M -10 0 Q -18 -60 -4 -110 Q 10 -150 -20 -190 M 0 -110 Q 30 -140 46 -180 M -6 -150 Q -50 -170 -60 -200" fill="none" stroke={batang} strokeWidth={14} strokeLinecap="round" />
      {[[-20, -200], [46, -190], [-62, -208], [10, -230]].map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx={38 + r() * 14} ry={20 + r() * 6} fill={nada(daun, (i % 2) * 0.08)} stroke={GARIS} strokeWidth={3} />
      ))}
    </g>
  );
}

/** Pilar-pilar Mahram Bilqis (kuil matahari) di tanah Saba. */
function KuilMatahariAsli({x, y, s, p, t}: {x: number; y: number; s: number; p: Palet; t: number}) {
  const batu = sesuai('#e2c896', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -330 0 L -330 -60 Q 0 -110 330 -60 L 330 0 Z" fill={nada(batu, -0.12)} stroke={GARIS} strokeWidth={5} />
      {Array.from({length: 8}).map((_, i) => (
        <g key={i} transform={`translate(${-280 + i * 80} 0)`}>
          <rect x={-18} y={-360} width={36} height={300} fill={batu} stroke={GARIS} strokeWidth={4} />
          <rect x={-18} y={-360} width={12} height={300} fill="#000" opacity={0.1} />
          <rect x={-26} y={-376} width={52} height={18} fill={nada(batu, -0.08)} stroke={GARIS} strokeWidth={3} />
        </g>
      ))}
      <rect x={-306} y={-394} width={612} height={20} fill={nada(batu, -0.05)} stroke={GARIS} strokeWidth={4} />
      <CakramMatahari x={0} y={-450} r={40} t={t} />
    </g>
  );
}

function NegeriSaba({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const hijau = sesuai('#5fa040', p);
  const hijauTua = nada(hijau, -0.18);
  const air = sesuai('#4f9fc8', p);
  const batu = sesuai('#b8946a', p);
  const tanah = sesuai('#c9a46e', p);
  const alir = (t * 60) % 40;
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.1} k={k}>
        <Pegunungan y={1080} tinggi={520} warna={sesuai('#8a6a58', p, 0.5)} seed={311} puncak={6} />
      </Lapisan>
      <Lapisan d={0.18} k={k}>
        <BukitCadas y={1120} tinggi={300} warna={sesuai('#9c7552', p, 0.32)} seed={312} />
        {/* Bendungan Ma'rib: tembok batu raksasa membendung danau */}
        <rect x={-700} y={960} width={W + 1400} height={70} fill={nada(air, 0.05)} />
        <path d={`M -700 975 Q 540 965 ${W + 700} 975`} stroke="#fff" strokeWidth={4} opacity={0.4} fill="none" />
        <rect x={-300} y={1010} width={1680} height={110} fill={batu} stroke={GARIS} strokeWidth={6} />
        {Array.from({length: 4}).map((_, r) => (
          <line key={r} x1={-300} x2={1380} y1={1035 + r * 24} y2={1035 + r * 24} stroke={nada(batu, -0.18)} strokeWidth={3} />
        ))}
        {Array.from({length: 30}).map((_, i) => (
          <line key={i} x1={-290 + i * 58 + ((i % 2) * 20)} x2={-290 + i * 58 + ((i % 2) * 20)} y1={1012} y2={1118} stroke={nada(batu, -0.14)} strokeWidth={2} opacity={0.6} />
        ))}
        {/* pintu air: air tercurah ke kanal */}
        {[180, 900].map((x, i) => (
          <g key={i}>
            <rect x={x - 40} y={1000} width={80} height={120} fill={nada(batu, -0.25)} stroke={GARIS} strokeWidth={5} />
            <rect x={x - 26} y={1030} width={52} height={150} fill={air} opacity={0.9} />
            {[0, 1, 2].map((j) => (
              <line key={j} x1={x - 18 + j * 18} x2={x - 18 + j * 18} y1={1030 + ((alir + j * 13) % 40)} y2={1060 + ((alir + j * 13) % 40)} stroke="#fff" strokeWidth={4} opacity={0.7} />
            ))}
          </g>
        ))}
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        {/* dua kebun di kanan & kiri: sawah bertingkat (terasering) yang hijau subur */}
        {[-1, 1].map((sisi) =>
          Array.from({length: 5}).map((_, i) => {
            const x0 = sisi < 0 ? -700 : 640 + i * 40;
            const x1 = sisi < 0 ? 440 - i * 40 : W + 700;
            const y = 1130 + i * 46;
            return (
              <g key={`${sisi}-${i}`}>
                <rect x={x0} y={y} width={x1 - x0} height={50} fill={i % 2 ? hijau : nada(hijau, 0.06)} stroke={GARIS} strokeWidth={3} />
                <rect x={x0} y={y + 40} width={x1 - x0} height={10} fill={nada(tanah, -0.1)} />
                {Array.from({length: 6}).map((_, j) => (
                  <ellipse key={j} cx={sisi < 0 ? x1 - 60 - j * 150 : x0 + 60 + j * 150} cy={y + 18} rx={30} ry={16} fill={hijauTua} stroke={GARIS} strokeWidth={2} />
                ))}
              </g>
            );
          }),
        )}
        {/* kanal irigasi dari bendungan */}
        <path d={`M 160 1120 Q 300 1260 470 1330 L 610 1330 Q 780 1260 920 1120 L 880 1120 Q 760 1240 600 1300 L 480 1300 Q 330 1240 200 1120 Z`} fill={air} stroke={GARIS} strokeWidth={3} />
      </Lapisan>
      <Lapisan d={0.45} k={k}>
        {/* kota Ma'rib: rumah-rumah menara & kuil matahari */}
        <KuilMatahari x={540} y={1360} s={0.62} p={p} t={t} />
        {[[-360, 130, 5], [-210, 110, 4], [-90, 100, 6], [80, 0, 0], [860, 110, 5], [990, 130, 6], [1140, 120, 4], [1270, 110, 5]].map(([x, w, tk], i) =>
          tk ? <RumahMenara key={i} x={x} y={1380} w={w} tingkat={tk} p={p} seed={i + 5} lampu={malam && i % 2 === 0} /> : null,
        )}
        <rect x={-700} y={1378} width={W + 1400} height={40} fill={sesuai('#b8925c', p, 0.1)} />
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <RumahMenara x={-300} y={1500} w={200} tingkat={6} p={p} seed={21} lampu={malam} />
        <RumahMenara x={1150} y={1500} w={210} tingkat={7} p={p} seed={22} lampu={malam} />
        <Kurma x={-40} y={1500} s={0.8} p={p} t={t} seed={31} />
        <Kurma x={1110} y={1495} s={0.85} p={p} t={t} seed={32} />
        <PohonKemenyan x={200} y={1500} s={0.9} p={p} seed={41} />
        <PohonKemenyan x={880} y={1500} s={1} p={p} seed={42} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1490 Q 540 1460 ${W + 700} 1500 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={tanah} />
        {/* jalan batu menuju kota */}
        <path d={`M 360 1490 L 720 1490 L 980 ${H + 100} L 100 ${H + 100} Z`} fill={nada(tanah, -0.12)} />
        {Array.from({length: 8}).map((_, r) =>
          Array.from({length: 6}).map((_, c) => {
            const y = 1510 + r * 52;
            const lebar = 360 + (r / 8) * 560;
            const x = 540 - lebar / 2 + ((c + 0.5 + (r % 2) * 0.5) * lebar) / 6.5;
            return <rect key={`${r}-${c}`} x={x - 26 - r * 3} y={y} width={52 + r * 6} height={34} rx={8} fill={nada(tanah, -0.04)} stroke={nada(tanah, -0.25)} strokeWidth={3} />;
          }),
        )}
        {/* rumput di tepi */}
        <path d={`M -700 1600 Q 100 1560 300 1600 L 160 ${H + 600} L -700 ${H + 600} Z`} fill={hijau} opacity={0.85} />
        <path d={`M ${W + 700} 1600 Q 980 1560 780 1600 L 920 ${H + 600} L ${W + 700} ${H + 600} Z`} fill={hijau} opacity={0.85} />
        <Gentong x={160} y={1640} s={0.8} p={p} />
        {malam ? <Pendar cx={540} cy={1400} rx={520} warna="#ffb25a" op={0.14} /> : null}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── ISTANA RATU BALQIS (Saba) ─────────────────────────
/** Balairung Ratu Balqis: marmer zamrud & emas, jendela matahari, tirai hijau, pedupaan kemenyan, bertabur berlian. */
function IstanaSaba({p, t, k}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const terang = malam ? 0.62 : 1;
  const gelap = '#081a14';
  const zamrud = campur('#127a54', gelap, 1 - terang);
  const zamrud2 = nada(zamrud, -0.16);
  const marmer = campur('#f2efe6', gelap, 1 - terang);
  const emas = campur('#e0b245', gelap, 1 - terang);
  const asap = (i: number) => {
    const f = (t * 0.5 + i * 0.33) % 1;
    return {y: -200 - f * 260, op: 0.45 * (1 - f), r: 14 + f * 30, x: Math.sin(t * 2 + i * 2) * 16};
  };
  const Pedupaan = ({x, y, s}: {x: number; y: number; s: number}) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -16 0 L -8 -150 L 8 -150 L 16 0 Z" fill={nada(emas, -0.25)} stroke={GARIS} strokeWidth={5} />
      <path d="M -54 -150 Q 0 -110 54 -150 L 44 -184 L -44 -184 Z" fill={emas} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      <path d="M -30 -184 Q 0 -214 30 -184 Z" fill={zamrud} stroke={GARIS} strokeWidth={4} />
      <Berlian x={0} y={-162} r={9} t={t} f={x} />
      {[0, 1, 2].map((i) => {
        const a = asap(i);
        return <circle key={i} cx={a.x} cy={a.y} r={a.r} fill="#f4efe6" opacity={a.op} />;
      })}
      <Pendar cx={0} cy={-190} rx={200} warna="#ffcf7a" op={malam ? 0.4 : 0.15} />
    </g>
  );
  const Pilar = ({x}: {x: number}) => (
    <g transform={`translate(${x} 0)`}>
      <rect x={-48} y={250} width={96} height={1240} fill={marmer} stroke={GARIS} strokeWidth={6} />
      <rect x={-48} y={250} width={30} height={1240} fill="#000" opacity={0.08} />
      {/* urat marmer hijau */}
      <path d="M -30 400 Q 10 520 -20 640 Q 20 760 -10 900 Q 24 1050 -24 1200" fill="none" stroke={zamrud} strokeWidth={3} opacity={0.35} />
      {[520, 900, 1280].map((y) => (
        <g key={y}>
          <rect x={-50} y={y} width={100} height={34} fill={zamrud} stroke={GARIS} strokeWidth={4} />
          <Berlian x={0} y={y + 17} r={10} t={t} f={x + y} />
        </g>
      ))}
      <path d="M -76 250 L 76 250 L 60 206 L -60 206 Z" fill={emas} stroke={GARIS} strokeWidth={5} />
      <rect x={-68} y={1450} width={136} height={44} fill={emas} stroke={GARIS} strokeWidth={5} />
    </g>
  );
  return (
    <g>
      <Lapisan d={0.2} k={k}>
        <rect x={-700} y={-600} width={W + 1400} height={H + 1200} fill={zamrud} />
        {/* panel marmer hijau berurat */}
        {Array.from({length: 18}).map((_, i) => (
          <g key={i}>
            <rect x={-680 + i * 150} y={300} width={130} height={1180} fill={zamrud2} opacity={0.35} />
            <path d={`M ${-660 + i * 150} ${360 + (i % 3) * 60} q 40 120 10 240 q 50 120 0 300`} fill="none" stroke="#7fdcb4" strokeWidth={2} opacity={0.25} />
          </g>
        ))}
        {/* jendela lengkung ke langit */}
        {[-180, 1260].map((cx, i) => (
          <g key={i}>
            <path d={`M ${cx - 150} 1250 L ${cx - 150} 700 Q ${cx} 460 ${cx + 150} 700 L ${cx + 150} 1250 Z`} fill={p.langit[1]} stroke={GARIS} strokeWidth={8} />
            <path d={`M ${cx - 150} 1250 L ${cx - 150} 1020 L ${cx + 150} 1020 L ${cx + 150} 1250 Z`} fill={p.langit[2]} />
            <path d={`M ${cx - 170} 1250 L ${cx - 170} 700 Q ${cx} 430 ${cx + 170} 700 L ${cx + 170} 1250`} fill="none" stroke={emas} strokeWidth={10} />
          </g>
        ))}
        {/* jendela matahari besar berkaca warna di belakang singgasana */}
        <g transform="translate(540 640)">
          <circle r={250} fill={emas} stroke={GARIS} strokeWidth={8} />
          <circle r={222} fill={malam ? '#2a4a6a' : '#ffe9a8'} stroke={GARIS} strokeWidth={5} />
          <g transform={`rotate(${t * 4})`}>
            {Array.from({length: 12}).map((_, i) => (
              <path key={i} transform={`rotate(${i * 30})`} d="M -26 -80 L 0 -220 L 26 -80 Z" fill={i % 2 ? (malam ? '#3a6a5a' : '#7ad6a8') : malam ? '#6a5a2a' : '#ffc84a'} stroke={GARIS} strokeWidth={3} />
            ))}
          </g>
          <CakramMatahari r={70} t={t} />
          {Array.from({length: 12}).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return <Berlian key={i} x={Math.cos(a) * 236} y={Math.sin(a) * 236} r={11} t={t} f={i} />;
          })}
          {malam ? null : <Pendar cx={0} cy={0} rx={520} warna="#fff2b0" op={0.25} />}
        </g>
        {/* pita emas atas bertabur berlian */}
        <rect x={-700} y={170} width={W + 1400} height={44} fill={emas} stroke={GARIS} strokeWidth={5} />
        {Array.from({length: 22}).map((_, i) => <Berlian key={i} x={-660 + i * 120} y={192} r={12} t={t} f={i * 1.3} />)}
        {Array.from({length: 30}).map((_, i) => (
          <path key={i} d={`M ${-680 + i * 84} 214 l 42 40 l 42 -40`} fill={zamrud2} stroke={GARIS} strokeWidth={3} />
        ))}
      </Lapisan>
      <Lapisan d={0.45} k={k}>
        {/* tirai sutra hijau berpinggir emas */}
        {[-20, 1100].map((x, i) => (
          <g key={i}>
            <path d={`M ${x - 130} 214 L ${x + 130} 214 Q ${x + 96 + Math.sin(t * 1.5 + i) * 6} 900 ${x + 140} 1480 L ${x - 140} 1480 Q ${x - 96} 900 ${x - 130} 214 Z`} fill={nada(zamrud, 0.12)} stroke={GARIS} strokeWidth={6} />
            <path d={`M ${x + (i ? -128 : 128)} 214 Q ${x + (i ? -96 : 96)} 900 ${x + (i ? -138 : 138)} 1480`} fill="none" stroke={emas} strokeWidth={12} />
            {[400, 700, 1000, 1300].map((y, j) => <Berlian key={j} x={x + (i ? -112 : 112)} y={y} r={10} t={t} f={j + i * 5} />)}
          </g>
        ))}
        {/* lampu gantung emas */}
        {[300, 780].map((x, i) => (
          <g key={i}>
            <line x1={x} x2={x} y1={214} y2={420} stroke={emas} strokeWidth={5} />
            <path d={`M ${x - 46} 420 Q ${x} 500 ${x + 46} 420 Z`} fill={emas} stroke={GARIS} strokeWidth={4} />
            <circle cx={x} cy={452} r={16} fill="#ffe08a" />
            <Berlian x={x} y={496} r={12} t={t} f={i * 4} />
            <Pendar cx={x} cy={450} rx={240} warna="#ffd98a" op={malam ? 0.4 : 0.15} />
          </g>
        ))}
      </Lapisan>
      <Lapisan d={0.7} k={k}>
        <Pilar x={130} />
        <Pilar x={950} />
        <Pedupaan x={300} y={1490} s={0.9} />
        <Pedupaan x={780} y={1490} s={0.9} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        {/* lantai marmer mengilap kotak-kotak hijau-putih */}
        <rect x={-700} y={1490} width={W + 1400} height={H} fill={marmer} />
        {Array.from({length: 9}).map((_, r) =>
          Array.from({length: 16}).map((_, c) => {
            if ((r + c) % 2) return null;
            const y0 = 1490 + r * r * 6 + r * 28;
            const y1 = 1490 + (r + 1) * (r + 1) * 6 + (r + 1) * 28;
            const sx = (y: number) => 1 + (y - 1490) / 300;
            const xa = (cc: number, y: number) => 540 + (cc - 8) * 110 * sx(y);
            return <path key={`${r}-${c}`} d={`M ${xa(c, y0)} ${y0} L ${xa(c + 1, y0)} ${y0} L ${xa(c + 1, y1)} ${y1} L ${xa(c, y1)} ${y1} Z`} fill={zamrud} opacity={0.85} />;
          }),
        )}
        <path d={`M -700 1490 L ${W + 700} 1490`} stroke={emas} strokeWidth={8} />
        {/* pantulan cahaya pada lantai */}
        <ellipse cx={540} cy={1600} rx={520} ry={60} fill="#fff" opacity={0.16} />
        {/* permadani hijau berpinggir emas */}
        <path d="M 290 1530 L 790 1530 L 960 1900 L 120 1900 Z" fill={nada(zamrud, -0.1)} stroke={GARIS} strokeWidth={5} />
        <path d="M 326 1560 L 754 1560 L 904 1870 L 176 1870 Z" fill="none" stroke={emas} strokeWidth={8} />
        {[1620, 1740].map((y, i) => <Berlian key={i} x={540} y={y} r={14} t={t} f={i + 50} />)}
        {Array.from({length: 10}).map((_, i) => {
          const k2 = Math.max(0, Math.sin(t * 2.4 + i * 1.9));
          return <Kilau key={i} x={(i * 197) % 1080} y={1520 + ((i * 131) % 380)} r={22} k={k2 * 0.8} />;
        })}
        {malam ? <Pendar cx={540} cy={1400} rx={600} warna="#ffcf7a" op={0.14} /> : null}
      </Lapisan>
    </g>
  );
}


// ───────────────────────── ISTANA KACA NABI SULAIMAN (ash-sharh) ─────────────────────────
function Ikan({x, y, s, warna, t, arah, f}: {x: number; y: number; s: number; warna: string; t: number; arah: number; f: number}) {
  const ekor = Math.sin(t * 9 + f) * 10;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * arah} ${s})`}>
      <path d={`M -46 0 L -80 ${-22 + ekor} L -74 0 L -80 ${22 + ekor} Z`} fill={nada(warna, -0.15)} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
      <path d="M -52 0 Q -20 -30 30 -10 Q 48 0 30 10 Q -20 30 -52 0 Z" fill={warna} stroke={GARIS} strokeWidth={3.5} />
      <path d="M -10 -18 Q 0 -34 14 -16" fill={nada(warna, -0.1)} stroke={GARIS} strokeWidth={2.5} />
      <path d="M -24 -8 Q -14 0 -24 10 M -8 -12 Q 2 0 -8 14" fill="none" stroke={nada(warna, -0.25)} strokeWidth={2.5} />
      <circle cx={22} cy={-3} r={5} fill="#fff" stroke={GARIS} strokeWidth={2} />
      <circle cx={23} cy={-3} r={2.5} fill={GARIS} />
    </g>
  );
}

function IstanaKaca({p, t, k}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const terang = malam ? 0.6 : 1;
  const gelap = '#0a1424';
  const marmer = campur('#f5f2ea', gelap, 1 - terang);
  const marmer2 = nada(marmer, -0.08);
  const emas = campur('#e0b245', gelap, 1 - terang);
  const kristal = campur('#bfe6f5', gelap, 1 - terang);
  const air = campur('#2f8fc4', gelap, (1 - terang) * 0.8);
  const airDalam = nada(air, -0.22);
  const LANTAI = 1490;
  const IKAN: Array<[number, number, number, string, number]> = [
    [0, 1580, 0.9, '#ff8a2a', 70], [500, 1660, 0.75, '#ffd23a', -55], [900, 1760, 1, '#e84a3a', 45], [200, 1840, 0.8, '#7ad0ff', -65],
    [700, 1610, 0.6, '#ffffff', 80], [1100, 1700, 0.85, '#ff9ab0', -40], [350, 1730, 0.7, '#ffb347', 60], [800, 1880, 0.9, '#9adf6a', -50],
  ];
  return (
    <g>
      <Lapisan d={0.2} k={k}>
        <rect x={-700} y={-600} width={W + 1400} height={H + 1200} fill={marmer} />
        {Array.from({length: 26}).map((_, i) => (
          <line key={i} x1={-700} x2={W + 700} y1={-200 + i * 70} y2={-200 + i * 70} stroke={marmer2} strokeWidth={3} opacity={0.6} />
        ))}
        {/* jendela-jendela lengkung tinggi ke taman & langit */}
        {[-240, 540, 1320].map((cx, i) => (
          <g key={i}>
            <path d={`M ${cx - 180} 1300 L ${cx - 180} 620 Q ${cx} 360 ${cx + 180} 620 L ${cx + 180} 1300 Z`} fill={p.langit[1]} stroke={GARIS} strokeWidth={8} />
            <path d={`M ${cx - 180} 1300 L ${cx - 180} 1000 L ${cx + 180} 1000 L ${cx + 180} 1300 Z`} fill={p.langit[2]} />
            <path d={`M ${cx - 180} 1300 L ${cx - 180} 1170 Q ${cx - 90} 1110 ${cx} 1160 Q ${cx + 90} 1100 ${cx + 180} 1170 L ${cx + 180} 1300 Z`} fill={campur('#4f9a50', gelap, 1 - terang)} />
            {p.bulan && i === 1 ? <circle cx={cx + 60} cy={720} r={40} fill="#f7f3d6" /> : null}
            <path d={`M ${cx - 200} 1300 L ${cx - 200} 620 Q ${cx} 330 ${cx + 200} 620 L ${cx + 200} 1300`} fill="none" stroke={emas} strokeWidth={10} />
            <line x1={cx} x2={cx} y1={470} y2={1300} stroke={emas} strokeWidth={5} opacity={0.7} />
          </g>
        ))}
        <rect x={-700} y={170} width={W + 1400} height={44} fill={emas} stroke={GARIS} strokeWidth={5} />
        {Array.from({length: 30}).map((_, i) => (
          <path key={i} d={`M ${-680 + i * 84} 214 l 42 36 l 42 -36`} fill={campur('#2a6aa8', gelap, 1 - terang)} stroke={GARIS} strokeWidth={3} />
        ))}
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        {/* pilar kristal bening berbingkai emas */}
        {[130, 950].map((x, i) => (
          <g key={i}>
            <rect x={x - 50} y={250} width={100} height={1240} fill={kristal} opacity={0.85} stroke={GARIS} strokeWidth={6} />
            <rect x={x - 30} y={250} width={14} height={1240} fill="#fff" opacity={0.6} />
            <rect x={x + 18} y={250} width={8} height={1240} fill="#fff" opacity={0.35} />
            <path d={`M ${x - 78} 250 L ${x + 78} 250 L ${x + 62} 206 L ${x - 62} 206 Z`} fill={emas} stroke={GARIS} strokeWidth={5} />
            <rect x={x - 70} y={1446} width={140} height={44} fill={emas} stroke={GARIS} strokeWidth={5} />
          </g>
        ))}
      </Lapisan>
      <Lapisan d={1} k={k}>
        {/* sungai yang mengalir DI BAWAH lantai kaca */}
        <rect x={-700} y={LANTAI} width={W + 1400} height={H} fill={air} />
        <rect x={-700} y={LANTAI + 260} width={W + 1400} height={H} fill={airDalam} opacity={0.6} />
        {/* dasar sungai: kerikil & rumput air */}
        {Array.from({length: 26}).map((_, i) => (
          <ellipse key={i} cx={-200 + ((i * 97) % 1500)} cy={1880 + (i % 3) * 14} rx={22 + (i % 4) * 6} ry={10} fill={campur(['#c8b89a', '#9a8a70', '#d8cfb8'][i % 3], air, 0.35)} stroke={GARIS} strokeWidth={2} />
        ))}
        {Array.from({length: 9}).map((_, i) => {
          const x = -60 + i * 150;
          const g = Math.sin(t * 1.6 + i) * 14;
          return <path key={i} d={`M ${x} 1910 Q ${x - 14 + g} 1830 ${x + g} 1760 M ${x + 14} 1910 Q ${x + 24 + g} 1850 ${x + 18 + g * 1.2} 1790`} fill="none" stroke={campur('#3f9a5a', air, 0.25)} strokeWidth={9} strokeLinecap="round" />;
        })}
        {/* arus air */}
        {Array.from({length: 12}).map((_, i) => {
          const y = LANTAI + 40 + (i % 6) * 62;
          const x = -300 + (((i * 233) + t * 90) % 1700);
          return <path key={i} d={`M ${x} ${y} q 40 -12 80 0 t 80 0`} fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.35} strokeLinecap="round" />;
        })}
        {/* ikan-ikan berenang */}
        {IKAN.map(([x0, y, s, w, v], i) => {
          const x = -200 + ((((x0 + t * v) % 1500) + 1500) % 1500);
          return <Ikan key={i} x={x} y={y + Math.sin(t * 1.5 + i) * 10} s={s} warna={w} t={t} arah={v > 0 ? 1 : -1} f={i} />;
        })}
        {/* lantai kaca bening: sambungan ubin kaca & kilau pantulan */}
        <rect x={-700} y={LANTAI} width={W + 1400} height={H} fill="#e8f7ff" opacity={0.16} />
        {Array.from({length: 7}).map((_, r) => {
          const y = LANTAI + r * r * 8 + r * 34;
          return <line key={r} x1={-700} x2={W + 700} y1={y} y2={y} stroke="#ffffff" strokeWidth={3} opacity={0.55} />;
        })}
        {Array.from({length: 17}).map((_, c) => (
          <line key={c} x1={540 + (c - 8) * 120} y1={LANTAI} x2={540 + (c - 8) * 120 * 3.4} y2={H + 200} stroke="#ffffff" strokeWidth={3} opacity={0.5} />
        ))}
        {[0, 1, 2].map((i) => {
          const x = -300 + ((i * 520 + t * 30) % 1700);
          return <path key={i} d={`M ${x} ${LANTAI + 10} L ${x + 90} ${LANTAI + 10} L ${x - 60} ${H} L ${x - 150} ${H} Z`} fill="#ffffff" opacity={0.14} />;
        })}
        <path d={`M -700 ${LANTAI} L ${W + 700} ${LANTAI}`} stroke={emas} strokeWidth={10} />
        {Array.from({length: 8}).map((_, i) => (
          <Kilau key={i} x={(i * 173 + 60) % 1080} y={LANTAI + 40 + ((i * 89) % 360)} r={20} k={Math.max(0, Math.sin(t * 2.4 + i * 1.7)) * 0.8} />
        ))}
        {malam ? <Pendar cx={540} cy={1400} rx={600} warna="#bfe6ff" op={0.12} /> : null}
      </Lapisan>
    </g>
  );
}


// ───────────────────────── LAUT LEPAS (tengah samudra) ─────────────────────────
function LautLepas({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const badai = (p.awan ?? 0) > 0.7;
  const amp = badai ? 1.8 : 1;
  const laut = sesuai('#24709f', p, 0.1);
  const lautJauh = sesuai('#3f86b4', p, 0.35);
  const busa = sesuai('#eef8ff', p, 0.1);
  const gelombang = (y: number, a: number, panjang: number, cepat: number, fase: number) => {
    let d = `M -700 ${y}`;
    for (let x = -700; x <= W + 700; x += panjang / 2) {
      const yy = y + Math.sin((x / panjang) * Math.PI * 2 + t * cepat + fase) * a;
      d += ` Q ${x + panjang / 4} ${yy - a * 0.9} ${x + panjang / 2} ${y + Math.sin(((x + panjang / 2) / panjang) * Math.PI * 2 + t * cepat + fase) * a}`;
    }
    return d;
  };
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.15} k={k}>
        <rect x={-700} y={1000} width={W + 1400} height={H} fill={lautJauh} />
        {p.bulan ? <rect x={680} y={1000} width={200} height={700} fill="#f7f3d6" opacity={0.1} /> : null}
        {Array.from({length: 14}).map((_, i) => (
          <path key={i} d={`M ${-600 + ((i * 197 + t * 25) % 2400)} ${1030 + (i % 5) * 40} q 24 -10 48 0`} stroke={nada(lautJauh, 0.3)} strokeWidth={4} fill="none" strokeLinecap="round" />
        ))}
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <path d={`${gelombang(1200, 26 * amp, 380, 1.3, 0)} L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={nada(laut, 0.12)} />
        <path d={gelombang(1200, 26 * amp, 380, 1.3, 0)} fill="none" stroke={busa} strokeWidth={5} opacity={0.5} />
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        <path d={`${gelombang(1330, 38 * amp, 460, 1.6, 1.3)} L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={nada(laut, 0.04)} />
        <path d={gelombang(1330, 38 * amp, 460, 1.6, 1.3)} fill="none" stroke={busa} strokeWidth={7} opacity={0.6} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`${gelombang(1460, 30 * amp, 520, 1.9, 2.1)} L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={laut} />
        <path d={gelombang(1460, 30 * amp, 520, 1.9, 2.1)} fill="none" stroke={busa} strokeWidth={8} opacity={0.7} />
        <rect x={-700} y={1720} width={W + 1400} height={H} fill={nada(laut, -0.12)} opacity={0.6} />
        {Array.from({length: 10}).map((_, i) => (
          <path key={i} d={`M ${-500 + ((i * 263 + t * 60) % 2200)} ${1560 + (i % 4) * 80} q 30 -12 60 0 t 60 0`} stroke={busa} strokeWidth={5} fill="none" opacity={0.45} strokeLinecap="round" />
        ))}
      </Lapisan>
    </g>
  );
}


// ───────────────────────── PERKEMAHAN ─────────────────────────
/** Api unggun lengkap: lingkar batu + kayu + nyala + pendar di tanah. */
function ApiUnggunAsli({x, y, s, t, malam, poci = false}: {x: number; y: number; s: number; t: number; malam: boolean; poci?: boolean}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {malam ? <Pendar cx={0} cy={-20} rx={620} ry={300} warna="#ff9d3b" op={0.55} /> : null}
      <LingkarBatu />
      <path d="M -80 6 L 80 -18 M -80 -18 L 80 6" stroke="#5a3a24" strokeWidth={20} strokeLinecap="round" />
      <Api t={t} s={0.75} />
      {poci ? (
        <g transform="translate(92 -18)">
          <path d="M -22 0 Q -30 -40 -10 -56 L 10 -56 Q 30 -40 22 0 Z" fill="#c9a24a" stroke={GARIS} strokeWidth={4} />
          <path d="M -8 -56 L 0 -78 L 8 -56 M 22 -36 Q 44 -50 40 -70" stroke={GARIS} strokeWidth={4} fill="none" />
        </g>
      ) : null}
    </g>
  );
}

function Perkemahan({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.6;
  const rumput = sesuai('#6a9a48', p);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.12} k={k}>
        <Pegunungan y={1150} tinggi={460} warna={sesuai('#7088a0', p, 0.5)} seed={301} puncak={4} />
      </Lapisan>
      <Lapisan d={0.28} k={k}>
        <path d={`M -700 1230 Q 100 1150 600 1220 Q 1000 1170 ${W + 700} 1230 L ${W + 700} 1500 L -700 1500 Z`} fill={sesuai('#4f7a44', p, 0.25)} />
        {Array.from({length: 16}).map((_, i) => (
          <Pinus key={i} x={-420 + i * 130 + (i % 3) * 20} y={1250 + (i % 2) * 18} s={0.5 + (i % 3) * 0.08} warna={sesuai('#2f5a3a', p, 0.2)} />
        ))}
      </Lapisan>
      <Lapisan d={0.55} k={k}>
        <path d={`M -700 1330 Q 540 1290 ${W + 700} 1335 L ${W + 700} 1600 L -700 1600 Z`} fill={sesuai('#76a253', p, 0.1)} />
        <g transform="translate(330 1372)">
          <KemahKanvas warna={sesuai('#3f7fb0', p)} malam={malam} s={0.75} />
        </g>
        <g transform="translate(560 1352)">
          <KemahKanvas warna={sesuai('#c9a24a', p)} malam={malam} s={0.55} />
        </g>
        <g transform="translate(790 1368)">
          <KemahKanvas warna={sesuai('#5f8a3a', p)} malam={malam} s={0.7} />
        </g>
        {/* tiang bendera segitiga */}
        <path d="M 980 1372 L 980 1180" stroke="#5a3a24" strokeWidth={6} />
        <path d={`M 980 1184 L ${1050 + Math.sin(t * 3) * 6} 1204 L 980 1224 Z`} fill={sesuai('#c0392b', p)} stroke={GARIS} strokeWidth={3} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1440 Q 540 1400 ${W + 700} 1450 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={rumput} />
        <path d={`M -700 1700 Q 540 1660 ${W + 700} 1710 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={nada(rumput, -0.08)} />
        {/* tanah lapang di tengah */}
        <ellipse cx={540} cy={1585} rx={460} ry={110} fill={sesuai('#a8875a', p)} opacity={0.85} />
        <Rumput y={1460} warna={sesuai('#5a8a3a', p)} seed={303} t={t} padat={50} tinggi={40} />
        {/* tali jemuran antara dua tiang */}
        <path d="M 400 1460 L 400 1250 M 690 1456 L 690 1250" stroke="#6b4a2e" strokeWidth={9} />
        <path d="M 400 1262 Q 545 1300 690 1262" stroke="#d8d0c0" strokeWidth={3} fill="none" />
        <path d={`M 450 1278 l 0 56 l 54 4 l 2 -54 Z`} fill={sesuai('#c0392b', p)} stroke={GARIS} strokeWidth={3} />
        <path d={`M 580 1284 l 2 50 l 50 -2 l -2 -50 Z`} fill={sesuai('#e8e0d0', p)} stroke={GARIS} strokeWidth={3} />
        {/* lentera di tiang */}
        <g transform="translate(690 1272)">
          {malam ? <Pendar cx={0} cy={20} rx={90} warna="#ffd27a" op={0.8} /> : null}
          <rect x={-14} y={4} width={28} height={36} rx={6} fill={malam ? '#ffd27a' : '#e8c070'} stroke={GARIS} strokeWidth={3} />
          <path d="M -16 4 L 0 -10 L 16 4" stroke={GARIS} strokeWidth={3} fill="#3a2a1e" />
        </g>
        {/* tenda besar di kiri & kanan depan */}
        {/* tenda besar (setinggi orang dewasa lebih) di kiri & kanan */}
        <g transform="translate(20 1440)">
          <KemahKanvas warna={sesuai('#d9822b', p)} malam={malam} s={1.6} />
        </g>
        <g transform="translate(1065 1432)">
          <g transform="scale(-1 1)">
            <KemahKanvas warna={sesuai('#4f8a5a', p)} malam={malam} s={1.5} />
          </g>
        </g>
        {/* tumpukan kayu bakar */}
        <g transform="translate(330 1560)">
          {[0, 1, 2].map((i) => (
            <rect key={i} x={-50 + i * 14} y={-14 - i * 14} width={90 - i * 20} height={16} rx={8} fill="#7a5232" stroke={GARIS} strokeWidth={3} />
          ))}
        </g>
        <ApiUnggun x={540} y={1545} s={0.85} t={t} malam={malam} />
      </Lapisan>
    </g>
  );
}

function KemahGurun({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.6;
  const pasir = '#e8c080';
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.13} k={k}>
        <BukitCadas y={1170} tinggi={300} warna={sesuai('#b8885a', p, 0.45)} seed={311} />
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        <path d={`M -700 1270 Q -100 1170 400 1260 Q 900 1170 ${W + 700} 1270 L ${W + 700} 1600 L -700 1600 Z`} fill={sesuai('#dcae72', p, 0.18)} />
        <g transform="translate(80 1290)">
          <KemahBadui malam={malam} s={0.3} t={t} />
        </g>
        <g transform="translate(760 1282)">
          <KemahBadui malam={malam} s={0.34} t={t} />
        </g>
        <Kurma x={1010} y={1290} s={0.55} p={p} t={t} seed={312} />
        <Kurma x={300} y={1300} s={0.42} p={p} t={t} seed={313} buah={false} />
        {/* unta-unta ditambat di belakang kemah */}
        <g transform="translate(900 1336) scale(-0.42 0.42)">
          <Unta t={0} gerak={0} />
        </g>
        <g transform="translate(760 1318) scale(0.32 0.32)">
          <Unta t={0} gerak={0} />
        </g>
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1430 Q 200 1380 700 1440 T ${W + 700} 1430 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai(pasir, p)} />
        <path d={`M -700 1690 Q 300 1640 800 1700 T ${W + 700} 1690 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={sesuai('#d8ac68', p)} />
        {Array.from({length: 5}).map((_, i) => (
          <path key={i} d={`M ${-200 + i * 320} ${1640 + (i % 2) * 50} q 60 -14 120 0`} stroke={nada(sesuai(pasir, p), -0.15)} strokeWidth={4} fill="none" />
        ))}
        {/* kemah Badui besar di kiri (lebih tinggi dari orang dewasa) */}
        <g transform="translate(90 1450)">
          <KemahBadui malam={malam} s={1.8} t={t} />
        </g>
        {/* pelana & gentong air di kanan */}
        <g transform="translate(900 1470)">
          <ellipse cx={0} cy={0} rx={90} ry={18} fill="#2a2018" opacity={0.3} />
          <path d="M -70 0 Q -80 -70 -30 -80 L 30 -80 Q 80 -70 70 0 Z" fill={sesuai('#a0522d', p)} stroke={GARIS} strokeWidth={4} />
          <path d="M -60 -40 L 60 -40" stroke={sesuai('#e0b048', p)} strokeWidth={5} strokeDasharray="10 8" />
          <path d="M 100 0 Q 80 -60 110 -90 L 150 -90 Q 180 -60 160 0 Z" fill={sesuai('#b86a3a', p)} stroke={GARIS} strokeWidth={4} />
        </g>
        {/* permadani di depan kemah */}
        <path d="M 280 1600 L 340 1530 L 760 1530 L 810 1600 Z" fill={sesuai('#8a1f24', p)} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 310 1588 L 785 1588 M 345 1544 L 755 1544" stroke={sesuai('#e0b048', p)} strokeWidth={4} strokeDasharray="14 10" />
        <ApiUnggun x={545} y={1610} s={0.8} t={t} malam={malam} poci />
      </Lapisan>
    </g>
  );
}


// ───────────────────────── MASJID (jauh, dekat, dalam) ─────────────────────────
/** Bulan sabit emas di puncak kubah/menara. */
function BulanSabit({x, y, r, warna}: {x: number; y: number; r: number; warna: string}) {
  return <path transform={`translate(${x} ${y}) rotate(-20)`} d={`M 0 ${-r} A ${r} ${r} 0 1 0 0 ${r} A ${r * 0.78} ${r * 0.78} 0 1 1 0 ${-r} Z`} fill={warna} stroke={GARIS} strokeWidth={Math.max(1.5, r * 0.18)} strokeLinejoin="round" />;
}

/** Lengkung runcing (pointed arch) dari kiri-bawah; dipakai untuk pintu, jendela & mihrab. */
function lengkung(x: number, y: number, w: number, h: number): string {
  const ka = h - w * 0.62; // tinggi bagian tegak
  return `M ${x} ${y} L ${x} ${y - ka} Q ${x} ${y - h + w * 0.12} ${x + w / 2} ${y - h} Q ${x + w} ${y - h + w * 0.12} ${x + w} ${y - ka} L ${x + w} ${y} Z`;
}

/** Kubah bawang di atas drum: alas di y=0, lebar 2*r. */
function Kubah({x, y, r, warna, emas, t, f = 0}: {x: number; y: number; r: number; warna: string; emas: string; t: number; f?: number}) {
  const h = r * 1.9;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${-r} 0 C ${-r * 1.28} ${-h * 0.5} ${-r * 0.36} ${-h * 0.82} 0 ${-h} C ${r * 0.36} ${-h * 0.82} ${r * 1.28} ${-h * 0.5} ${r} 0 Z`} fill={warna} stroke={GARIS} strokeWidth={Math.max(2.5, r * 0.04)} strokeLinejoin="round" />
      {/* garis rusuk kubah */}
      {[-0.55, 0, 0.55].map((u, i) => (
        <path key={i} d={`M ${u * r} 0 Q ${u * r * 0.9} ${-h * 0.62} 0 ${-h}`} fill="none" stroke={nada(warna, -0.18)} strokeWidth={Math.max(1.5, r * 0.025)} opacity={0.7} />
      ))}
      {/* kilau */}
      <path d={`M ${-r * 0.62} ${-h * 0.18} Q ${-r * 0.78} ${-h * 0.55} ${-r * 0.2} ${-h * 0.84}`} fill="none" stroke="#fff" strokeWidth={Math.max(2, r * 0.07)} strokeLinecap="round" opacity={0.28 + 0.06 * Math.sin(t * 1.3 + f)} />
      <rect x={-r * 1.04} y={-r * 0.06} width={r * 2.08} height={r * 0.12} fill={emas} stroke={GARIS} strokeWidth={Math.max(1.5, r * 0.025)} />
      <line x1={0} x2={0} y1={-h} y2={-h - r * 0.42} stroke={emas} strokeWidth={Math.max(2, r * 0.05)} />
      <circle cx={0} cy={-h - r * 0.12} r={r * 0.07} fill={emas} stroke={GARIS} strokeWidth={Math.max(1, r * 0.02)} />
      <BulanSabit x={0} y={-h - r * 0.5} r={r * 0.14} warna={emas} />
    </g>
  );
}

/** Menara masjid: alas di y=0. */
function Menara({x, y, tinggi, lebar, dinding, kubah, emas, lampu}: {x: number; y: number; tinggi: number; lebar: number; dinding: string; kubah: string; emas: string; lampu: boolean}) {
  const w = lebar;
  const kaca = lampu ? '#ffd27a' : nada(dinding, -0.45);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${-w * 0.62} 0 L ${-w / 2} ${-tinggi * 0.8} L ${w / 2} ${-tinggi * 0.8} L ${w * 0.62} 0 Z`} fill={dinding} stroke={GARIS} strokeWidth={Math.max(2.5, w * 0.08)} />
      <rect x={-w * 0.62} y={-w * 0.6} width={w * 1.24} height={w * 0.6} fill={nada(dinding, -0.08)} stroke={GARIS} strokeWidth={Math.max(2, w * 0.06)} />
      {[0.3, 0.52].map((u, i) => (
        <path key={i} d={lengkung(-w * 0.16, -tinggi * u, w * 0.32, w * 0.6)} fill={kaca} stroke={GARIS} strokeWidth={Math.max(1.5, w * 0.04)} />
      ))}
      {/* balkon azan */}
      {[0.62, 0.8].map((u, i) => (
        <g key={i}>
          <path d={`M ${-w * 0.9} ${-tinggi * u} L ${w * 0.9} ${-tinggi * u} L ${w * 0.55} ${-tinggi * u + w * 0.42} L ${-w * 0.55} ${-tinggi * u + w * 0.42} Z`} fill={nada(dinding, -0.1)} stroke={GARIS} strokeWidth={Math.max(2, w * 0.06)} strokeLinejoin="round" />
          <rect x={-w * 0.9} y={-tinggi * u - w * 0.22} width={w * 1.8} height={w * 0.22} fill={emas} stroke={GARIS} strokeWidth={Math.max(1.5, w * 0.05)} />
        </g>
      ))}
      <rect x={-w * 0.42} y={-tinggi * 0.92} width={w * 0.84} height={tinggi * 0.12} fill={dinding} stroke={GARIS} strokeWidth={Math.max(2, w * 0.06)} />
      {lampu ? <Pendar cx={0} cy={-tinggi * 0.86} rx={w * 2.4} warna="#ffd27a" op={0.45} /> : null}
      <Kubah x={0} y={-tinggi * 0.92} r={w * 0.48} warna={kubah} emas={emas} t={0} />
    </g>
  );
}

/** Bangunan masjid tampak depan: alas di y=0, lebar ±470 (dengan menara) pada s=1. */
function BangunanMasjidAsli({x, y, s, p, t, malam, jarak = 0}: {x: number; y: number; s: number; p: Palet; t: number; malam: boolean; jarak?: number}) {
  const dinding = sesuai('#f4efe2', p, jarak);
  const bayang = nada(dinding, -0.12);
  const kubah = sesuai('#1f8a5c', p, jarak);
  const emas = sesuai('#e2b44a', p, jarak * 0.6);
  const dalam = malam ? '#ffd27a' : sesuai('#3a2e2a', p, jarak);
  const kedip = malam ? 0.9 + Math.sin(t * 3) * 0.05 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Menara x={-420} y={0} tinggi={1000} lebar={56} dinding={dinding} kubah={kubah} emas={emas} lampu={malam} />
      <Menara x={420} y={0} tinggi={1000} lebar={56} dinding={dinding} kubah={kubah} emas={emas} lampu={malam} />
      {/* kubah samping */}
      <rect x={-330} y={-430} width={140} height={60} fill={dinding} stroke={GARIS} strokeWidth={5} />
      <rect x={190} y={-430} width={140} height={60} fill={dinding} stroke={GARIS} strokeWidth={5} />
      <Kubah x={-260} y={-430} r={70} warna={kubah} emas={emas} t={t} f={1} />
      <Kubah x={260} y={-430} r={70} warna={kubah} emas={emas} t={t} f={2} />
      {/* drum & kubah utama */}
      <rect x={-190} y={-480} width={380} height={110} fill={dinding} stroke={GARIS} strokeWidth={6} />
      {[-140, -70, 0, 70, 140].map((px) => (
        <path key={px} d={lengkung(px - 18, -392, 36, 70)} fill={malam ? '#ffd27a' : nada(dinding, -0.4)} stroke={GARIS} strokeWidth={3} opacity={kedip} />
      ))}
      <Kubah x={0} y={-480} r={200} warna={kubah} emas={emas} t={t} />
      {/* ruang utama */}
      <rect x={-350} y={-380} width={700} height={380} fill={dinding} stroke={GARIS} strokeWidth={6} />
      <rect x={-350} y={-380} width={700} height={30} fill={emas} stroke={GARIS} strokeWidth={4} />
      {/* hiasan pucuk tembok (merlon) */}
      {Array.from({length: 18}).map((_, i) => (
        <path key={i} d={`M ${-345 + i * 38.5} -380 l 6 -22 l 13 -10 l 13 10 l 6 22 Z`} fill={dinding} stroke={GARIS} strokeWidth={3} />
      ))}
      {/* serambi berlengkung */}
      {[-300, -205, 135, 230].map((px, i) => (
        <g key={i}>
          <path d={lengkung(px, 0, 70, 230)} fill={dalam} stroke={GARIS} strokeWidth={4} opacity={kedip} />
          <path d={lengkung(px - 8, 0, 86, 246)} fill="none" stroke={emas} strokeWidth={4} />
        </g>
      ))}
      {[-300, -205, 135, 230].map((px, i) => (
        <path key={`j${i}`} d={lengkung(px + 14, -280, 42, 60)} fill={malam ? '#ffe2a0' : nada(dinding, -0.38)} stroke={GARIS} strokeWidth={3} />
      ))}
      <rect x={-350} y={-14} width={700} height={14} fill={bayang} />
      {/* gerbang utama (iwan) yang menjulang */}
      <rect x={-125} y={-560} width={250} height={560} fill={dinding} stroke={GARIS} strokeWidth={6} />
      <rect x={-125} y={-560} width={250} height={26} fill={emas} stroke={GARIS} strokeWidth={4} />
      {Array.from({length: 7}).map((_, i) => (
        <path key={i} d={`M ${-122 + i * 35} -560 l 5 -20 l 12 -9 l 12 9 l 5 20 Z`} fill={dinding} stroke={GARIS} strokeWidth={3} />
      ))}
      <path d={lengkung(-100, 0, 200, 480)} fill={bayang} stroke={GARIS} strokeWidth={5} />
      <path d={lengkung(-78, 0, 156, 420)} fill={dalam} stroke={GARIS} strokeWidth={5} opacity={kedip} />
      <path d={lengkung(-108, 0, 216, 494)} fill="none" stroke={emas} strokeWidth={8} />
      {/* kaligrafi di atas pintu */}
      <path d="M -70 -500 q 12 -14 24 0 t 24 0 q 6 -16 14 -4 q 10 12 22 -2 t 20 2 q 8 -10 16 0" fill="none" stroke={emas} strokeWidth={4} strokeLinecap="round" />
      {/* daun pintu kayu */}
      {malam ? null : (
        <g>
          <path d={lengkung(-60, 0, 120, 260)} fill={sesuai('#7a4a26', p, jarak)} stroke={GARIS} strokeWidth={4} />
          <line x1={0} x2={0} y1={-210} y2={0} stroke={GARIS} strokeWidth={3} />
          <circle cx={-10} cy={-110} r={5} fill={emas} />
          <circle cx={10} cy={-110} r={5} fill={emas} />
        </g>
      )}
      {malam ? <Pendar cx={0} cy={-200} rx={420} warna="#ffd27a" op={0.32} /> : null}
      {/* undakan */}
      <rect x={-170} y={0} width={340} height={18} fill={bayang} stroke={GARIS} strokeWidth={4} />
      <rect x={-210} y={18} width={420} height={18} fill={nada(bayang, -0.05)} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

/** Masjid dari kejauhan: di atas bukit hijau di antara rumah & pohon kelapa, jalan setapak berkelok ke sana. */
function MasjidJauh({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const hijau = sesuai('#6aa84a', p);
  const hijauJauh = sesuai('#7fae68', p, 0.35);
  const tanah = sesuai('#c8a46a', p);
  const r = acak(515);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
        {/* burung pulang ke sarang */}
        {Array.from({length: 4}).map((_, i) => {
          const x = ((((r() * (W + 600) - t * (26 + i * 5)) % (W + 600)) + W + 600) % (W + 600)) - 300;
          const y = 300 + r() * 360;
          const kp = Math.sin(t * 7 + i) * 9;
          return <path key={i} d={`M ${x - 20} ${y + kp} Q ${x - 9} ${y - 8} ${x} ${y} Q ${x + 9} ${y - 8} ${x + 20} ${y + kp}`} stroke={sesuai('#3a4250', p, 0.4)} strokeWidth={4} fill="none" strokeLinecap="round" />;
        })}
      </Lapisan>
      <Lapisan d={0.1} k={k}>
        <Pegunungan y={1120} tinggi={480} warna={sesuai('#7d90a6', p, 0.55)} seed={515} puncak={5} />
      </Lapisan>
      <Lapisan d={0.2} k={k}>
        <path d={`M -700 1150 Q -100 980 540 990 Q 1180 980 ${W + 700} 1150 L ${W + 700} ${H} L -700 ${H} Z`} fill={hijauJauh} stroke={GARIS} strokeWidth={4} />
        <BangunanMasjid x={540} y={1015} s={0.6} p={p} t={t} malam={malam} jarak={0.2} />
        {malam ? <Pendar cx={540} cy={760} rx={460} warna="#ffd27a" op={0.2} /> : null}
        {/* rumah-rumah kampung di sekitar masjid */}
        {[[130, 1080, 0.32], [270, 1050, 0.28], [820, 1050, 0.28], [960, 1080, 0.32], [20, 1130, 0.3], [1070, 1130, 0.3]].map(([x, y, s], i) => (
          <Gubuk key={i} x={x} y={y} s={s} p={p} lampu={malam && i % 2 === 0} />
        ))}
      </Lapisan>
      <Lapisan d={0.35} k={k}>
        <path d={`M -700 1270 Q 0 1200 540 1250 Q 1100 1200 ${W + 700} 1280 L ${W + 700} ${H} L -700 ${H} Z`} fill={nada(hijau, 0.05)} stroke={GARIS} strokeWidth={4} />
        {[-120, 60, 980, 1180].map((x, i) => <Kelapa key={i} x={x} y={1265 + (i % 2) * 10} s={0.5 + (i % 2) * 0.08} p={p} t={t} seed={i + 60} />)}
      </Lapisan>
      <Lapisan d={1} k={k}>
        <path d={`M -700 1470 Q 540 1420 ${W + 700} 1480 L ${W + 700} ${H + 600} L -700 ${H + 600} Z`} fill={hijau} />
        {/* jalan setapak berkelok menuju masjid */}
        <path d={`M 470 1450 Q 420 1520 520 1600 Q 640 1700 420 ${H + 100} L 860 ${H + 100} Q 900 1700 640 1600 Q 560 1530 600 1450 Z`} fill={tanah} stroke={GARIS} strokeWidth={4} />
        {Array.from({length: 7}).map((_, i) => (
          <ellipse key={i} cx={560 + Math.sin(i * 1.3) * 60 + i * 12} cy={1500 + i * 62} rx={14 + i * 4} ry={6 + i * 2} fill={nada(tanah, -0.14)} />
        ))}
        <Kelapa x={-80} y={1500} s={0.95} p={p} t={t} seed={71} />
        <Kelapa x={1150} y={1520} s={1.05} p={p} t={t} seed={72} />
        <Rumput y={1500} warna={nada(hijau, -0.12)} seed={516} t={t} padat={40} tinggi={36} />
      </Lapisan>
    </g>
  );
}

/** Beduk kayu di atas penyangga. */
function BedukAsli({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
  const kayu = sesuai('#8a5a34', p);
  const kulit = sesuai('#e6d2a6', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -110 0 L -80 -150 M 110 0 L 80 -150 M -80 0 L -60 -150 M 80 0 L 60 -150" stroke={GARIS} strokeWidth={14} strokeLinecap="round" />
      <path d="M -110 0 L -80 -150 M 110 0 L 80 -150" stroke={kayu} strokeWidth={8} strokeLinecap="round" />
      <rect x={-130} y={-290} width={260} height={150} rx={30} fill={nada(kayu, 0.05)} stroke={GARIS} strokeWidth={6} />
      {[-90, -30, 30, 90].map((px) => <line key={px} x1={px} x2={px} y1={-286} y2={-144} stroke={nada(kayu, -0.18)} strokeWidth={3} />)}
      <ellipse cx={-130} cy={-215} rx={26} ry={75} fill={kulit} stroke={GARIS} strokeWidth={5} />
      {Array.from({length: 10}).map((_, i) => <circle key={i} cx={-130 + Math.cos((i / 10) * Math.PI * 2) * 22} cy={-215 + Math.sin((i / 10) * Math.PI * 2) * 66} r={3} fill={GARIS} />)}
      <line x1={-200} y1={-120} x2={-150} y2={-200} stroke={kayu} strokeWidth={10} strokeLinecap="round" />
    </g>
  );
}

/** Tempat wudu: dinding rendah dengan deretan keran & pancuran air. */
function TempatWuduAsli({x, y, s, p, t}: {x: number; y: number; s: number; p: Palet; t: number}) {
  const batu = sesuai('#d9d2c2', p);
  const ubin = sesuai('#3f8fb0', p);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-200} y={-200} width={400} height={200} fill={batu} stroke={GARIS} strokeWidth={5} />
      <rect x={-200} y={-200} width={400} height={40} fill={ubin} stroke={GARIS} strokeWidth={4} />
      {[-150, -75, 0, 75, 150].map((px, i) => {
        const f = (t * 3 + i * 0.37) % 1;
        return (
          <g key={px}>
            <path d={`M ${px - 6} -160 L ${px - 6} -140 L ${px + 14} -140`} fill="none" stroke="#9aa4ac" strokeWidth={8} strokeLinecap="round" />
            <line x1={px + 14} x2={px + 14} y1={-136} y2={-40} stroke="#bfe6ff" strokeWidth={5} opacity={0.75} />
            <circle cx={px + 14} cy={-136 + f * 96} r={4} fill="#fff" opacity={0.8} />
            <ellipse cx={px + 14} cy={-36} rx={18} ry={6} fill="#bfe6ff" opacity={0.6} />
          </g>
        );
      })}
      <rect x={-210} y={-30} width={420} height={30} fill={nada(batu, -0.12)} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

/** Masjid dari dekat: fasad besar, pelataran marmer, tempat wudu, beduk, lentera & kurma. */
function MasjidDekat({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const marmer = sesuai('#ece6d8', p);
  const hijau = sesuai('#4f9a48', p);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={p} t={t} id={id} />
      </Lapisan>
      <Lapisan d={0.3} k={k}>
        <BangunanMasjid x={540} y={1440} s={1.22} p={p} t={t} malam={malam} />
        {/* pagar pelataran */}
        <rect x={-700} y={1410} width={560} height={40} fill={nada(marmer, -0.06)} stroke={GARIS} strokeWidth={4} />
        <rect x={1220} y={1410} width={560} height={40} fill={nada(marmer, -0.06)} stroke={GARIS} strokeWidth={4} />
      </Lapisan>
      <Lapisan d={0.6} k={k}>
        <Kurma x={-110} y={1480} s={0.95} p={p} t={t} seed={81} />
        <Kurma x={1190} y={1480} s={1} p={p} t={t} seed={82} />
        {/* lentera tiang */}
        {[80, 1000].map((x, i) => (
          <g key={i} transform={`translate(${x} 1480)`}>
            <rect x={-8} y={-300} width={16} height={300} fill={sesuai('#3a3a3a', p)} stroke={GARIS} strokeWidth={3} />
            <path d="M -34 -300 L 34 -300 L 24 -370 L -24 -370 Z" fill={malam ? '#ffd27a' : sesuai('#f0e6c8', p)} stroke={GARIS} strokeWidth={4} />
            <path d="M -30 -370 L 0 -400 L 30 -370 Z" fill={sesuai('#3a3a3a', p)} stroke={GARIS} strokeWidth={3} />
            {malam ? <Pendar cx={0} cy={-335} rx={200} warna="#ffd27a" op={0.5} /> : null}
          </g>
        ))}
      </Lapisan>
      <Lapisan d={1} k={k}>
        {/* pelataran marmer */}
        <rect x={-700} y={1470} width={W + 1400} height={H} fill={marmer} />
        {Array.from({length: 8}).map((_, r) => {
          const y = 1470 + r * r * 6 + r * 30;
          return <line key={r} x1={-700} x2={W + 700} y1={y} y2={y} stroke={nada(marmer, -0.12)} strokeWidth={3} />;
        })}
        {Array.from({length: 15}).map((_, c) => (
          <line key={c} x1={540 + (c - 7) * 110} y1={1470} x2={540 + (c - 7) * 330} y2={H + 100} stroke={nada(marmer, -0.12)} strokeWidth={3} />
        ))}
        <path d={`M -700 1470 L ${W + 700} 1470`} stroke={GARIS} strokeWidth={5} />
        {/* jalur hijau menuju pintu */}
        <path d="M 440 1470 L 640 1470 L 800 1940 L 280 1940 Z" fill={sesuai('#2f7a52', p)} opacity={0.85} />
        <path d="M 456 1470 L 624 1470 L 770 1940 L 310 1940 Z" fill="none" stroke={sesuai('#e2b44a', p)} strokeWidth={5} />
        {/* taman kecil */}
        <path d="M -700 1700 Q -200 1660 60 1720 L -60 2000 L -700 2000 Z" fill={hijau} stroke={GARIS} strokeWidth={4} />
        <TempatWudu x={1000} y={1720} s={0.72} p={p} t={t} />
        <Beduk x={190} y={1700} s={0.6} p={p} />
        {malam ? <Pendar cx={540} cy={1480} rx={600} warna="#ffcf7a" op={0.12} /> : null}
      </Lapisan>
    </g>
  );
}

/** Lampu gantung kristal masjid. */
function LampuGantungAsli({x, y, s, t, emas, malam}: {x: number; y: number; s: number; t: number; emas: string; malam: boolean}) {
  const ayun = Math.sin(t * 0.8) * 1.2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${ayun}) scale(${s})`}>
      <line x1={0} x2={0} y1={-900} y2={0} stroke={emas} strokeWidth={5} />
      <ellipse cx={0} cy={60} rx={220} ry={44} fill="none" stroke={emas} strokeWidth={12} />
      <ellipse cx={0} cy={120} rx={140} ry={30} fill="none" stroke={emas} strokeWidth={10} />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={0} y1={0} x2={-200 + i * 100} y2={60 + Math.abs(i - 2) * -6} stroke={emas} strokeWidth={3} />)}
      {Array.from({length: 12}).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const cx = Math.cos(a) * 220;
        const cy = 60 + Math.sin(a) * 44;
        return (
          <g key={i}>
            <path d={`M ${cx - 9} ${cy} L ${cx + 9} ${cy} L ${cx + 6} ${cy - 30} L ${cx - 6} ${cy - 30} Z`} fill="#fff4c8" stroke={GARIS} strokeWidth={2.5} />
            <path d={`M ${cx} ${cy + 4} L ${cx - 6} ${cy + 18} L ${cx} ${cy + 32} L ${cx + 6} ${cy + 18} Z`} fill="#dff4ff" opacity={0.85} />
          </g>
        );
      })}
      <path d="M -40 120 Q 0 220 40 120 Z" fill={emas} stroke={GARIS} strokeWidth={4} />
      <Pendar cx={0} cy={70} rx={480} warna="#ffe6a0" op={malam ? 0.5 : 0.22} />
    </g>
  );
}

/** Ruang salat di dalam masjid: dinding kiblat dengan mihrab, mimbar, deretan lengkung & tiang, lampu gantung, karpet bershaf. */
function MasjidDalam({p, t, k}: {p: Palet; t: number; k: Kamera; id: string}) {
  const malam = p.bulan || p.cahaya < 0.8;
  const terang = malam ? 0.74 : 1;
  const gelap = '#2a1808';
  const dinding = campur('#f2ebdc', gelap, 1 - terang);
  const dinding2 = nada(dinding, -0.08);
  const emas = campur('#d9aa42', gelap, (1 - terang) * 0.7);
  const hijau = campur('#1f7a54', gelap, 1 - terang);
  const karpet = campur('#9a2430', gelap, 1 - terang);
  const karpet2 = nada(karpet, -0.14);
  const kayu = campur('#7a4a26', gelap, 1 - terang);
  const Tiang = ({x, s}: {x: number; s: number}) => (
    <g transform={`translate(${x} 1490) scale(${s})`}>
      <rect x={-34} y={-1080} width={68} height={1080} fill={dinding} stroke={GARIS} strokeWidth={5} />
      <rect x={-34} y={-1080} width={22} height={1080} fill="#000" opacity={0.07} />
      <rect x={-50} y={-1100} width={100} height={30} fill={emas} stroke={GARIS} strokeWidth={4} />
      <rect x={-46} y={-40} width={92} height={40} fill={dinding2} stroke={GARIS} strokeWidth={4} />
      <rect x={-34} y={-640} width={68} height={22} fill={hijau} stroke={GARIS} strokeWidth={3} />
    </g>
  );
  return (
    <g>
      <Lapisan d={0.2} k={k}>
        {/* dinding kiblat */}
        <rect x={-700} y={-600} width={W + 1400} height={H + 1200} fill={dinding} />
        {/* langit-langit & pita kaligrafi */}
        <rect x={-700} y={-600} width={W + 1400} height={840} fill={campur('#e8dcc2', gelap, 1 - terang)} />
        <rect x={-700} y={200} width={W + 1400} height={80} fill={hijau} stroke={GARIS} strokeWidth={5} />
        {Array.from({length: 14}).map((_, i) => (
          <path key={i} d={`M ${-660 + i * 180} 252 q 14 -26 28 -6 t 26 -4 q 8 -22 18 -4 q 12 16 26 -8 t 24 6 l 18 -18`} fill="none" stroke={emas} strokeWidth={4} strokeLinecap="round" />
        ))}
        {/* jendela kaca patri tinggi */}
        {[-360, -140, 1220, 1440].map((cx, i) => (
          <g key={i}>
            <path d={lengkung(cx - 70, 760, 140, 420)} fill={malam ? '#2a3a5a' : '#bfe4f4'} stroke={GARIS} strokeWidth={6} />
            <path d={`M ${cx} 760 L ${cx} 360 M ${cx - 70} 600 L ${cx + 70} 600`} stroke={GARIS} strokeWidth={4} />
            <circle cx={cx} cy={470} r={30} fill={malam ? '#5a4a2a' : '#ffd86a'} stroke={GARIS} strokeWidth={3} opacity={0.9} />
            {!malam ? <path d={`M ${cx - 70} 760 L ${cx + 70} 760 L ${cx + 320} 1490 L ${cx + 40} 1490 Z`} fill="#fff6d0" opacity={0.12} /> : null}
          </g>
        ))}
        {/* ubin hias pada dinding bawah */}
        <rect x={-700} y={1250} width={W + 1400} height={240} fill={campur('#2f7fa0', gelap, 1 - terang)} />
        {Array.from({length: 40}).map((_, i) => (
          <path key={i} d={`M ${-690 + i * 62} 1370 l 31 -40 l 31 40 l -31 40 Z`} fill={campur('#e8f2f6', gelap, 1 - terang)} opacity={0.5} stroke={GARIS} strokeWidth={2} />
        ))}
        <rect x={-700} y={1250} width={W + 1400} height={16} fill={emas} />
        {/* mihrab */}
        <g transform="translate(540 1490)">
          <path d={lengkung(-210, 0, 420, 900)} fill={emas} stroke={GARIS} strokeWidth={7} />
          <path d={lengkung(-180, 0, 360, 850)} fill={hijau} stroke={GARIS} strokeWidth={5} />
          <path d={lengkung(-140, 0, 280, 760)} fill={campur('#f6efd8', gelap, 1 - terang)} stroke={GARIS} strokeWidth={5} />
          {/* relung bergradasi bersinar */}
          <path d={lengkung(-110, 0, 220, 680)} fill={campur('#ffe6a8', gelap, (1 - terang) * 0.5)} stroke={GARIS} strokeWidth={4} />
          {/* muqarnas (sarang lebah) di puncak relung */}
          {Array.from({length: 4}).map((_, r) =>
            Array.from({length: 4 - r}).map((_, c) => {
              const px = -66 + r * 22 + c * 44;
              const py = -600 + r * 34;
              return <path key={`${r}-${c}`} d={lengkung(px, py, 44, 40)} fill={nada(emas, 0.1)} stroke={GARIS} strokeWidth={2.5} />;
            }),
          )}
          {/* lampu minyak tergantung di mihrab */}
          <line x1={0} x2={0} y1={-560} y2={-380} stroke={emas} strokeWidth={4} />
          <path d="M -34 -380 Q 0 -320 34 -380 L 24 -400 L -24 -400 Z" fill={emas} stroke={GARIS} strokeWidth={4} />
          <circle cx={0} cy={-365} r={10} fill="#fff2b0" />
          <Pendar cx={0} cy={-365} rx={220} warna="#ffe3a0" op={malam ? 0.55 : 0.28} />
          {/* kaligrafi bingkai */}
          <path d="M -150 -830 q 20 -20 40 0 t 40 0 q 10 -24 24 -6 q 18 20 36 -4 t 34 4 q 14 -16 28 0" fill="none" stroke={emas} strokeWidth={5} strokeLinecap="round" />
        </g>
        {/* mimbar bertangga di kanan mihrab */}
        <g transform="translate(860 1490)">
          <path d="M -150 0 L -150 -60 L -110 -60 L -110 -120 L -70 -120 L -70 -180 L -30 -180 L -30 -240 L 60 -240 L 60 0 Z" fill={kayu} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
          <path d="M -160 -40 L -20 -300" stroke={nada(kayu, -0.25)} strokeWidth={10} strokeLinecap="round" />
          <rect x={-30} y={-460} width={90} height={220} fill="none" stroke={kayu} strokeWidth={10} />
          <path d={lengkung(-30, -240, 90, 220)} fill={nada(kayu, -0.2)} stroke={GARIS} strokeWidth={4} />
          <Kubah x={15} y={-460} r={50} warna={nada(kayu, 0.08)} emas={emas} t={t} />
          {[-120, -80].map((y, i) => <line key={i} x1={-150} x2={60} y1={y + 120} y2={y + 120} stroke={nada(kayu, -0.3)} strokeWidth={2} />)}
        </g>
      </Lapisan>
      <Lapisan d={0.5} k={k}>
        {/* deretan lengkung & tiang di kiri-kanan (lorong ruang salat) */}
        {[[-520, -160], [-160, 200], [880, 1240], [1240, 1600]].map(([x1, x2], i) => (
          <g key={i}>
            <path d={`M ${x1} 110 L ${x2} 110 L ${x2} 440 L ${x1} 440 Z ${lengkung(x1 + 34, 440, x2 - x1 - 68, 300)}`} fillRule="evenodd" fill={dinding2} stroke={GARIS} strokeWidth={5} />
            <path d={lengkung(x1 + 20, 440, x2 - x1 - 40, 318)} fill="none" stroke={emas} strokeWidth={6} />
            {Array.from({length: 6}).map((_, j) => (
              <rect key={j} x={x1 + 34 + ((x2 - x1 - 68) * j) / 6} y={110} width={(x2 - x1 - 68) / 12} height={26} fill={hijau} opacity={0.7} />
            ))}
          </g>
        ))}
        <rect x={-700} y={96} width={W + 1400} height={18} fill={emas} stroke={GARIS} strokeWidth={3} />
        <Tiang x={-160} s={1} />
        <Tiang x={200} s={1} />
        <Tiang x={880} s={1} />
        <Tiang x={1240} s={1} />
      </Lapisan>
      <Lapisan d={0.75} k={k}>
        <LampuGantung x={250} y={560} s={0.62} t={t} emas={emas} malam={malam} />
        <LampuGantung x={830} y={560} s={0.62} t={t + 1.3} emas={emas} malam={malam} />
      </Lapisan>
      <Lapisan d={1} k={k}>
        {/* karpet salat bershaf */}
        <rect x={-700} y={1490} width={W + 1400} height={H} fill={karpet} />
        {Array.from({length: 7}).map((_, r) => {
          const y0 = 1490 + r * r * 7 + r * 38;
          const y1 = 1490 + (r + 1) * (r + 1) * 7 + (r + 1) * 38;
          const tinggi = y1 - y0;
          const sx = 1 + (y0 - 1490) / 260;
          const lebar = 150 * sx;
          const n = Math.ceil((W + 1400) / lebar) + 2;
          return (
            <g key={r}>
              <rect x={-700} y={y0} width={W + 1400} height={tinggi} fill={r % 2 ? karpet : karpet2} />
              <line x1={-700} x2={W + 700} y1={y0} y2={y0} stroke={emas} strokeWidth={2 + r * 0.6} opacity={0.8} />
              {Array.from({length: n}).map((_, c) => {
                const x = 540 + (c - n / 2) * lebar;
                return <path key={c} d={lengkung(x + lebar * 0.2, y1 - tinggi * 0.12, lebar * 0.6, tinggi * 0.72)} fill="none" stroke={emas} strokeWidth={1.5 + r * 0.5} opacity={0.6} />;
              })}
            </g>
          );
        })}
        <path d={`M -700 1490 L ${W + 700} 1490`} stroke={GARIS} strokeWidth={6} />
        {malam ? <Pendar cx={540} cy={1500} rx={620} warna="#ffd98a" op={0.16} /> : <ellipse cx={540} cy={1560} rx={520} ry={50} fill="#fff" opacity={0.08} />}
      </Lapisan>
    </g>
  );
}

// ───────────────────────── DI ATAS AWAN (langit) ─────────────────────────
/** Awan yang melintas ke kiri (kesan terbang ke kanan); posisi berulang tanpa putus. */
function AwanMelintas({n, y0, y1, v, s0, s1, warna, op, seed, t}: {n: number; y0: number; y1: number; v: number; s0: number; s1: number; warna: string; op: number; seed: number; t: number}) {
  const r = acak(seed);
  const span = W + 1400;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const bx = r() * span;
        const y = y0 + r() * (y1 - y0);
        const sk = s0 + r() * (s1 - s0);
        const x = ((((bx - t * v * (0.8 + r() * 0.4)) % span) + span) % span) - 700;
        return <Awan key={i} x={x} y={y} s={sk} warna={i % 3 ? warna : nada(warna, -0.05)} op={op} />;
      })}
    </g>
  );
}

function DiAtasAwan({p, t, k, id}: {p: Palet; t: number; k: Kamera; id: string}) {
  const putih = sesuai('#ffffff', p, 0.15);
  const bayang = sesuai('#d9e6f2', p, 0.3);
  const jauh = campur(putih, p.langit[2], 0.45);
  const r = acak(77);
  return (
    <g>
      <Lapisan d={0.05} k={k}>
        <Langit p={{...p, awan: 0}} t={t} id={id} />
        {/* burung-burung kecil di kejauhan */}
        {Array.from({length: 5}).map((_, i) => {
          const x = ((((r() * (W + 600) - t * (22 + i * 6)) % (W + 600)) + W + 600) % (W + 600)) - 300;
          const y = 380 + r() * 420;
          const kp = Math.sin(t * 7 + i) * 10;
          return <path key={i} d={`M ${x - 22} ${y + kp} Q ${x - 10} ${y - 8} ${x} ${y} Q ${x + 10} ${y - 8} ${x + 22} ${y + kp}`} stroke={sesuai('#3a4250', p, 0.4)} strokeWidth={4} fill="none" strokeLinecap="round" />;
        })}
      </Lapisan>
      {/* lautan awan jauh di cakrawala */}
      <Lapisan d={0.12} k={k}>
        <rect x={-700} y={1180} width={W + 1400} height={H} fill={jauh} />
        <AwanMelintas n={14} y0={1100} y1={1220} v={14} s0={1.4} s1={2.4} warna={jauh} op={1} seed={3} t={t} />
      </Lapisan>
      {/* awan tipis yang melintas di langit */}
      <Lapisan d={0.25} k={k}>
        <AwanMelintas n={6} y0={150} y1={900} v={70} s0={0.8} s1={1.6} warna={putih} op={0.55} seed={11} t={t} />
      </Lapisan>
      <Lapisan d={0.45} k={k}>
        <rect x={-700} y={1380} width={W + 1400} height={H} fill={bayang} />
        <AwanMelintas n={12} y0={1290} y1={1420} v={60} s0={1.8} s1={2.8} warna={bayang} op={1} seed={5} t={t} />
      </Lapisan>
      {/* hamparan awan dekat — tokoh berdiri / melayang di atasnya */}
      <Lapisan d={1} k={k}>
        <rect x={-700} y={1600} width={W + 1400} height={H} fill={putih} />
        <AwanMelintas n={12} y0={1520} y1={1640} v={150} s0={2.2} s1={3.2} warna={putih} op={1} seed={9} t={t} />
        <rect x={-700} y={1760} width={W + 1400} height={H} fill={nada(putih, -0.03)} />
      </Lapisan>
    </g>
  );
}

export const Latar: React.FC<{jenis: JenisLatar; waktu: Waktu; cuaca?: Cuaca; t: number; kamera: Kamera; id: string}> = ({jenis, waktu, cuaca, t, kamera, id}) => {
  const p = paletCuaca(waktu, cuaca);
  switch (jenis) {
    case 'gua':
      return <Gua p={p} t={t} k={kamera} id={id} />;
    case 'hutan-bambu':
      return <HutanBambu p={p} t={t} k={kamera} id={id} />;
    case 'puncak':
      return <Puncak p={p} t={t} k={kamera} id={id} />;
    case 'istana':
      return <Istana p={p} t={t} k={kamera} id={id} />;
    case 'pantai':
      return <Pantai p={p} t={t} k={kamera} id={id} />;
    case 'padang':
      return <Padang p={p} t={t} k={kamera} id={id} />;
    case 'candi':
      return <Candi p={p} t={t} k={kamera} id={id} />;
    case 'hutan-tropis':
      return <HutanTropis p={p} t={t} k={kamera} id={id} />;
    case 'pegunungan':
      return <LatarPegunungan p={p} t={t} k={kamera} id={id} />;
    case 'kota':
      return <Kota p={p} t={t} k={kamera} id={id} />;
    case 'sawah':
      return <Sawah p={p} t={t} k={kamera} id={id} />;
    case 'sungai':
      return <Sungai p={p} t={t} k={kamera} id={id} />;
    case 'pasar':
      return <Pasar p={p} t={t} k={kamera} id={id} />;
    case 'rumah':
      return <Rumah p={p} t={t} k={kamera} id={id} />;
    case 'kuburan':
      return <Kuburan p={p} t={t} k={kamera} id={id} />;
    case 'gurun':
      return <Gurun p={p} t={t} k={kamera} id={id} />;
    case 'salju':
      return <Salju p={p} t={t} k={kamera} id={id} />;
    case 'kota-arab':
      return <KotaArab p={p} t={t} k={kamera} id={id} />;
    case 'kabah':
      return <Kabah p={p} t={t} k={kamera} id={id} />;
    case 'istana-arab':
      return <IstanaArab p={p} t={t} k={kamera} id={id} />;
    case 'perkemahan':
      return <Perkemahan p={p} t={t} k={kamera} id={id} />;
    case 'kemah-gurun':
      return <KemahGurun p={p} t={t} k={kamera} id={id} />;
    case 'langit':
      return <DiAtasAwan p={p} t={t} k={kamera} id={id} />;
    case 'negeri-saba':
      return <NegeriSaba p={p} t={t} k={kamera} id={id} />;
    case 'istana-saba':
      return <IstanaSaba p={p} t={t} k={kamera} id={id} />;
    case 'istana-kaca':
      return <IstanaKaca p={p} t={t} k={kamera} id={id} />;
    case 'laut':
      return <LautLepas p={p} t={t} k={kamera} id={id} />;
    case 'masjid-jauh':
      return <MasjidJauh p={p} t={t} k={kamera} id={id} />;
    case 'masjid-dekat':
      return <MasjidDekat p={p} t={t} k={kamera} id={id} />;
    case 'masjid-dalam':
      return <MasjidDalam p={p} t={t} k={kamera} id={id} />;
    case 'desa':
    default:
      return <Desa p={p} t={t} k={kamera} id={id} />;
  }
};

/** Lapisan depan opsional (dipanggil setelah karakter) — untuk efek kedalaman. */
export const LatarDepan: React.FC<{jenis: JenisLatar; waktu: Waktu; cuaca?: Cuaca; t: number; kamera: Kamera}> = ({jenis, waktu, cuaca, t, kamera}) => {
  const p = paletCuaca(waktu, cuaca);
  if (jenis === 'desa' || jenis === 'hutan-bambu' || jenis === 'padang' || jenis === 'hutan-tropis' || jenis === 'sawah' || jenis === 'pegunungan' || jenis === 'kuburan' || jenis === 'perkemahan' || jenis === 'masjid-jauh')
    return (
      <Lapisan d={1.25} k={kamera}>
        <Rumput y={H + 40} warna={nada(sesuai('#3f6b2a', p), -0.25)} seed={99} t={t} padat={36} tinggi={110} />
      </Lapisan>
    );
  if (jenis === 'langit')
    return (
      <Lapisan d={1.4} k={kamera}>
        {/* gumpalan awan yang sesekali melintas cepat di depan (kesan kecepatan terbang) */}
        <AwanMelintas n={2} y0={1800} y1={1950} v={420} s0={2.6} s1={3.4} warna={sesuai('#ffffff', p, 0.1)} op={0.55} seed={21} t={t} />
      </Lapisan>
    );
  if (jenis === 'gua')
    return (
      <Lapisan d={1.3} k={kamera}>
        <path d={`M -500 ${H + 200} L -500 1500 Q -200 1560 -60 1760 Q 40 1900 60 ${H + 200} Z`} fill="#0f0c16" />
        <path d={`M 1580 ${H + 200} L 1580 1420 Q 1300 1520 1180 1740 Q 1080 1900 1060 ${H + 200} Z`} fill="#0f0c16" />
      </Lapisan>
    );
  return null;
};

// ───────── benda latar yang bisa dipilih, digeser, diperbesar & dihapus di pratinjau ─────────
const Gubuk = bisaDiatur('rumah', GubukAsli);
const Kelapa = bisaDiatur('pohon kelapa', KelapaAsli);
const Pinus = bisaDiatur('pohon pinus', PinusAsli);
const Joglo = bisaDiatur('rumah joglo', JogloAsli);
const Gapura = bisaDiatur('gapura', GapuraAsli);
const Perahu = bisaDiatur('perahu', PerahuAsli);
const Panji = bisaDiatur('panji', PanjiAsli);
const BangunanCandi = bisaDiatur('candi', BangunanCandiAsli);
const PohonRimba = bisaDiatur('pohon', PohonRimbaAsli);
const Pisang = bisaDiatur('pohon pisang', PisangAsli);
const Pakis = bisaDiatur('pakis', PakisAsli);
const Gedung = bisaDiatur('gedung', GedungAsli);
const Lapak = bisaDiatur('lapak', LapakAsli);
const Nisan = bisaDiatur('nisan', NisanAsli);
const Kamboja = bisaDiatur('pohon kamboja', KambojaAsli);
const Tenda = bisaDiatur('tenda', TendaAsli);
export const Kurma = bisaDiatur('pohon kurma', KurmaAsli);
const RumahTanah = bisaDiatur('rumah', RumahTanahAsli);
const Sumur = bisaDiatur('sumur', SumurAsli);
const Gentong = bisaDiatur('gentong', GentongAsli);
const RumahMenara = bisaDiatur('rumah menara', RumahMenaraAsli);
const PohonKemenyan = bisaDiatur('pohon kemenyan', PohonKemenyanAsli);
const KuilMatahari = bisaDiatur('kuil', KuilMatahariAsli);
const ApiUnggun = bisaDiatur('api unggun', ApiUnggunAsli);
const BangunanMasjid = bisaDiatur('masjid', BangunanMasjidAsli);
const Beduk = bisaDiatur('beduk', BedukAsli);
const TempatWudu = bisaDiatur('tempat wudu', TempatWuduAsli);
const LampuGantung = bisaDiatur('lampu gantung', LampuGantungAsli);
const Bambu = bisaDiatur('bambu', BambuAsli);
const KemahKanvas = bisaDiatur('kemah', KemahKanvasAsli);
const KemahBadui = bisaDiatur('kemah', KemahBaduiAsli);
