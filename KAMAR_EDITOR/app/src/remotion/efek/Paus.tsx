// Ikan paus raksasa (kisah Nabi Yunus) yang muncul dari laut. Titik (0,0) = permukaan air; moncong menghadap kiri.
// Bagian di bawah air tidak digambar. menelan = muncul → mulut terbuka lebar → menyambar & menutup.
import React from 'react';
import {GARIS, nada} from '../warna';

/** Waktu (detik) adegan menelan. */
export const PAUS = {muncul: 0.8, buka: 1.6, telan: 3.0, tutup: 3.35};

const mudah = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Riak & cipratan air di permukaan (y = 0). */
export function Cipratan({lebar = 160, t = 0, kuat = 0, warna = '#e8f6ff'}: {lebar?: number; t?: number; kuat?: number; warna?: string}) {
  return (
    <g>
      <ellipse cx={0} cy={0} rx={lebar} ry={lebar * 0.16} fill="none" stroke={warna} strokeWidth={6} opacity={0.75} />
      <ellipse cx={0} cy={4} rx={lebar * 1.35 + Math.sin(t * 3) * 10} ry={lebar * 0.22} fill="none" stroke={warna} strokeWidth={4} opacity={0.4} />
      {Array.from({length: 7}).map((_, i) => {
        const x = -lebar + (i * 2 * lebar) / 6;
        const y = Math.sin(t * 4 + i) * 5;
        return <path key={i} d={`M ${x - 24} ${y} q 12 -16 24 0 q 12 16 24 0`} fill="none" stroke={warna} strokeWidth={5} strokeLinecap="round" opacity={0.85} />;
      })}
      {kuat > 0
        ? Array.from({length: 12}).map((_, i) => {
            const a = (-160 + i * 12) * (Math.PI / 180);
            const r = (60 + (i % 3) * 40) * kuat + 20;
            return <circle key={i} cx={Math.cos(a) * r * 1.6} cy={Math.sin(a) * r * 1.4} r={7 + (i % 3) * 4} fill={warna} stroke={GARIS} strokeWidth={2} opacity={0.9 * Math.min(1, kuat * 1.5)} />;
          })
        : null}
    </g>
  );
}

export function Paus({t = 0, menelan = false, id = 'paus'}: {t?: number; menelan?: boolean; id?: string}) {
  const kulit = '#3e5d7e';
  const kulitGelap = nada(kulit, -0.2);
  const perut = '#dfe8ef';
  // h = seberapa jauh kepala keluar dari air, buka = sudut rahang bawah, maju = sambaran ke kiri
  let h: number;
  let buka: number;
  let maju = 0;
  let cipr = 0;
  if (menelan) {
    h = mudah((t - PAUS.muncul) / 1.0) * 1 - mudah((t - PAUS.tutup - 0.6) / 1.4) * 0.35;
    buka = mudah((t - PAUS.buka) / 0.8) * 42 * (1 - mudah((t - PAUS.telan) / (PAUS.tutup - PAUS.telan)));
    maju = mudah((t - PAUS.telan + 0.25) / 0.45) * 150;
    cipr = Math.max(0, 1 - Math.abs(t - PAUS.muncul - 0.3) / 0.6) + Math.max(0, 1 - Math.abs(t - PAUS.tutup) / 0.5);
  } else {
    h = 0.62 + Math.sin(t * 1.2) * 0.04;
    buka = 6 + Math.max(0, Math.sin(t * 0.9)) * 10;
  }
  const naik = (1 - h) * 420 - (menelan ? 140 : 30) * h;
  const engsel: [number, number] = [90, -40];
  const rad = (buka * Math.PI) / 180;
  const ujungBawah: [number, number] = [engsel[0] + (-470) * Math.cos(rad), engsel[1] + 470 * Math.sin(rad)];
  const semprot = (t * 1.4) % 3 < 1.2;
  return (
    <g>
      <defs>
        <clipPath id={`${id}-atas-air`} clipPathUnits="userSpaceOnUse">
          <rect x={-1400} y={-2000} width={3200} height={2000} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-atas-air)`}>
        {/* ekor di kejauhan */}
        <g transform={`translate(${880 - maju * 0.3} ${20 + naik * 0.6 + Math.sin(t * 1.8) * 14}) rotate(${Math.sin(t * 1.8) * 8})`}>
          <path d="M 0 0 L -10 -90 Q -90 -150 -170 -130 Q -90 -110 0 -70 Q 90 -110 170 -130 Q 90 -150 10 -90 Z" fill={kulit} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
        </g>
        <g transform={`translate(${-maju} ${naik}) rotate(${(menelan ? 14 : 5) * h} 300 0)`}>
          {/* rongga mulut */}
          <path d={`M ${engsel[0]} ${engsel[1]} L -390 -40 L ${ujungBawah[0]} ${ujungBawah[1]} Z`} fill="#8a1f3a" stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M ${engsel[0] - 20} ${engsel[1] + 10} Q ${(-240 + ujungBawah[0]) / 2} ${(ujungBawah[1] - 40) / 2 + 20} ${ujungBawah[0] + 60} ${ujungBawah[1] - 10} L ${engsel[0] - 40} ${engsel[1] + 30} Z`} fill="#d65a7a" opacity={buka > 4 ? 1 : 0} />
          {/* rahang bawah (perut bergaris) */}
          <g transform={`rotate(${-buka} ${engsel[0]} ${engsel[1]})`}>
            <path d={`M ${engsel[0]} -40 L -380 -40 Q -400 20 -300 50 L 200 80 L 260 -10 Z`} fill={perut} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
            {[-6, 12, 30, 48].map((y, i) => (
              <path key={i} d={`M ${-330 + i * 10} ${y} L 210 ${y + 18}`} stroke={nada(perut, -0.18)} strokeWidth={4} />
            ))}
            {Array.from({length: 9}).map((_, i) => (
              <path key={i} d={`M ${-360 + i * 46} -40 l 12 -18 l 12 18`} fill="#fff" stroke={GARIS} strokeWidth={2.5} />
            ))}
          </g>
          {/* kepala & punggung */}
          <path d="M -390 -40 Q -405 -220 -210 -300 Q 60 -390 380 -280 Q 580 -200 700 -20 L 700 160 L 160 160 L 160 -40 Z" fill={kulit} stroke={GARIS} strokeWidth={7} strokeLinejoin="round" />
          <path d="M -360 -60 Q -360 -200 -200 -268 Q 40 -350 330 -262" fill="none" stroke={nada(kulit, 0.25)} strokeWidth={10} strokeLinecap="round" opacity={0.6} />
          {Array.from({length: 9}).map((_, i) => (
            <path key={i} d={`M ${-372 + i * 46} -40 l 12 20 l 12 -20`} fill="#fff" stroke={GARIS} strokeWidth={2.5} />
          ))}
          {/* bintik teritip */}
          {[[-60, -280], [-20, -300], [30, -310], [-260, -230]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={7 + (i % 2) * 3} fill={nada(kulit, 0.3)} stroke={kulitGelap} strokeWidth={2} />
          ))}
          {/* mata */}
          <ellipse cx={-150} cy={-150} rx={24} ry={20} fill="#fff" stroke={GARIS} strokeWidth={4} />
          <circle cx={-158} cy={-150} r={11} fill={GARIS} />
          <circle cx={-162} cy={-155} r={4} fill="#fff" />
          <path d="M -185 -178 Q -150 -192 -118 -176" fill="none" stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
          {/* sirip dada */}
          <path d="M 170 -10 Q 260 40 330 20 Q 280 -10 230 -50 Z" fill={kulitGelap} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
          {/* semburan air dari lubang napas */}
          {semprot && h > 0.4 ? (
            <g transform="translate(40 -350)" opacity={0.85}>
              {[-1, 0, 1].map((s) => (
                <path key={s} d={`M 0 0 Q ${s * 30} -90 ${s * 80} -${150 + Math.sin(t * 6) * 10}`} fill="none" stroke="#e8f6ff" strokeWidth={16 - Math.abs(s) * 4} strokeLinecap="round" />
              ))}
              {[-1, 1].map((s) => <circle key={s} cx={s * 90} cy={-160} r={14} fill="#e8f6ff" />)}
            </g>
          ) : null}
        </g>
      </g>
      {/* permukaan air di depan tubuh paus */}
      <g transform={`translate(${-maju + 120} 0)`}>
        <Cipratan lebar={520} t={t} kuat={cipr} />
      </g>
    </g>
  );
}
