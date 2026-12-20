// Perlengkapan ibadah yang menyertai aksi tokoh: sajadah (sholat), rehal + mushaf (mengaji), tasbih (bertasbih).
// Koordinat lokal tokoh: kaki di (0,0), menghadap kanan.
import React from 'react';
import {GARIS, nada} from '../warna';

const mudah = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Sajadah terbentang di lantai (tampak samping agak dari atas), mihrab di ujung depan. */
export const Sajadah: React.FC<{warna?: string}> = ({warna = '#9b1d2a'}) => {
  const tepi = '#e2b553';
  const gelap = nada(warna, -0.25);
  // jajar genjang perspektif: depan (x besar) = arah kiblat
  const a = {x1: -150, x2: 360, y1: 14, y2: -20, miring: 26};
  return (
    <g>
      {/* rumbai ujung */}
      {Array.from({length: 9}, (_, i) => {
        const u = i / 8;
        const yb = a.y1 + (a.y2 - a.y1) * u;
        const xb = a.x1 + a.miring * u;
        const xd = a.x2 + a.miring * u;
        return (
          <g key={i} stroke={tepi} strokeWidth={3} strokeLinecap="round">
            <line x1={xb} y1={yb} x2={xb - 14} y2={yb + 1} />
            <line x1={xd} y1={yb} x2={xd + 14} y2={yb - 1} />
          </g>
        );
      })}
      <path d={`M ${a.x1} ${a.y1} L ${a.x2} ${a.y1} L ${a.x2 + a.miring} ${a.y2} L ${a.x1 + a.miring} ${a.y2} Z`} fill={warna} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      {/* bingkai emas */}
      <path d={`M ${a.x1 + 12} ${a.y1 - 4} L ${a.x2 - 10} ${a.y1 - 4} L ${a.x2 + a.miring - 14} ${a.y2 + 4} L ${a.x1 + a.miring + 10} ${a.y2 + 4} Z`} fill="none" stroke={tepi} strokeWidth={3} />
      <path d={`M ${a.x1 + 24} ${a.y1 - 8} L ${a.x2 - 22} ${a.y1 - 8} L ${a.x2 + a.miring - 26} ${a.y2 + 8} L ${a.x1 + a.miring + 22} ${a.y2 + 8} Z`} fill={gelap} opacity={0.5} />
      {/* mihrab (lengkung) di ujung depan */}
      <path d={`M ${a.x2 - 96} ${a.y1 - 8} L ${a.x2 - 80} ${a.y2 + 8} Q ${a.x2 - 40} ${a.y2 - 2} ${a.x2 - 22} ${a.y2 + 8} L ${a.x2 - 22} ${a.y1 - 8} Z`} fill={nada(warna, 0.12)} stroke={tepi} strokeWidth={2.5} />
      {/* motif belah ketupat */}
      {[-60, 20, 100, 180].map((x) => (
        <path key={x} d={`M ${x} ${(a.y1 + a.y2) / 2} l 16 -8 l 16 8 l -16 8 Z`} fill="none" stroke={tepi} strokeWidth={2} opacity={0.8} />
      ))}
    </g>
  );
};

/** Baris tulisan Arab (coretan) di halaman mushaf. */
function Baris({x1, x2, y, n}: {x1: number; x2: number; y: number; n: number}) {
  const d: string[] = [];
  const lebar = x2 - x1;
  for (let i = 0; i < n; i++) {
    const yy = y + i * 9;
    let s = `M ${x1} ${yy}`;
    for (let j = 1; j <= 6; j++) s += ` q ${lebar / 12} ${j % 2 ? -4 : 3} ${lebar / 6} ${j % 3 === 0 ? -2 : 0}`;
    d.push(s);
  }
  return <path d={d.join(' ')} fill="none" stroke="#3b2f22" strokeWidth={2.2} strokeLinecap="round" opacity={0.75} />;
}

/** Mushaf terbuka (dipusatkan di punggung buku), halaman condong ke pembaca (kiri). */
export const Mushaf: React.FC<{t: number; skala?: number}> = ({t, skala = 1}) => {
  // balik halaman tiap 9 detik (0,7 dtk)
  const siklus = 9;
  const u = (t % siklus) / siklus;
  const k = t > 2 && u > 0.92 ? mudah((u - 0.92) / 0.078) : -1;
  const kulit = '#1f6b47';
  const emas = '#e2b553';
  return (
    <g transform={`scale(${skala})`}>
      {/* sampul */}
      <path d="M -62 6 L -4 18 L 58 4 L 62 10 L -4 26 L -66 12 Z" fill={kulit} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      {/* halaman kiri & kanan */}
      <path d="M -58 -40 Q -30 -48 -4 -38 L -4 18 Q -30 8 -60 6 Z" fill="#fbf4dc" stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M -4 -38 Q 24 -50 54 -42 L 56 4 Q 26 4 -4 18 Z" fill="#f6edd0" stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      <g transform="skewY(4)">
        <Baris x1={-52} x2={-12} y={-30} n={5} />
      </g>
      <g transform="skewY(-6)">
        <Baris x1={4} x2={48} y={-28} n={5} />
      </g>
      {/* hiasan tepi emas */}
      <path d="M -56 -36 Q -30 -44 -6 -34 M -2 -34 Q 24 -46 52 -38" fill="none" stroke={emas} strokeWidth={2.5} />
      {/* halaman yang sedang dibalik (dari kiri ke kanan: mushaf dibaca kanan → kiri) */}
      {k >= 0 ? (
        <g transform={`translate(-4 0) scale(${Math.cos(k * Math.PI)} 1) translate(4 0)`}>
          <path d="M -4 -38 Q -30 -54 -56 -44 L -58 2 Q -30 4 -4 18 Z" fill={k < 0.5 ? '#fffaf0' : '#efe4c4'} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
        </g>
      ) : null}
    </g>
  );
};

/** Rehal kayu bersilang (tampak samping) dengan mushaf terbuka di atasnya. x/y = titik lantai di bawah rehal. */
export const Rehal: React.FC<{t: number}> = ({t}) => {
  const kayu = '#8a5a2b';
  const gelap = nada(kayu, -0.2);
  return (
    <g>
      <ellipse cx={0} cy={4} rx={70} ry={10} fill="#000" opacity={0.22} />
      {/* dua papan bersilang membentuk X */}
      <path d="M -46 0 L 26 -78 L 40 -72 L -32 2 Z" fill={gelap} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 46 0 L -26 -78 L -40 -72 L 32 2 Z" fill={kayu} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      {/* ukiran */}
      <path d="M -6 -40 l 6 -8 l 6 8 l -6 8 Z" fill="#c99a5b" stroke={GARIS} strokeWidth={2} />
      <g transform="translate(0 -84)">
        <Mushaf t={t} />
      </g>
    </g>
  );
};

/** Tasbih tergantung dari genggaman (0,0 = genggaman, sumbu y = arah gravitasi). Butir bergeser satu per satu. */
export const Tasbih: React.FC<{t: number; laju?: number; warna?: string}> = ({t, laju = 1.8, warna = '#5b2e14'}) => {
  const N = 24;
  const klik = t * laju;
  const geser = Math.floor(klik) + mudah((klik % 1) / 0.35);
  const rx = 20;
  const ry = 44;
  const cy = 46;
  const butir = Array.from({length: N}, (_, i) => {
    const a = ((i + geser) / N) * Math.PI * 2;
    return {x: Math.sin(a) * rx, y: cy - Math.cos(a) * ry, depan: Math.cos(a) < 0.2, i};
  });
  const ayun = Math.sin(t * 2.1) * 4;
  return (
    <g transform={`rotate(${ayun})`}>
      {/* benang */}
      <ellipse cx={0} cy={cy} rx={rx} ry={ry} fill="none" stroke="#3a2412" strokeWidth={1.5} />
      {butir.map((b) => (
        <circle key={b.i} cx={b.x} cy={b.y} r={5.2} fill={b.i === 0 ? '#e2b553' : warna} stroke={GARIS} strokeWidth={1.6} />
      ))}
      {/* imam (butir kepala) & rumbai */}
      <g transform={`translate(0 ${cy + ry + 2})`}>
        <ellipse cx={0} cy={6} rx={5} ry={8} fill={warna} stroke={GARIS} strokeWidth={1.6} />
        <path d={`M -5 13 L ${-8 + ayun * 0.6} 36 L ${8 + ayun * 0.6} 36 L 5 13 Z`} fill="#c9302c" stroke={GARIS} strokeWidth={1.6} strokeLinejoin="round" />
        <path d={`M -3 18 L ${-4 + ayun * 0.6} 34 M 2 18 L ${3 + ayun * 0.6} 34`} stroke="#8f1d1a" strokeWidth={1.4} />
      </g>
    </g>
  );
};
