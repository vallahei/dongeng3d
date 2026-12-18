// Senjata adat Nusantara yang digenggam tokoh. Sumbu lokal: genggaman di (0,0), bilah ke arah +y.
import React from 'react';
import {GARIS, nada} from '../warna';
import {Pedang} from './Pedang';
import {SENJATA_PER_ID, type Senjata as DataSenjata} from '../../shared/senjata';
import {Alat, ALAT_DIGAMBAR} from './Alat';

const BAJA = '#d8e2ea';
const KAYU = '#6a3a1a';
const EMAS = '#e0b245';

function Gagang({panjang = 56, warna = KAYU, hiasan = EMAS, g = 4}: {panjang?: number; warna?: string; hiasan?: string; g?: number}) {
  return (
    <g>
      <rect x={-9} y={-panjang * 0.6} width={18} height={panjang} rx={7} fill={warna} stroke={GARIS} strokeWidth={g} />
      <rect x={-12} y={panjang * 0.4 - 4} width={24} height={9} rx={3} fill={hiasan} stroke={GARIS} strokeWidth={3} />
    </g>
  );
}

function bentuk(s: DataSenjata, t: number): React.ReactNode {
  const bilah = s.warna?.bilah ?? BAJA;
  const gagang = s.warna?.gagang ?? KAYU;
  const hiasan = s.warna?.hiasan ?? EMAS;
  const g = 4;
  switch (s.bentuk) {
    case 'keris': {
      // bilah berlekuk (luk) + ganja melebar
      return (
        <g>
          <path d={`M -20 22 L 22 22 L 14 40 L -10 40 Z`} fill={hiasan} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d={`M -11 40 Q -22 70 -4 92 Q 12 114 -6 136 Q -22 158 -4 180 L 0 212 L 6 180 Q 24 158 8 136 Q -8 114 10 92 Q 26 70 13 40 Z`} fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 1 48 Q -8 72 4 94 Q 18 116 2 138 Q -12 160 2 190" stroke={nada(bilah, -0.25)} strokeWidth={2} fill="none" />
          <path d="M -10 -34 Q -22 -10 -6 22 L 10 22 Q 20 -14 4 -40 Q -4 -46 -10 -34 Z" fill={gagang} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <circle cx={0} cy={20} r={6} fill={hiasan} stroke={GARIS} strokeWidth={2} />
        </g>
      );
    }
    case 'kujang':
      return (
        <g>
          <Gagang warna={gagang} hiasan={hiasan} />
          <path d="M -12 28 Q -40 100 -10 170 Q 20 220 56 236 Q 30 196 34 150 L 22 140 L 34 126 L 22 112 Q 30 70 14 28 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[70, 100, 130].map((y) => (
            <circle key={y} cx={-4} cy={y} r={5} fill={nada(bilah, -0.45)} />
          ))}
        </g>
      );
    case 'golok':
      return (
        <g>
          <Gagang warna={gagang} hiasan={hiasan} />
          <path d="M -10 28 L 14 28 Q 40 120 30 190 Q 24 210 0 214 Q -8 160 -10 28 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -4 36 L -2 196" stroke={nada(bilah, -0.2)} strokeWidth={3} />
        </g>
      );
    case 'klewang':
      return (
        <g>
          <Gagang warna={gagang} hiasan={hiasan} panjang={64} />
          <path d="M -9 34 L 11 34 Q 26 180 46 250 Q 20 270 -6 258 Q -2 150 -9 34 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        </g>
      );
    case 'mandau':
      return (
        <g>
          <path d="M -12 -40 Q -30 -60 -18 -76 Q 0 -62 12 -40 Z" fill={hiasan} stroke={GARIS} strokeWidth={3} />
          <path d="M -12 -40 Q -18 0 -10 26 L 12 26 Q 18 -10 12 -40 Z" fill={gagang} stroke={GARIS} strokeWidth={g} />
          <path d="M -10 30 L 12 30 Q 36 150 24 250 Q 12 262 -2 252 Q -8 150 -10 30 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[70, 110, 150, 190].map((y) => (
            <path key={y} d={`M 2 ${y} q 8 -6 12 2`} stroke={nada(bilah, -0.35)} strokeWidth={2.5} fill="none" />
          ))}
        </g>
      );
    case 'badik':
      return (
        <g>
          <path d="M -10 -30 Q -26 -6 -10 22 L 10 22 Q 16 -12 2 -34 Z" fill={gagang} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <rect x={-12} y={20} width={24} height={10} rx={3} fill={hiasan} stroke={GARIS} strokeWidth={3} />
          <path d="M -10 30 L 10 30 Q 22 90 6 150 L 0 160 Q -14 100 -10 30 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        </g>
      );
    case 'rencong':
      return (
        <g>
          {/* hulu berbentuk siku (huruf L) */}
          <path d="M -10 22 L -10 -26 Q -10 -40 -26 -42 L -40 -42 L -40 -28 L -22 -26 L -22 22 Z" fill={gagang} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" transform="translate(16 0)" />
          <rect x={-12} y={20} width={24} height={12} rx={3} fill={hiasan} stroke={GARIS} strokeWidth={3} />
          <path d="M -9 32 L 10 32 Q 12 110 2 180 L -2 180 Q -12 110 -9 32 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        </g>
      );
    case 'celurit':
      return (
        <g>
          <Gagang warna={gagang} hiasan={hiasan} />
          <path d="M -8 26 L 10 26 Q 20 130 90 170 Q 120 160 120 120 Q 110 150 80 146 Q 20 120 -8 26 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        </g>
      );
    case 'kerambit':
      return (
        <g>
          <circle cx={0} cy={-30} r={14} fill="none" stroke={gagang} strokeWidth={8} />
          <Gagang warna={gagang} hiasan={hiasan} panjang={44} />
          <path d="M -8 22 L 10 22 Q 30 70 70 84 Q 40 96 14 80 Q -6 60 -8 22 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        </g>
      );
    case 'piso':
      return (
        <g>
          <path d="M -12 -44 Q -30 -30 -16 -10 L -10 22 L 12 22 L 16 -10 Q 30 -34 10 -48 Z" fill={gagang} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <circle cx={0} cy={-30} r={6} fill={hiasan} stroke={GARIS} strokeWidth={2} />
          <rect x={-12} y={20} width={24} height={10} rx={3} fill={hiasan} stroke={GARIS} strokeWidth={3} />
          <path d="M -9 30 L 11 30 L 9 200 L 0 222 L -8 200 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        </g>
      );
    case 'tombak':
    case 'trisula': {
      const mata =
        s.bentuk === 'trisula' ? (
          <g transform="translate(0 300)">
            <path d="M -40 0 L 40 0 L 34 14 L -34 14 Z" fill={EMAS} stroke={GARIS} strokeWidth={3} />
            <path d="M -8 14 L 8 14 L 0 90 Z M -36 14 L -22 14 L -40 70 Z M 22 14 L 36 14 L 40 70 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          </g>
        ) : (
          <g transform="translate(0 300)">
            <rect x={-10} y={-6} width={20} height={14} fill={hiasan} stroke={GARIS} strokeWidth={3} />
            <path d="M -14 8 Q -22 40 0 96 Q 22 40 14 8 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          </g>
        );
      return (
        <g>
          <rect x={-7} y={-170} width={14} height={472} rx={6} fill={gagang} stroke={GARIS} strokeWidth={g} />
          {mata}
        </g>
      );
    }
    case 'busur': {
      const tarik = 6 + Math.sin(t * 2) * 4;
      return (
        <g transform="rotate(90)">
          <path d="M -10 -150 Q 70 0 -10 150" fill="none" stroke={gagang} strokeWidth={12} strokeLinecap="round" />
          <path d="M -10 -150 Q 70 0 -10 150" fill="none" stroke={GARIS} strokeWidth={3} />
          <path d={`M -10 -150 L ${-tarik - 14} 0 L -10 150`} fill="none" stroke="#f3efe4" strokeWidth={3} />
          <path d={`M ${-tarik - 14} 0 L 150 0`} stroke="#8a5a2a" strokeWidth={6} />
          <path d="M 150 -10 L 176 0 L 150 10 Z" fill={BAJA} stroke={GARIS} strokeWidth={3} />
          <path d={`M ${-tarik - 14} 0 l -16 -10 M ${-tarik - 14} 0 l -16 10`} stroke="#c0392b" strokeWidth={5} />
        </g>
      );
    }
    case 'sumpit':
      return (
        <g>
          <rect x={-8} y={-160} width={16} height={420} rx={7} fill={gagang} stroke={GARIS} strokeWidth={g} />
          <path d="M -12 200 L 12 200 L 0 236 Z" fill={BAJA} stroke={GARIS} strokeWidth={3} />
          {[-120, -40, 40, 120].map((y) => (
            <rect key={y} x={-10} y={y} width={20} height={8} fill={hiasan} stroke={GARIS} strokeWidth={2} />
          ))}
        </g>
      );
    case 'kapak':
      return (
        <g>
          <rect x={-8} y={-40} width={16} height={240} rx={6} fill={gagang} stroke={GARIS} strokeWidth={g} />
          <path d="M 0 150 Q 70 140 80 190 Q 70 236 0 226 Z" fill="#6f6a64" stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -4 160 l 10 8 M -4 196 l 10 8" stroke="#c9b07a" strokeWidth={5} />
        </g>
      );
    case 'saif':
      // pedang Arab melengkung (saif/scimitar): pelindung tangan lurus, bilah melebar ke ujung
      return (
        <g>
          <Gagang warna={gagang} hiasan={hiasan} panjang={62} />
          <path d="M -40 24 L 40 24 L 36 38 L -36 38 Z" fill={hiasan} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <circle cx={-40} cy={31} r={7} fill={hiasan} stroke={GARIS} strokeWidth={3} />
          <circle cx={40} cy={31} r={7} fill={hiasan} stroke={GARIS} strokeWidth={3} />
          <path d="M -10 40 L 10 40 Q 22 150 56 236 Q 72 270 66 290 Q 34 274 18 240 Q -6 160 -10 40 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -2 50 Q 8 150 40 236" stroke={nada(bilah, -0.22)} strokeWidth={3} fill="none" />
        </g>
      );
    case 'dzulfiqar':
      // pedang lurus lebar dengan ujung bercabang dua
      return (
        <g>
          <Gagang warna={gagang} hiasan={hiasan} panjang={62} />
          <path d="M -44 24 Q 0 14 44 24 L 40 40 Q 0 32 -40 40 Z" fill={hiasan} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -18 40 L 18 40 L 20 220 L 30 292 L 8 250 L 0 232 L -8 250 L -30 292 L -20 220 Z" fill={bilah} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 0 50 L 0 222" stroke={nada(bilah, -0.22)} strokeWidth={4} />
        </g>
      );
    case 'perisai':
      return (
        <g transform="rotate(-90) translate(-40 -40)">
          <path d="M -46 -150 Q 0 -170 46 -150 L 40 150 Q 0 170 -40 150 Z" fill={bilah} stroke={GARIS} strokeWidth={g + 1} strokeLinejoin="round" />
          <path d="M 0 -130 Q 34 -60 0 0 Q -34 60 0 130 M -26 -40 Q 0 -10 26 -40 M -26 40 Q 0 70 26 40" fill="none" stroke={hiasan} strokeWidth={7} />
          <circle cx={0} cy={0} r={12} fill={hiasan} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    default:
      return null;
  }
}

/** Gambar senjata menurut id (lihat shared/senjata.ts). 'pedang' memakai pedang pusaka bercahaya. */
export const Senjata: React.FC<{id: string; t: number}> = ({id, t}) => {
  const s = SENJATA_PER_ID[id];
  if (!s && ALAT_DIGAMBAR.has(id)) return <Alat id={id} t={t} />;
  if (!s || id === 'pedang') return <Pedang panjang={250} t={t} dipegang />;
  if (s.bentuk === 'pedang')
    return (
      <g>
        <Gagang warna={s.warna?.gagang ?? KAYU} panjang={60} />
        <path d="M -38 22 Q 0 34 38 22 L 30 36 Q 0 46 -30 36 Z" fill={EMAS} stroke={GARIS} strokeWidth={4} />
        <path d="M -11 40 L 11 40 L 9 260 L 0 290 L -9 260 Z" fill={s.warna?.bilah ?? BAJA} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      </g>
    );
  return <g>{bentuk(s, t)}</g>;
};
