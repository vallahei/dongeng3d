// Alat kerja yang digenggam tokoh. Sumbu lokal sama dengan senjata: genggaman di (0,0), badan alat ke +y.
import React from 'react';
import {GARIS, nada} from '../warna';

const KAYU = '#8a5a32';
const BESI = '#b8c2cc';
const G = 4;

const Batang = ({dari, ke, lebar = 14, warna = KAYU}: {dari: number; ke: number; lebar?: number; warna?: string}) => (
  <rect x={-lebar / 2} y={Math.min(dari, ke)} width={lebar} height={Math.abs(ke - dari)} rx={lebar / 2} fill={warna} stroke={GARIS} strokeWidth={G} />
);

export const BARANG_KECIL = new Set(['surat', 'ranting', 'bunga', 'kurma', 'cincin']);

/** Benda kecil (dibawa di paruh burung atau digenggam); titik (0,0) = titik pegang/gigit. */
export const BarangKecil: React.FC<{id: string; t: number}> = ({id, t}) => {
  const ayun = Math.sin(t * 3.2) * 6;
  switch (id) {
    case 'surat':
    case 'map':
      return (
        <g transform={`rotate(${ayun}) translate(-6 6)`}>
          {/* gulungan surat dengan pita & segel merah */}
          <rect x={-58} y={0} width={116} height={30} rx={14} fill="#f3e6c4" stroke={GARIS} strokeWidth={4} />
          <ellipse cx={-58} cy={15} rx={9} ry={15} fill="#e2cfa0" stroke={GARIS} strokeWidth={4} />
          <ellipse cx={58} cy={15} rx={9} ry={15} fill="#e2cfa0" stroke={GARIS} strokeWidth={4} />
          <rect x={-10} y={-2} width={20} height={34} fill="#b8302a" stroke={GARIS} strokeWidth={3} />
          <circle cx={0} cy={36} r={11} fill="#c0392b" stroke={GARIS} strokeWidth={3} />
          <circle cx={0} cy={36} r={4} fill="#8e231c" />
        </g>
      );
    case 'ranting':
      return (
        <g transform={`rotate(${ayun})`}>
          <path d="M -60 4 Q 0 -4 60 8" stroke="#6e4a2e" strokeWidth={8} fill="none" strokeLinecap="round" />
          {[-40, -12, 18, 44].map((x, i) => (
            <ellipse key={x} cx={x} cy={i % 2 ? 16 : -6} rx={16} ry={7} fill="#6f9a3f" stroke={GARIS} strokeWidth={3} transform={`rotate(${i % 2 ? 25 : -25} ${x} ${i % 2 ? 16 : -6})`} />
          ))}
        </g>
      );
    case 'bunga':
      return (
        <g transform={`rotate(${ayun})`}>
          <path d="M 0 0 Q 6 30 0 60" stroke="#3f7d32" strokeWidth={6} fill="none" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-16} rx={10} ry={16} fill="#e8507a" stroke={GARIS} strokeWidth={3} transform={`rotate(${a})`} />
          ))}
          <circle r={8} fill="#ffd54f" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'kurma':
      return (
        <g transform={`rotate(${ayun})`}>
          <path d="M 0 0 L 0 14" stroke="#8a5a32" strokeWidth={4} />
          <ellipse cx={0} cy={30} rx={12} ry={18} fill="#7a3418" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'cincin':
      return (
        <g transform={`rotate(${ayun})`}>
          <circle cx={0} cy={18} r={16} fill="none" stroke="#e6b422" strokeWidth={7} />
          <circle cx={0} cy={18} r={16} fill="none" stroke={GARIS} strokeWidth={2} />
          <circle cx={0} cy={0} r={7} fill="#5ad1e6" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    default:
      return null;
  }
};

export const ALAT_DIGAMBAR = new Set([
  'surat', 'ranting', 'bunga', 'kurma', 'cincin',
  'cangkul', 'sabit', 'keranjang', 'pikulan', 'jala', 'pancing', 'dayung', 'tongkat', 'kapak-kayu', 'palu', 'sekop', 'gergaji', 'kunci-inggris', 'obeng', 'kuas',
  'laptop', 'ponsel', 'map', 'tas-kerja', 'buku', 'mikrofon', 'kamera', 'gitar', 'seruling', 'wajan', 'nampan', 'sapu', 'ember', 'gunting', 'suntik', 'payung',
  'senter', 'obor', 'lentera', 'pentungan', 'peluit', 'selang', 'senapan', 'bendera', 'tongkat-sihir', 'lampu-ajaib', 'cermin-ajaib', 'tongkat-gembala',
]);

export const Alat: React.FC<{id: string; t: number}> = ({id, t}) => {
  const kelip = 0.85 + Math.sin(t * 11) * 0.1;
  if (BARANG_KECIL.has(id))
    return (
      <g transform="translate(0 6) scale(1.3)">
        <BarangKecil id={id} t={t * 0} />
      </g>
    );
  switch (id) {
    case 'cangkul':
      return (
        <g>
          <Batang dari={-110} ke={190} />
          <path d="M -6 176 L 86 168 L 92 240 L 6 226 Z" fill={BESI} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          <path d="M 80 172 L 86 236" stroke={nada(BESI, 0.4)} strokeWidth={5} />
        </g>
      );
    case 'sabit':
      return (
        <g>
          <Batang dari={-30} ke={70} lebar={16} />
          <path d="M -4 66 Q 90 70 110 160 Q 60 110 -2 96 Z" fill={BESI} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        </g>
      );
    case 'keranjang':
      return (
        <g>
          <path d="M -40 30 Q 0 -30 40 30" fill="none" stroke={KAYU} strokeWidth={8} />
          <path d="M -60 30 L 60 30 L 46 120 L -46 120 Z" fill="#c99a52" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          {[50, 72, 94].map((y) => <path key={y} d={`M -56 ${y} L 56 ${y}`} stroke={nada('#c99a52', -0.3)} strokeWidth={3} />)}
          <circle cx={-20} cy={26} r={14} fill="#d6324a" stroke={GARIS} strokeWidth={3} />
          <circle cx={12} cy={22} r={14} fill="#6aa84f" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'pikulan':
      return (
        <g>
          <rect x={-180} y={-8} width={360} height={16} rx={8} fill={KAYU} stroke={GARIS} strokeWidth={G} />
          {[-160, 160].map((x) => (
            <g key={x}>
              <path d={`M ${x - 30} 90 L ${x} 4 L ${x + 30} 90`} fill="none" stroke={GARIS} strokeWidth={3} />
              <path d={`M ${x - 50} 90 L ${x + 50} 90 L ${x + 38} 150 L ${x - 38} 150 Z`} fill="#c99a52" stroke={GARIS} strokeWidth={G} />
            </g>
          ))}
        </g>
      );
    case 'jala':
      return (
        <g>
          <path d="M 0 0 Q -70 60 -60 170 Q 0 200 60 170 Q 70 60 0 0 Z" fill="#d8cfae" opacity={0.85} stroke={GARIS} strokeWidth={G} />
          {[-40, -20, 0, 20, 40].map((x) => <path key={x} d={`M 0 6 L ${x} 186`} stroke={nada('#d8cfae', -0.4)} strokeWidth={2} />)}
          {[60, 100, 140].map((y) => <path key={y} d={`M ${-y / 3 - 10} ${y} Q 0 ${y + 10} ${y / 3 + 10} ${y}`} fill="none" stroke={nada('#d8cfae', -0.4)} strokeWidth={2} />)}
          {[-50, -25, 0, 25, 50].map((x) => <circle key={x} cx={x} cy={176} r={5} fill="#5a5a5a" />)}
        </g>
      );
    case 'pancing':
      return (
        <g>
          <Batang dari={-40} ke={330} lebar={9} warna="#5a3a22" />
          <circle cx={10} cy={20} r={12} fill="#9aa3ad" stroke={GARIS} strokeWidth={3} />
          <path d={`M 0 330 Q ${60 + Math.sin(t * 2) * 10} 300 ${80 + Math.sin(t * 2) * 12} 200`} fill="none" stroke="#f2f2ee" strokeWidth={2} />
          <circle cx={80 + Math.sin(t * 2) * 12} cy={200} r={7} fill="#d6324a" stroke={GARIS} strokeWidth={2} />
        </g>
      );
    case 'dayung':
      return (
        <g>
          <Batang dari={-70} ke={250} lebar={13} />
          <path d="M -24 240 Q 0 230 24 240 L 20 340 Q 0 352 -20 340 Z" fill={nada(KAYU, 0.15)} stroke={GARIS} strokeWidth={G} />
        </g>
      );
    case 'tongkat':
      return <Batang dari={-150} ke={200} lebar={16} warna="#7a5030" />;
    case 'tongkat-gembala':
      return (
        <g>
          <Batang dari={-150} ke={200} lebar={14} warna="#7a5030" />
          <path d="M 0 -146 Q 0 -200 -40 -200 Q -70 -196 -66 -160" fill="none" stroke={GARIS} strokeWidth={22} strokeLinecap="round" />
          <path d="M 0 -146 Q 0 -200 -40 -200 Q -70 -196 -66 -160" fill="none" stroke="#7a5030" strokeWidth={14} strokeLinecap="round" />
        </g>
      );
    case 'kapak-kayu':
      return (
        <g>
          <Batang dari={-40} ke={190} lebar={16} />
          <path d="M -6 150 L 64 128 Q 86 170 64 212 L -6 194 Z" fill={BESI} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        </g>
      );
    case 'palu':
      return (
        <g>
          <Batang dari={-20} ke={110} lebar={14} />
          <rect x={-46} y={100} width={92} height={36} rx={6} fill="#5a6068" stroke={GARIS} strokeWidth={G} />
        </g>
      );
    case 'sekop':
      return (
        <g>
          <Batang dari={-100} ke={170} lebar={14} />
          <rect x={-26} y={-120} width={52} height={22} rx={10} fill="#2a2a2a" stroke={GARIS} strokeWidth={G} />
          <path d="M -40 168 L 40 168 L 36 250 Q 0 286 -36 250 Z" fill={BESI} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        </g>
      );
    case 'gergaji':
      return (
        <g>
          <path d="M -26 -20 L 26 -20 L 30 40 L -30 40 Z" fill="#c0392b" stroke={GARIS} strokeWidth={G} />
          <path d={`M -24 40 L 30 40 L 16 250 ${Array.from({length: 10}).map((_, i) => `L ${i % 2 ? 2 : -10} ${250 - i * 21}`).join(' ')} L -24 40 Z`} fill={BESI} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
        </g>
      );
    case 'kunci-inggris':
      return (
        <g>
          <rect x={-10} y={-20} width={20} height={150} rx={8} fill={BESI} stroke={GARIS} strokeWidth={G} />
          <path d="M -30 130 L 30 130 L 30 170 L 12 170 L 12 150 L -12 150 L -12 170 L -30 170 Z" fill={BESI} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        </g>
      );
    case 'obeng':
      return (
        <g>
          <rect x={-12} y={-30} width={24} height={60} rx={8} fill="#e8c547" stroke={GARIS} strokeWidth={G} />
          <rect x={-4} y={30} width={8} height={80} fill={BESI} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'kuas':
      return (
        <g>
          <Batang dari={-40} ke={90} lebar={10} warna="#c0392b" />
          <rect x={-9} y={86} width={18} height={20} fill={BESI} stroke={GARIS} strokeWidth={3} />
          <path d="M -9 104 Q 0 150 9 104 Z" fill="#2f5a9a" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'laptop':
      return (
        <g transform="rotate(-80)">
          <rect x={-10} y={-70} width={140} height={100} rx={8} fill="#3a3f48" stroke={GARIS} strokeWidth={G} />
          <rect x={2} y={-58} width={116} height={76} rx={4} fill="#8fd0ff" />
          <path d="M 10 -40 L 70 -40 M 10 -26 L 96 -26 M 10 -12 L 60 -12" stroke="#2f5a9a" strokeWidth={5} />
          <path d="M -20 30 L 140 30 L 150 44 L -30 44 Z" fill="#9aa3ad" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        </g>
      );
    case 'ponsel':
      return (
        <g>
          <rect x={-22} y={-50} width={44} height={84} rx={8} fill="#1e1e22" stroke={GARIS} strokeWidth={G} />
          <rect x={-16} y={-42} width={32} height={66} rx={4} fill="#8fd0ff" opacity={kelip} />
        </g>
      );
    case 'map':
      return (
        <g>
          <rect x={-50} y={10} width={100} height={130} rx={5} fill="#e8c547" stroke={GARIS} strokeWidth={G} />
          <rect x={-42} y={2} width={88} height={128} rx={3} fill="#f8f8f2" stroke={GARIS} strokeWidth={3} />
          {[30, 50, 70, 90].map((y) => <path key={y} d={`M -32 ${y} L 32 ${y}`} stroke="#9aa3ad" strokeWidth={4} />)}
        </g>
      );
    case 'tas-kerja':
      return (
        <g>
          <path d="M -26 30 Q -26 -6 0 -6 Q 26 -6 26 30" fill="none" stroke={GARIS} strokeWidth={10} />
          <path d="M -26 30 Q -26 -6 0 -6 Q 26 -6 26 30" fill="none" stroke="#3a2416" strokeWidth={5} />
          <rect x={-80} y={26} width={160} height={110} rx={10} fill="#4a2c17" stroke={GARIS} strokeWidth={G} />
          <rect x={-8} y={52} width={16} height={14} fill="#e0b245" stroke={GARIS} strokeWidth={2} />
        </g>
      );
    case 'buku':
      return (
        <g>
          <rect x={-46} y={0} width={92} height={120} rx={4} fill="#2d6a4f" stroke={GARIS} strokeWidth={G} />
          <rect x={-40} y={6} width={6} height={108} fill={nada('#2d6a4f', -0.3)} />
          <rect x={-20} y={30} width={50} height={16} fill="#e0b245" />
        </g>
      );
    case 'mikrofon':
      return (
        <g>
          <rect x={-10} y={-60} width={20} height={100} rx={8} fill="#2a2a2e" stroke={GARIS} strokeWidth={G} />
          <circle cx={0} cy={-78} r={26} fill="#9aa3ad" stroke={GARIS} strokeWidth={G} />
          <path d="M -20 -84 L 20 -84 M -22 -72 L 22 -72" stroke="#5a6068" strokeWidth={3} />
          <path d="M -20 40 Q -60 120 -10 190" fill="none" stroke="#1e1e22" strokeWidth={5} />
        </g>
      );
    case 'kamera':
      return (
        <g>
          <rect x={-60} y={10} width={120} height={80} rx={10} fill="#2a2a2e" stroke={GARIS} strokeWidth={G} />
          <circle cx={0} cy={50} r={28} fill="#5a6068" stroke={GARIS} strokeWidth={G} />
          <circle cx={0} cy={50} r={15} fill="#3fa7d6" />
          <rect x={30} y={0} width={24} height={14} rx={3} fill="#9aa3ad" stroke={GARIS} strokeWidth={2} />
        </g>
      );
    case 'gitar':
      return (
        <g>
          <rect x={-10} y={-80} width={20} height={190} fill="#4a2c17" stroke={GARIS} strokeWidth={G} />
          <path d="M 0 100 C -90 96 -90 180 -50 196 C -100 220 -90 320 0 320 C 90 320 100 220 50 196 C 90 180 90 96 0 100 Z" fill="#c97b2a" stroke={GARIS} strokeWidth={G} />
          <circle cx={0} cy={210} r={22} fill="#2a1a10" />
          <rect x={-26} y={270} width={52} height={12} fill="#2a1a10" />
        </g>
      );
    case 'seruling':
      return (
        <g>
          <Batang dari={-20} ke={170} lebar={14} warna="#c9a45a" />
          {[40, 70, 100, 130].map((y) => <circle key={y} cx={0} cy={y} r={3.5} fill="#3a2416" />)}
        </g>
      );
    case 'wajan':
      return (
        <g>
          <Batang dari={-20} ke={90} lebar={14} warna="#2a2a2a" />
          <ellipse cx={0} cy={160} rx={78} ry={70} fill="#3a3f48" stroke={GARIS} strokeWidth={G} />
          <ellipse cx={0} cy={160} rx={58} ry={52} fill="#5a6068" />
          <ellipse cx={-10} cy={150} rx={20} ry={14} fill="#f6d27a" />
          <circle cx={-10} cy={150} r={7} fill="#f0a020" />
        </g>
      );
    case 'nampan':
      return (
        <g transform="rotate(90)">
          <ellipse cx={0} cy={0} rx={110} ry={18} fill="#c0c6cc" stroke={GARIS} strokeWidth={G} />
          <path d="M -60 -10 L -50 -60 L -20 -60 L -10 -10 Z" fill="#f2f2ee" stroke={GARIS} strokeWidth={3} />
          <path d="M -54 -40 L -16 -40" stroke="#8a4a1a" strokeWidth={10} />
          <ellipse cx={40} cy={-22} rx={40} ry={12} fill="#f2f2ee" stroke={GARIS} strokeWidth={3} />
          <ellipse cx={40} cy={-30} rx={26} ry={12} fill="#e8c547" />
        </g>
      );
    case 'sapu':
      return (
        <g>
          <Batang dari={-110} ke={170} lebar={12} warna="#c9a45a" />
          <path d="M -10 160 L 10 160 L 50 300 L -50 300 Z" fill="#d9b46a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          {[-30, -15, 0, 15, 30].map((x) => <path key={x} d={`M ${x * 0.3} 170 L ${x} 296`} stroke={nada('#d9b46a', -0.3)} strokeWidth={2} />)}
          <rect x={-14} y={164} width={28} height={14} fill="#c0392b" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'ember':
      return (
        <g>
          <path d="M -50 40 Q 0 -20 50 40" fill="none" stroke={GARIS} strokeWidth={6} />
          <path d="M -60 40 L 60 40 L 48 140 L -48 140 Z" fill="#3a7ac0" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          <ellipse cx={0} cy={40} rx={60} ry={12} fill="#7ab0e0" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'gunting':
      return (
        <g>
          <circle cx={-14} cy={-14} r={14} fill="none" stroke="#c0392b" strokeWidth={8} />
          <circle cx={14} cy={-14} r={14} fill="none" stroke="#c0392b" strokeWidth={8} />
          <path d="M -6 0 L 14 120 L 2 0 Z M 6 0 L -14 120 L -2 0 Z" fill={BESI} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'suntik':
      return (
        <g>
          <rect x={-14} y={-10} width={28} height={90} rx={4} fill="#e8f6ff" stroke={GARIS} strokeWidth={G} />
          <rect x={-10} y={30} width={20} height={46} fill="#8fd0ff" />
          <rect x={-22} y={-20} width={44} height={10} fill="#9aa3ad" stroke={GARIS} strokeWidth={3} />
          <path d="M 0 80 L 0 130" stroke={BESI} strokeWidth={4} />
        </g>
      );
    case 'payung':
      return (
        <g>
          <path d="M 0 40 Q 0 60 -20 56" fill="none" stroke="#3a2416" strokeWidth={10} strokeLinecap="round" />
          <Batang dari={-500} ke={40} lebar={8} warna="#3a2416" />
          <path d="M -210 -480 Q 0 -650 210 -480 Q 158 -500 105 -480 Q 52 -500 0 -480 Q -52 -500 -105 -480 Q -158 -500 -210 -480 Z" fill="#c0392b" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          <path d="M 0 -606 L -105 -482 M 0 -606 L 105 -482" stroke={nada('#c0392b', -0.3)} strokeWidth={3} />
        </g>
      );
    case 'senter':
      return (
        <g>
          <path d="M -40 100 L -160 520 L 160 520 L 40 100 Z" fill="#fff6c0" opacity={0.25 * kelip} />
          <rect x={-14} y={-30} width={28} height={110} rx={6} fill="#2a2a2e" stroke={GARIS} strokeWidth={G} />
          <path d="M -20 80 L 20 80 L 28 104 L -28 104 Z" fill="#5a6068" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'obor':
      return (
        <g>
          <Batang dari={-70} ke={150} lebar={16} />
          <circle cx={0} cy={-110} r={80 * kelip} fill="#ffb347" opacity={0.25} />
          <path d={`M -24 -70 Q -38 ${-115 * kelip} 0 ${-170 * kelip} Q 38 ${-115 * kelip} 24 -70 Z`} fill="#ff7a2a" stroke={GARIS} strokeWidth={3} />
          <path d={`M -11 -70 Q -15 ${-100 * kelip} 0 ${-125 * kelip} Q 15 ${-100 * kelip} 11 -70 Z`} fill="#ffe08a" />
        </g>
      );
    case 'lentera':
      return (
        <g>
          <path d="M 0 0 L 0 30" stroke={GARIS} strokeWidth={5} />
          <circle cx={0} cy={80} r={70 * kelip} fill="#ffd36b" opacity={0.25} />
          <path d="M -30 30 L 30 30 L 38 120 L -38 120 Z" fill="#ffe7a0" stroke={GARIS} strokeWidth={G} />
          <rect x={-42} y={118} width={84} height={14} fill="#5a3a22" stroke={GARIS} strokeWidth={3} />
          <path d={`M 0 104 Q -8 ${84 * kelip} 0 ${70} Q 8 ${84 * kelip} 0 104 Z`} fill="#ff7a2a" />
        </g>
      );
    case 'pentungan':
      return (
        <g>
          <rect x={-11} y={-30} width={22} height={200} rx={10} fill="#1e1e22" stroke={GARIS} strokeWidth={G} />
          <rect x={-11} y={40} width={22} height={10} fill="#5a6068" />
        </g>
      );
    case 'peluit':
      return (
        <g>
          <path d="M -6 0 Q -40 40 -10 70" fill="none" stroke="#c0392b" strokeWidth={4} />
          <rect x={-24} y={60} width={44} height={22} rx={10} fill={BESI} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'selang':
      return (
        <g>
          <path d="M 0 -20 Q -80 -60 -120 40" fill="none" stroke="#c0392b" strokeWidth={18} />
          <rect x={-12} y={-20} width={24} height={110} rx={6} fill="#c0392b" stroke={GARIS} strokeWidth={G} />
          <rect x={-16} y={86} width={32} height={30} rx={4} fill="#e0b245" stroke={GARIS} strokeWidth={3} />
          {[0, 1, 2, 3, 4].map((i) => {
            const u = (t * 2.2 + i * 0.2) % 1;
            return <circle key={i} cx={Math.sin(i * 2.3) * 30 * u} cy={130 + u * 380} r={10 + u * 22} fill="#9fd8ff" opacity={0.8 - u * 0.6} />;
          })}
        </g>
      );
    case 'senapan':
      return (
        <g>
          <path d="M -18 -60 L 18 -60 L 20 30 L -16 40 Z" fill="#5a3a22" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          <rect x={-10} y={20} width={20} height={150} fill="#2a2a2e" stroke={GARIS} strokeWidth={G} />
          <rect x={-5} y={160} width={10} height={130} fill="#2a2a2e" stroke={GARIS} strokeWidth={3} />
          <rect x={10} y={40} width={26} height={44} fill="#2a2a2e" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'bendera':
      return (
        <g>
          <Batang dari={-400} ke={60} lebar={10} warna="#c9c9c9" />
          <path d={`M 4 -396 Q 80 ${-410 + Math.sin(t * 5) * 10} 170 -396 L 170 -316 Q 80 ${-330 + Math.sin(t * 5 + 1) * 10} 4 -316 Z`} fill="#f2f2ee" stroke={GARIS} strokeWidth={G} />
          <path d={`M 4 -396 Q 80 ${-410 + Math.sin(t * 5) * 10} 170 -396 L 170 -356 Q 80 ${-370 + Math.sin(t * 5 + 1) * 10} 4 -356 Z`} fill="#d6324a" />
        </g>
      );
    case 'tongkat-sihir':
      return (
        <g>
          <Batang dari={-20} ke={150} lebar={10} warna="#3a2416" />
          <circle cx={0} cy={170} r={44 * kelip} fill="#fff3a0" opacity={0.35} />
          <path d="M 0 140 L 9 162 L 32 164 L 14 178 L 20 200 L 0 188 L -20 200 L -14 178 L -32 164 L -9 162 Z" fill="#ffe066" stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
          {[0, 1, 2].map((i) => <circle key={i} cx={Math.sin(t * 4 + i * 2) * 50} cy={200 + ((t * 60 + i * 40) % 120)} r={4} fill="#fff8c0" />)}
        </g>
      );
    case 'lampu-ajaib':
      return (
        <g>
          <path d="M -60 60 Q -60 20 0 20 Q 60 20 70 50 L 120 30 Q 110 60 70 70 Q 40 96 -20 90 Q -70 86 -60 60 Z" fill="#e0b245" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
          <path d="M -10 20 Q 0 -4 10 20" fill="#e0b245" stroke={GARIS} strokeWidth={3} />
          <path d={`M 120 30 Q ${150 + Math.sin(t * 2) * 10} -20 ${130 + Math.sin(t * 3) * 20} -90`} fill="none" stroke="#b28cff" strokeWidth={14} opacity={0.5} strokeLinecap="round" />
        </g>
      );
    case 'cermin-ajaib':
      return (
        <g>
          <Batang dari={-10} ke={60} lebar={16} warna="#e0b245" />
          <ellipse cx={0} cy={120} rx={52} ry={66} fill="#e0b245" stroke={GARIS} strokeWidth={G} />
          <ellipse cx={0} cy={120} rx={40} ry={54} fill="#cfefff" opacity={kelip} />
          <path d="M -20 96 L 6 80" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
};
