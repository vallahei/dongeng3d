// Pedang pusaka tua. Sumbu lokal: bilah mengarah ke +y (keluar dari genggaman).
import React from 'react';
import {GARIS} from '../warna';
import {Pendar} from './Pendar';

export const Pedang: React.FC<{panjang?: number; t: number; dipegang?: boolean; cahaya?: number}> = ({panjang = 260, t, dipegang, cahaya = 1}) => {
  const kilau = 0.55 + Math.sin(t * 4) * 0.25;
  const b0 = 30;
  return (
    <g>
      <defs>
        <linearGradient id="bilah" x1="0" x2="1">
          <stop offset="0" stopColor="#cfe9ff" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="1" stopColor="#8fb3cf" />
        </linearGradient>
      </defs>
      {/* cahaya pusaka */}
      <Pendar cx={0} cy={b0 + panjang * 0.5} rx={60} ry={panjang * 0.75} warna="#7fe8ff" op={0.7 * kilau * cahaya} />
      {/* gagang */}
      <rect x={-8} y={dipegang ? -34 : -50} width={16} height={dipegang ? 56 : 70} rx={6} fill="#5a2e1a" stroke={GARIS} strokeWidth={4} />
      <path d={`M -8 ${dipegang ? -20 : -36} l 16 6 M -8 ${dipegang ? -6 : -22} l 16 6`} stroke="#c9963d" strokeWidth={3} />
      <circle cx={0} cy={dipegang ? -40 : -56} r={10} fill="#e0b245" stroke={GARIS} strokeWidth={4} />
      {/* pelindung */}
      <path d={`M -38 ${b0 - 10} Q 0 ${b0 + 6} 38 ${b0 - 10} L 30 ${b0 + 4} Q 0 ${b0 + 16} -30 ${b0 + 4} Z`} fill="#e0b245" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      {/* bilah */}
      <path d={`M -11 ${b0 + 8} L 11 ${b0 + 8} L 9 ${b0 + panjang - 26} L 0 ${b0 + panjang} L -9 ${b0 + panjang - 26} Z`} fill="url(#bilah)" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M 0 ${b0 + 14} L 0 ${b0 + panjang - 30}`} stroke="#7aa6c4" strokeWidth={2.5} />
      {/* rune bercahaya */}
      {[0.25, 0.42, 0.6].map((k, i) => (
        <circle key={i} cx={0} cy={b0 + panjang * k} r={3.5} fill="#7fe8ff" opacity={kilau * cahaya} />
      ))}
    </g>
  );
};
