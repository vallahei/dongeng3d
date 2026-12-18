// Properti kisah Nabi Ibrahim: kobaran api raksasa berasap tebal, berhala berkalung kapak,
// berhala yang dihancurkan, puing berhala, dan pelontar (manjaniq).
// Sumbu lokal: alas di (0,0), benda tumbuh ke atas (-y).
import React from 'react';
import {GARIS, nada} from '../warna';
import {Api} from './Api';
import {Pendar} from './Pendar';
import {Berhala} from './Berhala';

const mudah = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const acak = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Tumpukan kayu bakar di dasar api. */
function TumpukanKayu({lebar = 620}: {lebar?: number}) {
  return (
    <g>
      {Array.from({length: 11}).map((_, i) => {
        const x = -lebar / 2 + (i / 10) * lebar;
        const a = -32 + acak(i) * 64;
        return <rect key={i} x={-130} y={-15} width={260} height={30} rx={14} fill={i % 2 ? '#5a3a24' : '#6e4a2e'} stroke={GARIS} strokeWidth={4} transform={`translate(${x} ${-18 - (i % 3) * 22}) rotate(${a})`} />;
      })}
      <ellipse cx={0} cy={-6} rx={lebar / 2 + 40} ry={26} fill="#2a1a10" opacity={0.55} />
    </g>
  );
}

/** Asap tebal membubung di atas api besar. */
function AsapTebal({t, tinggi = 900, lebar = 1}: {t: number; tinggi?: number; lebar?: number}) {
  return (
    <g>
      {Array.from({length: 20}).map((_, i) => {
        const u = ((t * 0.16 + i / 20) % 1 + 1) % 1;
        const y = -tinggi * 0.75 - u * 1500;
        const x = Math.sin(i * 1.7 + t * 0.5) * 120 * lebar + u * 220 * lebar;
        const r = (150 + u * 300) * lebar;
        const op = 0.85 * (1 - u * 0.8) * mudah(u / 0.1 + 0.3);
        return <circle key={i} cx={x} cy={y} r={r} fill={i % 3 ? '#26211e' : '#3a332f'} opacity={op} />;
      })}
    </g>
  );
}

/** Kobaran api raksasa (api untuk membakar Nabi Ibrahim) + asap tebal + bara beterbangan. Membesar perlahan. */
export function KobaranApi({t, depan = false}: {t: number; depan?: boolean}) {
  const besar = 1.05 + 0.25 * mudah(t / 5);
  if (depan) {
    // lapisan lidah api di depan tokoh: tokoh tampak berada di tengah kobaran
    return (
      <g transform={`scale(${besar})`}>
        {[-210, -110, 0, 110, 210].map((x, i) => (
          <g key={x} transform={`translate(${x} 6)`}>
            <Api t={t} s={1.5 + (i % 2) * 0.5} seed={i * 3 + 1} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      <AsapTebal t={t} tinggi={900 * besar} />
      <g transform={`scale(${besar})`}>
        <Pendar cx={0} cy={-420} rx={900} ry={900} warna="#ff7a1a" op={0.42 + 0.1 * Math.sin(t * 6)} />
        <TumpukanKayu />
        {[-260, -150, -40, 70, 180, 270].map((x, i) => (
          <g key={x} transform={`translate(${x} -30)`}>
            <Api t={t} s={2.4 + acak(i) * 1.4} seed={i * 5 + 2} />
          </g>
        ))}
        <g transform="translate(0 -40)">
          <Api t={t} s={4.2} seed={9} />
        </g>
        {Array.from({length: 26}).map((_, i) => {
          const u = ((t * 0.5 + acak(i)) % 1 + 1) % 1;
          return <circle key={i} cx={-280 + acak(i + 40) * 560 + Math.sin(t * 3 + i) * 40} cy={-200 - u * 1100} r={4 + (i % 3) * 3} fill={i % 2 ? '#ffd166' : '#ff8c2a'} opacity={1 - u} />;
        })}
      </g>
    </g>
  );
}

/** Kapak yang tergantung (dikalungkan) di leher berhala terbesar. */
function KapakGantung({t}: {t: number}) {
  const ayun = Math.sin(t * 1.6) * 3;
  return (
    <g transform={`translate(0 -292) rotate(${ayun})`}>
      {/* tali melingkar di leher, menjuntai ke dada */}
      <path d="M -46 -6 Q 0 14 46 -6 M -30 2 L -6 74 M 30 2 L 6 74" fill="none" stroke="#c8a060" strokeWidth={6} strokeLinecap="round" />
      <path d="M -46 -6 Q 0 14 46 -6" fill="none" stroke={GARIS} strokeWidth={2} />
      {/* gagang kapak */}
      <rect x={-8} y={64} width={16} height={150} rx={7} fill="#7a5230" stroke={GARIS} strokeWidth={4} transform="rotate(-14 0 70)" />
      {/* mata kapak */}
      <path d="M 18 70 L 74 46 Q 92 84 74 122 L 18 98 Z" fill="#b9c0c8" stroke={GARIS} strokeWidth={5} strokeLinejoin="round" transform="rotate(-14 0 70)" />
      <path d="M 70 52 Q 86 84 70 116" fill="none" stroke="#eef3f7" strokeWidth={4} transform="rotate(-14 0 70)" />
    </g>
  );
}

/** Berhala terbesar dengan kapak tergantung di lehernya (setelah berhala lain dihancurkan). */
export function BerhalaKapak({t}: {t: number}) {
  return (
    <g transform="scale(1.2)">
      <Berhala jenis="batu" t={t} />
      <KapakGantung t={t} />
    </g>
  );
}

/** Puing berhala: kepala patung tergeletak, bongkahan batu, debu. */
export function PuingBerhala({t, debu = 0.25}: {t: number; debu?: number}) {
  const c = '#8d8a86';
  return (
    <g>
      <rect x={-90} y={-60} width={180} height={60} fill="#7a6a58" stroke={GARIS} strokeWidth={5} />
      <path d="M -90 -60 L -60 -84 L -20 -66 L 20 -92 L 60 -70 L 90 -60 Z" fill={nada(c, -0.1)} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      {[
        [-170, -24, 46, 20],
        [150, -20, 40, -30],
        [-110, -10, 30, 50],
        [190, -8, 26, 10],
        [-220, -6, 22, -40],
        [80, -12, 34, 70],
        [-40, -8, 28, 15],
      ].map(([x, y, r, a], i) => (
        <path
          key={i}
          d={`M ${-r} ${r * 0.4} L ${-r * 0.6} ${-r * 0.7} L ${r * 0.4} ${-r} L ${r} ${-r * 0.1} L ${r * 0.6} ${r * 0.5} Z`}
          transform={`translate(${x} ${y}) rotate(${a})`}
          fill={i % 2 ? c : nada(c, -0.12)}
          stroke={GARIS}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ))}
      {/* kepala patung terguling */}
      <g transform="translate(250 -48) rotate(-100)">
        <ellipse cx={0} cy={0} rx={50} ry={56} fill={c} stroke={GARIS} strokeWidth={5} />
        <path d="M -20 -6 L -6 -6 M 6 -6 L 20 -6 M -10 26 L 10 26" stroke={nada(c, -0.45)} strokeWidth={5} strokeLinecap="round" />
        <path d="M -30 -40 L -6 -10 L -20 20" fill="none" stroke={nada(c, -0.4)} strokeWidth={3} />
      </g>
      {/* lengan patung patah */}
      <rect x={-40} y={-12} width={110} height={30} rx={12} fill={nada(c, 0.05)} stroke={GARIS} strokeWidth={4} transform="translate(-300 -10) rotate(12)" />
      {Array.from({length: 8}).map((_, i) => {
        const u = ((t * 0.2 + i / 8) % 1 + 1) % 1;
        return <circle key={i} cx={-200 + i * 55 + Math.sin(t + i) * 20} cy={-30 - u * 220} r={40 + u * 50} fill="#cbbfa8" opacity={debu * (1 - u)} />;
      })}
    </g>
  );
}

/** Berhala dihancurkan: retak (0–0,9 dtk) → kepala & badan runtuh (0,9–1,6) → menjadi puing + debu. */
export function BerhalaHancur({t, mulai = 0.9}: {t: number; mulai?: number}) {
  const c = '#8d8a86';
  if (t >= mulai + 0.8) return <PuingBerhala t={t} debu={0.25 + 0.4 * Math.max(0, 1 - (t - mulai - 0.8) / 1.5)} />;
  const k = mudah((t - mulai) / 0.7); // 0 utuh … 1 roboh
  const getar = t < mulai ? Math.sin(t * 60) * Math.min(1, t / mulai) * 4 : 0;
  const retak = Math.min(1, t / mulai);
  return (
    <g transform={`translate(${getar} 0)`}>
      {/* alas */}
      <rect x={-75} y={-70} width={150} height={70} fill="#7a6a58" stroke={GARIS} strokeWidth={5} />
      <rect x={-89} y={-86} width={178} height={18} fill={nada('#7a6a58', 0.12)} stroke={GARIS} strokeWidth={4} />
      {/* badan kiri & kanan terbelah, miring & jatuh */}
      <g transform={`translate(${-40 * k} ${60 * k * k}) rotate(${-38 * k} -70 -86)`} opacity={1 - k * 0.3}>
        <path d="M -70 -86 L -64 -256 Q -60 -286 -40 -292 L 4 -292 L -6 -200 L 8 -140 L -4 -86 Z" fill={c} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
      </g>
      <g transform={`translate(${46 * k} ${70 * k * k}) rotate(${34 * k} 70 -86)`} opacity={1 - k * 0.3}>
        <path d="M 70 -86 L 64 -256 Q 60 -286 40 -292 L 4 -292 L -6 -200 L 8 -140 L -4 -86 Z" fill={nada(c, -0.08)} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
      </g>
      {/* kepala terlepas & jatuh berguling */}
      <g transform={`translate(${160 * k} ${300 * k * k}) rotate(${-120 * k} 0 -346)`}>
        <ellipse cx={0} cy={-346} rx={56} ry={62} fill={c} stroke={GARIS} strokeWidth={6} />
        <path d="M -24 -352 L -8 -352 M 8 -352 L 24 -352 M -12 -316 L 12 -316" stroke={nada(c, -0.45)} strokeWidth={6} strokeLinecap="round" />
      </g>
      {/* retakan */}
      <path d="M 4 -292 L -6 -200 L 8 -140 L -4 -86 M -30 -250 L -8 -230 M 30 -180 L 10 -170" fill="none" stroke="#2a2420" strokeWidth={5} strokeDasharray={`${400 * retak} 400`} />
      {/* serpihan & debu saat runtuh */}
      {t >= mulai
        ? Array.from({length: 14}).map((_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const r = 40 + 260 * k;
            return <rect key={i} x={Math.cos(a) * r} y={-230 + Math.sin(a) * r * 0.7 + 200 * k * k} width={18} height={14} fill={nada(c, (i % 3) * -0.1)} stroke={GARIS} strokeWidth={2} transform={`rotate(${i * 40 + k * 200} ${Math.cos(a) * r} ${-230 + Math.sin(a) * r * 0.7})`} />;
          })
        : null}
      {t >= mulai ? <ellipse cx={0} cy={-120} rx={150 + 250 * k} ry={110 + 150 * k} fill="#d8ccb4" opacity={0.55 * k} /> : null}
    </g>
  );
}

// ───────── Pelontar (manjaniq) ─────────
export const PELONTAR = {poros: [0, -330] as const, panjang: 340, lepas: 0.95, mulai: 0.55};

/** Sudut lengan pelontar (derajat, 0 = ke kanan, searah jarum jam): diam ke kiri-bawah, lalu mengayun ke atas-kanan. */
export function sudutPelontar(t: number): number {
  const k = mudah((t - PELONTAR.mulai) / (PELONTAR.lepas + 0.15 - PELONTAR.mulai));
  return 150 - 213 * k;
}

/** Posisi mangkuk pelontar (koordinat lokal properti, sebelum skala). */
export function mangkukPelontar(t: number): [number, number] {
  const a = (sudutPelontar(t) * Math.PI) / 180;
  return [PELONTAR.poros[0] + Math.cos(a) * PELONTAR.panjang, PELONTAR.poros[1] + Math.sin(a) * PELONTAR.panjang];
}

export function Pelontar({t}: {t: number}) {
  const [px, py] = PELONTAR.poros;
  const a = sudutPelontar(t);
  const kayu = '#7a5230';
  return (
    <g>
      {/* rangka dasar */}
      <rect x={-300} y={-46} width={600} height={46} rx={8} fill={nada(kayu, -0.1)} stroke={GARIS} strokeWidth={6} />
      {[-280, 280].map((x) => (
        <circle key={x} cx={x} cy={-8} r={34} fill="#5a3a22" stroke={GARIS} strokeWidth={5} />
      ))}
      <path d={`M -170 -46 L ${px - 16} ${py} L ${px + 16} ${py} L 170 -46`} fill="none" stroke={kayu} strokeWidth={34} strokeLinejoin="round" />
      <path d={`M -170 -46 L ${px - 16} ${py} L ${px + 16} ${py} L 170 -46`} fill="none" stroke={GARIS} strokeWidth={4} />
      <path d="M -120 -150 L 120 -150" stroke={kayu} strokeWidth={22} />
      {/* lengan pelontar */}
      <g transform={`translate(${px} ${py}) rotate(${a})`}>
        <rect x={-120} y={-14} width={120 + PELONTAR.panjang} height={28} rx={12} fill={nada(kayu, 0.08)} stroke={GARIS} strokeWidth={5} />
        {/* pemberat */}
        <rect x={-200} y={-60} width={100} height={120} rx={10} fill="#6b6760" stroke={GARIS} strokeWidth={5} />
        <path d="M -190 -30 L -110 -30 M -190 0 L -110 0 M -190 30 L -110 30" stroke="#4a4642" strokeWidth={4} />
        {/* mangkuk */}
        <g transform={`translate(${PELONTAR.panjang} 0) rotate(${-a})`}>
          <path d="M -70 -10 Q 0 60 70 -10 Z" fill="#5a3a22" stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
        </g>
      </g>
      <circle cx={px} cy={py} r={20} fill="#3a2a1a" stroke={GARIS} strokeWidth={5} />
      {/* tali penarik */}
      <path d={`M -260 -46 Q -200 ${-120 + Math.sin(t * 2) * 6} ${px - 60} ${py + 60}`} fill="none" stroke="#c8a060" strokeWidth={5} />
    </g>
  );
}
