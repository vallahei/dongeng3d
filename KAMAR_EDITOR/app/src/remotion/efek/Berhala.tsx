// Berhala (patung sesembahan) zaman jahiliyah: batu, emas, kayu, dan deretan berhala.
// Sumbu lokal: alas patung di (0,0), patung tumbuh ke atas (-y). Tinggi ±420 (setinggi tokoh).
import React from 'react';
import {GARIS, nada} from '../warna';
import {Pendar} from './Pendar';

export type JenisBerhala = 'batu' | 'emas' | 'kayu' | 'tembaga' | 'bulan';

function Alas({w, h, warna}: {w: number; h: number; warna: string}) {
  return (
    <g>
      <rect x={-w / 2} y={-h} width={w} height={h} fill={warna} stroke={GARIS} strokeWidth={5} />
      <rect x={-w / 2 - 14} y={-h - 16} width={w + 28} height={18} fill={nada(warna, 0.12)} stroke={GARIS} strokeWidth={4} />
      <rect x={-w / 2 - 14} y={-14} width={w + 28} height={14} fill={nada(warna, -0.12)} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

/** Wajah patung: mata kosong & mulut datar — kaku, tak bernyawa. */
function WajahPatung({warna, y = 0}: {warna: string; y?: number}) {
  const gelap = nada(warna, -0.45);
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M -24 -6 L -8 -6" stroke={gelap} strokeWidth={6} strokeLinecap="round" />
      <path d="M 8 -6 L 24 -6" stroke={gelap} strokeWidth={6} strokeLinecap="round" />
      <path d="M 0 -2 L -4 16 L 4 16" fill="none" stroke={gelap} strokeWidth={4} strokeLinejoin="round" />
      <path d="M -12 30 L 12 30" stroke={gelap} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export const Berhala: React.FC<{jenis: JenisBerhala; t: number; skala?: number}> = ({jenis, t, skala = 1}) => {
  const kilau = 0.5 + 0.5 * Math.sin(t * 2.2);
  switch (jenis) {
    case 'batu': {
      const c = '#8d8a86';
      return (
        <g transform={`scale(${skala})`}>
          <Alas w={150} h={70} warna="#7a6a58" />
          <g transform="translate(0 -86)">
            <path d="M -70 0 L -64 -170 Q -60 -200 -40 -206 L 40 -206 Q 60 -200 64 -170 L 70 0 Z" fill={c} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
            <path d="M -40 -150 Q 0 -130 40 -150 M -50 -90 Q 0 -70 50 -90" fill="none" stroke={nada(c, -0.2)} strokeWidth={4} />
            <path d="M -30 -40 L -20 -10 M 24 -60 L 34 -24" stroke={nada(c, -0.3)} strokeWidth={3} />
            <ellipse cx={0} cy={-260} rx={56} ry={62} fill={c} stroke={GARIS} strokeWidth={6} />
            <WajahPatung warna={c} y={-262} />
            <path d="M -46 -300 Q 0 -340 46 -300" fill="none" stroke={nada(c, -0.2)} strokeWidth={5} />
          </g>
        </g>
      );
    }
    case 'emas':
    case 'tembaga': {
      const c = jenis === 'emas' ? '#e2b13c' : '#b8703a';
      const tepi = nada(c, -0.3);
      return (
        <g transform={`scale(${skala})`}>
          <Pendar cx={0} cy={-260} rx={230} ry={300} warna={jenis === 'emas' ? '#ffd46b' : '#ff9a5a'} op={0.22 + 0.12 * kilau} />
          <Alas w={170} h={90} warna="#6a5040" />
          <g transform="translate(0 -106)">
            {/* jubah patung */}
            <path d="M -66 0 L -56 -180 Q -40 -214 0 -218 Q 40 -214 56 -180 L 66 0 Z" fill={c} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
            <path d="M -56 -120 L 56 -120 M -60 -60 L 60 -60" stroke={tepi} strokeWidth={5} />
            {/* lengan bersilang di dada */}
            <path d="M -60 -170 Q -20 -140 40 -150 L 40 -128 Q -10 -122 -62 -146 Z" fill={nada(c, 0.08)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
            <path d="M 60 -170 Q 20 -140 -40 -150 L -40 -128 Q 10 -122 62 -146 Z" fill={nada(c, -0.06)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
            {/* kepala bermahkota */}
            <ellipse cx={0} cy={-268} rx={50} ry={56} fill={c} stroke={GARIS} strokeWidth={6} />
            <WajahPatung warna={c} y={-268} />
            <path d="M -50 -300 L -58 -360 L -26 -330 L 0 -376 L 26 -330 L 58 -360 L 50 -300 Q 0 -316 -50 -300 Z" fill={nada(c, 0.12)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
            <circle cx={0} cy={-326} r={9} fill="#c0392b" stroke={GARIS} strokeWidth={3} />
            <path d={`M -30 -250 L -20 -240`} stroke="#fff6d0" strokeWidth={4} opacity={kilau} />
          </g>
          {/* sesajen */}
          <ellipse cx={-110} cy={-6} rx={34} ry={10} fill="#8a6a3a" stroke={GARIS} strokeWidth={3} />
          <circle cx={-118} cy={-16} r={9} fill="#c0392b" />
          <circle cx={-100} cy={-18} r={8} fill="#6b3a7a" />
          <ellipse cx={110} cy={-6} rx={30} ry={9} fill="#8a6a3a" stroke={GARIS} strokeWidth={3} />
          <path d={`M 110 -14 q -8 -20 0 -${30 + 8 * kilau} q 8 20 0 ${30 + 8 * kilau}`} fill="#ffb347" />
        </g>
      );
    }
    case 'kayu': {
      const c = '#8a5a32';
      return (
        <g transform={`scale(${skala})`}>
          <Alas w={120} h={40} warna="#6a5848" />
          <g transform="translate(0 -56)">
            <rect x={-48} y={-330} width={96} height={330} rx={10} fill={c} stroke={GARIS} strokeWidth={6} />
            {[-290, -190, -90].map((y, i) => (
              <g key={y}>
                <path d={`M -48 ${y + 50} L 48 ${y + 50}`} stroke={nada(c, -0.3)} strokeWidth={5} />
                <circle cx={-18} cy={y} r={9} fill={nada(c, -0.5)} />
                <circle cx={18} cy={y} r={9} fill={nada(c, -0.5)} />
                <path d={i === 1 ? `M -20 ${y + 26} Q 0 ${y + 14} 20 ${y + 26}` : `M -20 ${y + 22} Q 0 ${y + 36} 20 ${y + 22}`} fill="none" stroke={nada(c, -0.5)} strokeWidth={5} />
              </g>
            ))}
            {/* sayap kayu di puncak */}
            <path d="M -48 -320 L -110 -360 L -48 -290 Z M 48 -320 L 110 -360 L 48 -290 Z" fill={nada(c, 0.1)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
          </g>
        </g>
      );
    }
    case 'bulan': {
      // tugu batu berhias bulan sabit — sesembahan benda langit
      const c = '#a49a8c';
      return (
        <g transform={`scale(${skala})`}>
          <Alas w={130} h={50} warna="#7a6a58" />
          <path d="M -40 -66 L -30 -300 L 30 -300 L 40 -66 Z" fill={c} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -20 -360 A 50 50 0 1 0 30 -290 A 38 38 0 1 1 -20 -360 Z" fill="#e8d27a" stroke={GARIS} strokeWidth={5} />
          <path d="M -28 -140 L 28 -140 M -32 -220 L 32 -220" stroke={nada(c, -0.25)} strokeWidth={4} />
        </g>
      );
    }
  }
};

/** Deretan berhala aneka rupa (untuk pelataran berhala / balairung raja penyembah berhala). */
export const DeretanBerhala: React.FC<{t: number}> = ({t}) => (
  <g>
    <g transform="translate(-260 0) scale(0.62)">
      <Berhala jenis="kayu" t={t} />
    </g>
    <g transform="translate(260 0) scale(0.62)">
      <Berhala jenis="batu" t={t} />
    </g>
    <g transform="translate(-130 -10) scale(0.7)">
      <Berhala jenis="bulan" t={t} />
    </g>
    <g transform="translate(130 -10) scale(0.7)">
      <Berhala jenis="tembaga" t={t} />
    </g>
    <g transform="translate(0 -14) scale(0.82)">
      <Berhala jenis="emas" t={t} />
    </g>
  </g>
);
