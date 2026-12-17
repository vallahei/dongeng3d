// Properti adegan: pedang tertancap di batu, pedang tergeletak, api unggun, gubuk terbakar, pilar cahaya,
// singgasana, payung kebesaran, lapak pedagang.
import React from 'react';
import type {JenisProperti} from '../../shared/tipe';
import {GARIS} from '../warna';
import {Pedang} from './Pedang';
import {Pendar} from './Pendar';
import {Singgasana, PayungKebesaran, LapakDagang} from './Singgasana';
import {Kendaraan} from './Kendaraan';
import {KENDARAAN_PER_ID} from '../../shared/kendaraan';
import {Berhala, DeretanBerhala} from './Berhala';
import {Kurma, PALET} from '../latar/Latar';

function Api({t, s = 1, seed = 0}: {t: number; s?: number; seed?: number}) {
  const f = (k: number) => Math.sin(t * (9 + k) + seed + k) * 0.12 + 1;
  return (
    <g transform={`scale(${s})`}>
      <Pendar cx={0} cy={-70} rx={230} ry={240} warna="#ff9d3b" op={0.55 + 0.12 * Math.sin(t * 7)} />
      <path d={`M -60 0 Q -80 ${-90 * f(1)} -20 ${-180 * f(2)} Q -10 ${-110 * f(3)} 10 ${-120 * f(1)} Q 30 ${-200 * f(4)} 60 ${-100 * f(2)} Q 80 ${-40 * f(3)} 60 0 Z`} fill="#ff6a2a" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M -34 0 Q -44 ${-60 * f(2)} -6 ${-120 * f(3)} Q 4 ${-70 * f(1)} 20 ${-80 * f(4)} Q 40 ${-40 * f(2)} 34 0 Z`} fill="#ffc63d" />
      <path d={`M -14 0 Q -18 ${-30 * f(3)} 0 ${-60 * f(1)} Q 14 ${-30 * f(2)} 14 0 Z`} fill="#fff3b0" />
    </g>
  );
}

export const Properti: React.FC<{jenis: JenisProperti; t: number}> = ({jenis, t}) => {
  switch (jenis) {
    case 'pedang-batu':
      return (
        <g>
          <Pendar cx={0} cy={-200} rx={300} ry={380} warna="#7fe8ff" op={0.6 + 0.15 * Math.sin(t * 2)} />
          {Array.from({length: 8}).map((_, i) => {
            const a = (i / 8) * Math.PI * 2 + t * 0.3;
            return <line key={i} x1={0} y1={-260} x2={Math.cos(a) * 320} y2={-260 + Math.sin(a) * 320} stroke="#bff6ff" strokeWidth={6} opacity={0.18 + 0.12 * Math.sin(t * 3 + i)} strokeLinecap="round" />;
          })}
          <g transform="translate(0 -150) rotate(180)">
            <Pedang panjang={300} t={t} />
          </g>
          <path d="M -170 0 Q -180 -110 -90 -150 Q 0 -190 90 -150 Q 190 -110 170 0 Z" fill="#6c6676" stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -120 -60 Q -60 -100 0 -90 M 40 -120 Q 90 -100 120 -60" stroke="#4a4552" strokeWidth={5} fill="none" />
          <path d="M -150 -20 Q -120 -60 -80 -40" stroke="#5e8c4a" strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'pedang-tergeletak':
      return (
        <g transform="rotate(-80)">
          <Pedang panjang={260} t={t} />
        </g>
      );
    case 'api-unggun':
      return (
        <g>
          <Api t={t} s={0.9} />
          <path d="M -90 10 L 90 -20 M -90 -20 L 90 10" stroke="#5a3a24" strokeWidth={22} strokeLinecap="round" />
        </g>
      );
    case 'gubuk-terbakar':
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={-40 + i * 30 + Math.sin(t + i) * 30} cy={-360 - ((t * 60 + i * 80) % 400)} r={60 + i * 10} fill="#3b3440" opacity={0.35} />
          ))}
          <rect x={-130} y={-200} width={260} height={200} fill="#4a3226" stroke={GARIS} strokeWidth={6} />
          <rect x={-40} y={-150} width={70} height={150} fill="#1d1414" stroke={GARIS} strokeWidth={5} />
          <path d="M -190 -190 L -10 -330 L 60 -300 L 120 -250 L 190 -190 Z" fill="#2e211b" stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
          <g transform="translate(-80 0)">
            <Api t={t} s={1.3} seed={1} />
          </g>
          <g transform="translate(90 -40)">
            <Api t={t} s={1.6} seed={2} />
          </g>
        </g>
      );
    case 'cahaya-ilahi':
      return (
        <g>
          <path d="M -120 -2200 L 120 -2200 L 260 0 L -260 0 Z" fill="#fff6c8" opacity={0.25 + 0.1 * Math.sin(t * 2)} />
          <path d="M -50 -2200 L 50 -2200 L 120 0 L -120 0 Z" fill="#fffbe8" opacity={0.35} />
        </g>
      );
    case 'singgasana':
      return (
        <g transform="scale(1.55)">
          <Singgasana t={t} />
        </g>
      );
    case 'payung-kebesaran':
      return (
        <g transform="scale(1.55)">
          <PayungKebesaran t={t} />
        </g>
      );
    case 'berhala-batu':
      return <Berhala jenis="batu" t={t} />;
    case 'berhala-emas':
      return <Berhala jenis="emas" t={t} />;
    case 'berhala-kayu':
      return <Berhala jenis="kayu" t={t} />;
    case 'deretan-berhala':
      return <DeretanBerhala t={t} />;
    case 'pohon-kurma':
      return <Kurma x={0} y={0} s={1} p={PALET.siang} t={t} seed={11} />;
    case 'lapak':
      return (
        <g transform="scale(1.4)">
          <LapakDagang t={t} />
        </g>
      );
  }
  const kd = KENDARAAN_PER_ID[jenis];
  if (kd)
    return (
      <g transform={`scale(${1.4 * kd.skala}) translate(0 ${-(kd.terbang ?? 0) * 0.6})`}>
        <Kendaraan id={jenis} t={t} />
      </g>
    );
  return null;
};
