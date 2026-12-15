// Latar berlapis (parallax) yang digambar sebagai SVG: desa, gua, hutan bambu, puncak gunung.
// Setiap lapisan punya "kedalaman": makin dekat, makin besar pergeserannya saat kamera bergerak.
import React from 'react';
import type {JenisLatar, Waktu} from '../../shared/tipe';
import {campur, nada, GARIS} from '../warna';
import {Pendar} from '../efek/Pendar';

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
}

export const PALET: Record<Waktu, Palet> = {
  pagi: {langit: ['#7cc8f2', '#bfe6f7', '#ffe7c2'], matahari: '#fff2b3', bulan: false, kabut: '#eaf6ff', cahaya: 1},
  siang: {langit: ['#3d9be0', '#8fd0f5', '#d6f1ff'], matahari: '#fffbe0', bulan: false, kabut: '#ffffff', cahaya: 1},
  senja: {langit: ['#2a1d4f', '#c4486a', '#ffb067'], matahari: '#ffd27a', bulan: false, kabut: '#ffc9a0', cahaya: 0.75},
  malam: {langit: ['#070b1f', '#16244d', '#2f4a7a'], matahari: '#f4f1d0', bulan: true, kabut: '#5d7ab0', cahaya: 0.4},
};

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
      {p.bulan ? (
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
          <circle cx={760} cy={p.cahaya < 1 ? 900 : 360} r={420} fill={`url(#sinar-${id})`} />
          <circle cx={760} cy={p.cahaya < 1 ? 900 : 360} r={p.cahaya < 1 ? 130 : 90} fill={p.matahari} />
        </g>
      )}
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
function Gubuk({x, y, s, p, lampu}: {x: number; y: number; s: number; p: Palet; lampu: boolean}) {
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

function Kelapa({x, y, s, p, t, seed}: {x: number; y: number; s: number; p: Palet; t: number; seed: number}) {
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
function Bambu({x, y0, tinggi, lebar, warna, t, seed}: {x: number; y0: number; tinggi: number; lebar: number; warna: string; t: number; seed: number}) {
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
function Pinus({x, y, s, warna}: {x: number; y: number; s: number; warna: string}) {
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
function Joglo({x, y, s, p, lampu}: {x: number; y: number; s: number; p: Palet; lampu: boolean}) {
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

function Gapura({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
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
function Perahu({x, y, s, p, t}: {x: number; y: number; s: number; p: Palet; t: number}) {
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
function Panji({x, y, s, warna, t, seed}: {x: number; y: number; s: number; warna: string; t: number; seed: number}) {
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
function BangunanCandi({x, y, s, p}: {x: number; y: number; s: number; p: Palet}) {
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

export const Latar: React.FC<{jenis: JenisLatar; waktu: Waktu; t: number; kamera: Kamera; id: string}> = ({jenis, waktu, t, kamera, id}) => {
  const p = PALET[waktu] ?? PALET.siang;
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
    case 'desa':
    default:
      return <Desa p={p} t={t} k={kamera} id={id} />;
  }
};

/** Lapisan depan opsional (dipanggil setelah karakter) — untuk efek kedalaman. */
export const LatarDepan: React.FC<{jenis: JenisLatar; waktu: Waktu; t: number; kamera: Kamera}> = ({jenis, waktu, t, kamera}) => {
  const p = PALET[waktu] ?? PALET.siang;
  if (jenis === 'desa' || jenis === 'hutan-bambu' || jenis === 'padang')
    return (
      <Lapisan d={1.25} k={kamera}>
        <Rumput y={H + 40} warna={nada(sesuai('#3f6b2a', p), -0.25)} seed={99} t={t} padat={36} tinggi={110} />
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
