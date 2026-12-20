// Properti adegan: pedang tertancap di batu, pedang tergeletak, api unggun, gubuk terbakar, pilar cahaya,
// singgasana, payung kebesaran, lapak pedagang.
import React from 'react';
import type {JenisProperti} from '../../shared/tipe';
import {GARIS} from '../warna';
import {Pedang} from './Pedang';
import {Pendar} from './Pendar';
import {Api} from './Api';
import {KemahKanvas, KemahBadui, BatangDuduk} from './Kemah';
import {Singgasana, PayungKebesaran, LapakDagang} from './Singgasana';
import {Paus} from './Paus';
import {Kendaraan} from './Kendaraan';
import {KENDARAAN_PER_ID} from '../../shared/kendaraan';
import {Berhala, DeretanBerhala} from './Berhala';
import {Kurma, PALET} from '../latar/Latar';
import {BerhalaHancur, BerhalaKapak, KobaranApi, Pelontar, PuingBerhala} from './Kisah';

export const Properti: React.FC<{jenis: JenisProperti; t: number; saba?: boolean; menelan?: boolean; idUnik?: string}> = ({jenis, t, saba, menelan, idUnik}) => {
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
    case 'kemah':
      return <KemahKanvas warna="#d9822b" s={1.1} />;
    case 'kemah-badui':
      return <KemahBadui s={1} t={t} />;
    case 'batang-duduk':
      return <BatangDuduk s={1.2} />;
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
          <Singgasana t={t} saba={saba} />
        </g>
      );
    case 'paus':
      return <Paus t={t} menelan={menelan} id={idUnik ?? 'paus'} />;
    case 'singgasana-balqis':
      return (
        <g transform="scale(1.55)">
          <Singgasana t={t} saba />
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
    case 'kobaran-api':
      return <KobaranApi t={t} />;
    case 'kobaran-api-depan':
      return <KobaranApi t={t} depan />;
    case 'berhala-kapak':
      return <BerhalaKapak t={t} />;
    case 'berhala-hancur':
      return <BerhalaHancur t={t} />;
    case 'puing-berhala':
      return <PuingBerhala t={t} />;
    case 'pelontar':
      return <Pelontar t={t} />;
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
