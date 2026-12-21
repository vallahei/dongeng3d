// Kendaraan & tunggangan digambar sebagai kode. Koordinat: tanah y = 0, depan kendaraan ke +x,
// satuan sama dengan tokoh (tokoh berdiri ±500 tinggi). Tiap kendaraan punya lapis "belakang"
// (digambar sebelum penumpang) dan "depan" (menutupi kaki penumpang: pintu, lambung perahu, dll.).
import React from 'react';
import {GARIS, nada} from '../warna';

const G = 5;
const KACA = '#bfe3f5';
const BAN = '#2a2a2e';
const VELG = '#c0c6cc';
const KAYU = '#8a5a32';

export type LapisKendaraan = 'belakang' | 'depan' | 'semua';
interface Gbr {
  b: React.ReactNode;
  d?: React.ReactNode;
}

function Roda({x, r, t, gerak, warna = BAN, velg = VELG, jari = 5}: {x: number; r: number; t: number; gerak: number; warna?: string; velg?: string; jari?: number}) {
  const sudut = (t * gerak * 420) % 360;
  return (
    <g transform={`translate(${x} ${-r})`}>
      <circle r={r} fill={warna} stroke={GARIS} strokeWidth={G} />
      <circle r={r * 0.55} fill={velg} stroke={GARIS} strokeWidth={3} />
      <g transform={`rotate(${sudut})`}>
        {Array.from({length: jari}).map((_, i) => (
          <line key={i} x1={0} y1={0} x2={Math.cos((i / jari) * Math.PI * 2) * r * 0.52} y2={Math.sin((i / jari) * Math.PI * 2) * r * 0.52} stroke={nada(velg, -0.35)} strokeWidth={5} />
        ))}
      </g>
      <circle r={r * 0.14} fill={nada(velg, -0.3)} stroke={GARIS} strokeWidth={2} />
    </g>
  );
}

/** Roda kayu berjari banyak (delman, gerobak, kereta). */
const RodaKayu = (p: {x: number; r: number; t: number; gerak: number; warna?: string}) => <Roda {...p} warna={p.warna ?? '#5a3a22'} velg={nada(p.warna ?? '#c9a45a', 0.1)} jari={10} />;

function Debu({x, t, gerak}: {x: number; t: number; gerak: number}) {
  if (gerak <= 0) return null;
  return (
    <g opacity={0.55 * gerak}>
      {[0, 1, 2].map((i) => {
        const u = (t * 1.6 + i / 3) % 1;
        return <circle key={i} cx={x - u * 220} cy={-20 - u * 60} r={18 + u * 40} fill="#d8cfbe" opacity={1 - u} />;
      })}
    </g>
  );
}

function GarisLaju({x, y, t, gerak}: {x: number; y: number; t: number; gerak: number}) {
  if (gerak <= 0) return null;
  return (
    <g opacity={0.5 * gerak} stroke="#ffffff" strokeWidth={6} strokeLinecap="round">
      {[0, 1, 2, 3].map((i) => {
        const u = (t * 2 + i * 0.27) % 1;
        return <line key={i} x1={x - u * 300} y1={y + i * 70} x2={x - u * 300 - 120} y2={y + i * 70} opacity={1 - u} />;
      })}
    </g>
  );
}

function Air({lebar, t}: {lebar: number; t: number}) {
  const n = 8;
  const d = Array.from({length: n + 1})
    .map((_, i) => {
      const x = -lebar + (i * 2 * lebar) / n;
      return `${i === 0 ? 'M' : 'Q'} ${i === 0 ? x : x - lebar / n} ${i === 0 ? -20 : -40 + Math.sin(t * 3 + i) * 10} ${i === 0 ? '' : `${x} -20`}`;
    })
    .join(' ');
  return (
    <g>
      <path d={`${d} L ${lebar} 40 L ${-lebar} 40 Z`} fill="#3f7fb5" opacity={0.85} />
      <path d={d} fill="none" stroke="#d8f0ff" strokeWidth={6} opacity={0.8} />
    </g>
  );
}

// ───────── Bahtera Nabi Nuh (kayu gofer, dilumuri ter) ─────────
const KAYU_BAHTERA = '#8b5a2b';
const TER = '#3a2414';
const LAMBUNG = 'M -720 -500 Q -690 -300 -570 -100 Q -510 -40 -420 -40 L 420 -40 Q 510 -40 570 -100 Q 690 -300 740 -510 L 650 -440 Q 610 -380 560 -370 L -540 -370 Q -600 -380 -640 -430 Z';

/** Lambung kayu bahtera: papan melengkung, ter di bawah, pasak kayu. */
function LambungBahtera({pintu = false}: {pintu?: boolean}) {
  return (
    <g>
      <path d={LAMBUNG} fill={KAYU_BAHTERA} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      {[-320, -270, -220, -170, -120].map((y, i) => (
        <path key={y} d={`M ${-680 + i * 22} ${y - 60 + i * 8} Q 0 ${y + 30} ${700 - i * 24} ${y - 70 + i * 6}`} fill="none" stroke={nada(KAYU_BAHTERA, -0.28)} strokeWidth={5} />
      ))}
      {[-500, -380, -260, -140, -20, 100, 220, 340, 460].map((x) => (
        <g key={x}>
          <line x1={x} x2={x + 6} y1={-360} y2={-70} stroke={nada(KAYU_BAHTERA, -0.2)} strokeWidth={3} opacity={0.6} />
          {[-300, -200, -110].map((y) => <circle key={y} cx={x + 3} cy={y} r={5} fill={nada(KAYU_BAHTERA, -0.38)} />)}
        </g>
      ))}
      <path d="M -590 -110 Q -510 -40 -420 -40 L 420 -40 Q 510 -40 590 -110 Q 300 -90 0 -95 Q -300 -90 -590 -110 Z" fill={TER} opacity={0.9} />
      <path d="M -540 -370 L 560 -370" stroke={nada(KAYU_BAHTERA, 0.18)} strokeWidth={12} />
      {pintu ? (
        <g>
          <rect x={120} y={-330} width={150} height={220} fill={TER} stroke={GARIS} strokeWidth={G} />
          <rect x={120} y={-330} width={150} height={220} fill="none" stroke={nada(KAYU_BAHTERA, 0.1)} strokeWidth={8} />
        </g>
      ) : null}
    </g>
  );
}

/** Rumah kayu memanjang di geladak dengan jendela tempat hewan-hewan mengintip. */
function RumahBahtera({t, hewan = true, merpati = false}: {t: number; hewan?: boolean; merpati?: boolean}) {
  const kayu = nada(KAYU_BAHTERA, 0.08);
  const tengok = (i: number) => Math.sin(t * 1.5 + i * 1.7) * 6;
  return (
    <g>
      <rect x={-460} y={-640} width={900} height={280} fill={kayu} stroke={GARIS} strokeWidth={G} />
      {Array.from({length: 14}).map((_, i) => <line key={i} x1={-430 + i * 64} x2={-430 + i * 64} y1={-636} y2={-364} stroke={nada(kayu, -0.2)} strokeWidth={4} />)}
      {/* atap memanjang */}
      <path d="M -520 -630 L -400 -760 L 380 -760 L 500 -630 Z" fill={nada(KAYU_BAHTERA, -0.12)} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      {Array.from({length: 4}).map((_, i) => <line key={i} x1={-490 + i * 8} x2={470 - i * 8} y1={-660 - i * 26} y2={-660 - i * 26} stroke={nada(KAYU_BAHTERA, -0.3)} strokeWidth={4} />)}
      {/* jendela */}
      {[-330, -130, 70, 270].map((x, i) => (
        <g key={x}>
          <rect x={x - 50} y={-590} width={100} height={90} fill={TER} stroke={GARIS} strokeWidth={4} />
          {hewan && i === 0 ? (
            /* gajah */
            <g transform={`translate(${x} ${-535 + tengok(i)})`}>
              <ellipse cx={-34} cy={-4} rx={22} ry={28} fill="#8a8f98" stroke={GARIS} strokeWidth={3} />
              <circle cx={0} cy={0} r={32} fill="#9aa0a8" stroke={GARIS} strokeWidth={3} />
              <path d="M 14 10 Q 30 40 18 62" fill="none" stroke={GARIS} strokeWidth={16} strokeLinecap="round" />
              <path d="M 14 10 Q 30 40 18 62" fill="none" stroke="#9aa0a8" strokeWidth={10} strokeLinecap="round" />
              <circle cx={10} cy={-8} r={4} fill={GARIS} />
            </g>
          ) : null}
          {hewan && i === 1 ? (
            /* singa */
            <g transform={`translate(${x} ${-540 + tengok(i)})`}>
              <circle r={36} fill="#b8782a" stroke={GARIS} strokeWidth={3} />
              <circle r={24} fill="#e8b04a" stroke={GARIS} strokeWidth={3} />
              <circle cx={-8} cy={-4} r={3.5} fill={GARIS} />
              <circle cx={8} cy={-4} r={3.5} fill={GARIS} />
              <ellipse cx={0} cy={8} rx={6} ry={4} fill="#5a3a1a" />
            </g>
          ) : null}
          {hewan && i === 2 ? (
            /* domba */
            <g transform={`translate(${x} ${-538 + tengok(i)})`}>
              {[-18, 0, 18].map((dx) => <circle key={dx} cx={dx} cy={-22} r={14} fill="#f4f1ea" stroke={GARIS} strokeWidth={2.5} />)}
              <ellipse cx={0} cy={4} rx={20} ry={26} fill="#3a3330" stroke={GARIS} strokeWidth={3} />
              <circle cx={-7} cy={0} r={3} fill="#fff" />
              <circle cx={7} cy={0} r={3} fill="#fff" />
            </g>
          ) : null}
          {hewan && i === 3 ? (
            /* jerapah: leher menjulur ke luar jendela */
            <g transform={`translate(${x} -560) rotate(${-10 + tengok(i)})`}>
              <rect x={-14} y={-150} width={28} height={160} fill="#e8b84a" stroke={GARIS} strokeWidth={3} />
              {[-120, -80, -40].map((y) => <circle key={y} cx={(y % 3) * 2} cy={y} r={7} fill="#a0662a" />)}
              <ellipse cx={14} cy={-160} rx={34} ry={20} fill="#e8b84a" stroke={GARIS} strokeWidth={3} />
              <line x1={-4} x2={-8} y1={-176} y2={-200} stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
              <line x1={8} x2={8} y1={-178} y2={-202} stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
              <circle cx={20} cy={-166} r={3.5} fill={GARIS} />
            </g>
          ) : null}
        </g>
      ))}
      {merpati ? (
        /* merpati membawa ranting zaitun di bubungan */
        <g transform={`translate(-120 ${-770 + Math.sin(t * 3) * 4})`}>
          <ellipse cx={0} cy={-18} rx={30} ry={18} fill="#f8f8f4" stroke={GARIS} strokeWidth={3} />
          <circle cx={26} cy={-34} r={13} fill="#f8f8f4" stroke={GARIS} strokeWidth={3} />
          <path d="M 38 -34 L 50 -30 L 38 -27 Z" fill="#e8a040" />
          <path d="M 46 -30 Q 70 -24 80 -10" stroke="#5a7a2a" strokeWidth={3} fill="none" />
          <ellipse cx={66} cy={-20} rx={7} ry={3.5} fill="#6a9a3a" transform="rotate(30 66 -20)" />
          <ellipse cx={78} cy={-12} rx={7} ry={3.5} fill="#6a9a3a" transform="rotate(60 78 -12)" />
          <path d={`M -10 -24 Q -30 ${-60 + Math.sin(t * 8) * 10} -50 -40 Q -30 -26 -10 -14`} fill="#ecece6" stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
    </g>
  );
}

/** Bahtera yang sedang dirakit: lunas, rusuk-rusuk kayu, papan sebagian, perancah & tumpukan papan. */
function BahteraDibangun({t}: {t: number}) {
  const rusuk = [-500, -390, -280, -170, -60, 50, 160, 270, 380, 490];
  const palu = Math.abs(Math.sin(t * 5));
  return (
    <g>
      {/* penyangga */}
      {[-420, -200, 20, 240, 440].map((x) => <path key={x} d={`M ${x - 40} 0 L ${x} -60 L ${x + 40} 0`} fill="none" stroke={nada(KAYU_BAHTERA, -0.25)} strokeWidth={14} />)}
      {/* rusuk (gading-gading) di belakang */}
      {rusuk.map((x, i) => {
        const tinggi = 370 + Math.abs(i - 4.5) * 14;
        return <path key={x} d={`M ${x - 26} ${-tinggi} Q ${x - 40} -120 ${x} -60 Q ${x + 40} -120 ${x + 26} ${-tinggi}`} fill="none" stroke={nada(KAYU_BAHTERA, -0.12)} strokeWidth={16} strokeLinecap="round" />;
      })}
      {/* lunas */}
      <path d="M -600 -110 Q -520 -50 -420 -50 L 420 -50 Q 520 -50 600 -110" fill="none" stroke={TER} strokeWidth={26} strokeLinecap="round" />
      {/* papan yang sudah terpasang di bagian bawah & kiri */}
      <clipPath id="bahtera-papan">
        <path d="M -720 -500 Q -690 -300 -570 -100 Q -510 -40 -420 -40 L 260 -40 L 260 -200 L -100 -200 L -100 -300 L -720 -300 Z" />
      </clipPath>
      <g clipPath="url(#bahtera-papan)">
        <path d={LAMBUNG} fill={KAYU_BAHTERA} stroke={GARIS} strokeWidth={G} />
        {[-260, -210, -160, -110].map((y) => <path key={y} d={`M -700 ${y - 50} Q 0 ${y + 30} 720 ${y - 60}`} fill="none" stroke={nada(KAYU_BAHTERA, -0.28)} strokeWidth={5} />)}
      </g>
      <path d="M -100 -300 L -100 -200 L 260 -200 L 260 -40" fill="none" stroke={GARIS} strokeWidth={4} />
      {/* rusuk depan yang masih terbuka */}
      {rusuk.slice(6).map((x) => <path key={x} d={`M ${x - 26} -380 Q ${x - 40} -120 ${x} -60 Q ${x + 40} -120 ${x + 26} -380`} fill="none" stroke={KAYU_BAHTERA} strokeWidth={12} strokeLinecap="round" />)}
      {/* perancah */}
      {[-640, -360, 620].map((x) => <rect key={x} x={x - 9} y={-560} width={18} height={560} fill={nada(KAYU_BAHTERA, 0.1)} stroke={GARIS} strokeWidth={3} />)}
      <rect x={-660} y={-420} width={320} height={22} fill={nada(KAYU_BAHTERA, 0.18)} stroke={GARIS} strokeWidth={3} />
      <path d="M -640 -560 L -360 -420 M -640 -420 L -360 -560" stroke={nada(KAYU_BAHTERA, 0.05)} strokeWidth={8} />
      {/* tangga */}
      <g transform="translate(600 0) rotate(-14)">
        <rect x={-40} y={-460} width={12} height={460} fill={KAYU_BAHTERA} stroke={GARIS} strokeWidth={3} />
        <rect x={28} y={-460} width={12} height={460} fill={KAYU_BAHTERA} stroke={GARIS} strokeWidth={3} />
        {Array.from({length: 8}).map((_, i) => <rect key={i} x={-34} y={-430 + i * 56} width={68} height={10} fill={nada(KAYU_BAHTERA, 0.1)} stroke={GARIS} strokeWidth={2} />)}
      </g>
      {/* tumpukan papan & palu */}
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-760 + i * 6} y={-24 - i * 22} width={300 - i * 12} height={22} rx={4} fill={i % 2 ? KAYU_BAHTERA : nada(KAYU_BAHTERA, 0.12)} stroke={GARIS} strokeWidth={3} />)}
      <g transform={`translate(-520 -110) rotate(${-30 + palu * 30})`}>
        <rect x={-4} y={-70} width={8} height={70} fill="#c89a5a" stroke={GARIS} strokeWidth={2} />
        <rect x={-18} y={-84} width={36} height={18} fill="#6a6e74" stroke={GARIS} strokeWidth={2} />
      </g>
      {/* serbuk kayu beterbangan */}
      {Array.from({length: 6}).map((_, i) => {
        const f = (t * 0.7 + i / 6) % 1;
        return <circle key={i} cx={-100 + i * 70 + Math.sin(t + i) * 20} cy={-320 - f * 160} r={4} fill="#e8c890" opacity={1 - f} />;
      })}
    </g>
  );
}

// ───────── hewan tunggangan ─────────
function KakiHewan({x, atas, panjang, lebar, warna, ayun}: {x: number; atas: number; panjang: number; lebar: number; warna: string; ayun: number}) {
  return (
    <g transform={`rotate(${ayun} ${x} ${atas})`}>
      <line x1={x} y1={atas} x2={x} y2={atas + panjang} stroke={GARIS} strokeWidth={lebar + G * 2} strokeLinecap="round" />
      <line x1={x} y1={atas} x2={x} y2={atas + panjang} stroke={warna} strokeWidth={lebar} strokeLinecap="round" />
      <rect x={x - lebar / 2 - 2} y={atas + panjang - 12} width={lebar + 4} height={16} rx={4} fill="#2a1d14" />
    </g>
  );
}

function Kuda({t, gerak, warna = '#7a4a2a', surai = '#2a1a10', sayap}: {t: number; gerak: number; warna?: string; surai?: string; sayap?: boolean}) {
  const a = Math.sin(t * 9) * 22 * gerak;
  const kepak = Math.sin(t * 4) * 14;
  const lapisSayap = (dx: number, op: number) =>
    sayap ? (
      <g transform={`translate(${dx} -400) rotate(${-kepak})`} opacity={op}>
        <path d="M 0 0 Q -120 -260 -330 -300 Q -240 -220 -260 -170 Q -170 -170 -190 -110 Q -110 -110 -110 -50 Q -50 -40 0 0 Z" fill="#f4f4f8" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      </g>
    ) : null;
  return (
    <g>
      {lapisSayap(30, 0.8)}
      <KakiHewan x={-130} atas={-300} panjang={300} lebar={34} warna={nada(warna, -0.2)} ayun={-a} />
      <KakiHewan x={130} atas={-300} panjang={300} lebar={34} warna={nada(warna, -0.2)} ayun={a} />
      <path d={`M -190 -350 Q -270 ${-290 + a} ${-260 + a} -150`} fill="none" stroke={surai} strokeWidth={34} strokeLinecap="round" />
      <ellipse cx={0} cy={-330} rx={200} ry={88} fill={warna} stroke={GARIS} strokeWidth={G} />
      <path d="M 120 -390 Q 170 -470 230 -560 L 300 -520 Q 250 -430 200 -300 Z" fill={warna} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      <path d="M 220 -580 Q 320 -600 380 -520 Q 392 -490 360 -478 L 270 -500 Z" fill={warna} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      <path d="M 236 -580 L 246 -640 L 270 -588 Z" fill={warna} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <circle cx={290} cy={-548} r={8} fill="#1a1a1a" />
      <path d="M 120 -400 Q 160 -520 230 -590" fill="none" stroke={surai} strokeWidth={26} strokeLinecap="round" />
      {/* pelana */}
      <path d="M -110 -404 Q -20 -440 80 -404 L 70 -360 Q -20 -380 -100 -360 Z" fill="#6a2a1a" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 300 -520 L 150 -410" stroke="#3a2416" strokeWidth={5} />
      <KakiHewan x={-90} atas={-290} panjang={290} lebar={36} warna={warna} ayun={a} />
      <KakiHewan x={170} atas={-290} panjang={290} lebar={36} warna={warna} ayun={-a} />
      {lapisSayap(-20, 1)}
    </g>
  );
}

function Gajah({t, gerak}: {t: number; gerak: number}) {
  const a = Math.sin(t * 6) * 12 * gerak;
  const w = '#8a8f96';
  return (
    <g>
      <KakiHewan x={-180} atas={-330} panjang={330} lebar={80} warna={nada(w, -0.15)} ayun={-a} />
      <KakiHewan x={150} atas={-330} panjang={330} lebar={80} warna={nada(w, -0.15)} ayun={a} />
      <ellipse cx={0} cy={-420} rx={300} ry={190} fill={w} stroke={GARIS} strokeWidth={G} />
      <path d="M 220 -560 Q 360 -600 380 -460 Q 400 -300 330 -160 Q 316 -120 340 -100 Q 300 -90 290 -150 Q 330 -300 250 -360 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      <path d="M 200 -540 Q 140 -560 120 -440 Q 150 -330 230 -380 Z" fill={nada(w, -0.1)} stroke={GARIS} strokeWidth={G} />
      <path d="M 330 -360 Q 400 -330 420 -380" fill="none" stroke="#f2f2ee" strokeWidth={14} strokeLinecap="round" />
      <circle cx={320} cy={-480} r={9} fill="#1a1a1a" />
      {/* pelana kain & tandu */}
      <path d="M -160 -590 Q -40 -630 80 -590 L 100 -440 Q -40 -420 -170 -440 Z" fill="#c0392b" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      <path d="M -170 -450 Q -40 -430 100 -450" fill="none" stroke="#f2c14e" strokeWidth={10} />
      <KakiHewan x={-110} atas={-320} panjang={320} lebar={84} warna={w} ayun={a} />
      <KakiHewan x={210} atas={-320} panjang={320} lebar={84} warna={w} ayun={-a} />
    </g>
  );
}

export function Unta({t, gerak}: {t: number; gerak: number}) {
  const a = Math.sin(t * 7) * 18 * gerak;
  const w = '#c9a06a';
  return (
    <g>
      <KakiHewan x={-120} atas={-340} panjang={340} lebar={30} warna={nada(w, -0.2)} ayun={-a} />
      <KakiHewan x={130} atas={-340} panjang={340} lebar={30} warna={nada(w, -0.2)} ayun={a} />
      <path d="M -200 -360 Q -200 -450 -120 -470 Q -90 -560 -30 -480 Q 20 -470 40 -480 Q 100 -560 140 -460 Q 210 -440 200 -360 Q 0 -300 -200 -360 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      <path d="M 170 -410 Q 260 -400 270 -520 Q 280 -620 330 -620 Q 390 -610 380 -580 L 320 -570 Q 320 -400 220 -350 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      <circle cx={340} cy={-600} r={7} fill="#1a1a1a" />
      <path d="M -80 -490 Q -10 -520 60 -490 L 50 -450 Q -10 -470 -70 -450 Z" fill="#2d6a4f" stroke={GARIS} strokeWidth={4} />
      <KakiHewan x={-80} atas={-330} panjang={330} lebar={32} warna={w} ayun={a} />
      <KakiHewan x={170} atas={-330} panjang={330} lebar={32} warna={w} ayun={-a} />
    </g>
  );
}

function Kerbau({t, gerak}: {t: number; gerak: number}) {
  const a = Math.sin(t * 7) * 14 * gerak;
  const w = '#5a5560';
  return (
    <g>
      <KakiHewan x={-150} atas={-220} panjang={220} lebar={44} warna={nada(w, -0.2)} ayun={-a} />
      <KakiHewan x={120} atas={-220} panjang={220} lebar={44} warna={nada(w, -0.2)} ayun={a} />
      <ellipse cx={0} cy={-270} rx={240} ry={100} fill={w} stroke={GARIS} strokeWidth={G} />
      <path d="M 200 -320 Q 300 -330 320 -250 Q 330 -190 280 -180 Q 220 -190 200 -230 Z" fill={w} stroke={GARIS} strokeWidth={G} />
      <path d="M 230 -320 Q 150 -400 120 -330 M 280 -322 Q 360 -400 400 -320" fill="none" stroke="#e8e2d0" strokeWidth={16} strokeLinecap="round" />
      <circle cx={290} cy={-280} r={7} fill="#1a1a1a" />
      <path d="M -240 -280 Q -280 -220 -260 -170" fill="none" stroke={w} strokeWidth={10} />
      <KakiHewan x={-100} atas={-210} panjang={210} lebar={46} warna={w} ayun={a} />
      <KakiHewan x={170} atas={-210} panjang={210} lebar={46} warna={w} ayun={-a} />
    </g>
  );
}

// ───────── mobil & sejenisnya ─────────
function Sedan({t, gerak, warna, atap}: {t: number; gerak: number; warna: string; atap?: React.ReactNode}): Gbr {
  return {
    b: (
      <g>
        <Debu x={-420} t={t} gerak={gerak} />
        <path d="M -420 -100 L -420 -230 Q -400 -265 -330 -272 L -220 -280 L -150 -460 Q -135 -485 -95 -485 L 150 -485 Q 190 -485 215 -450 L 300 -285 L 400 -265 Q 445 -250 445 -200 L 445 -100 Z" fill={warna} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        <path d="M -200 -290 L -138 -450 L -50 -450 L -50 -290 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
        <path d="M -30 -290 L -30 -450 L 140 -450 Q 170 -450 185 -425 L 270 -290 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
        {atap}
      </g>
    ),
    d: (
      <g>
        <path d="M -200 -290 L -138 -450 L -50 -450 L -50 -290 Z M -30 -290 L -30 -450 L 140 -450 Q 170 -450 185 -425 L 270 -290 Z" fill="#ffffff" opacity={0.18} />
        <path d="M -425 -100 L -425 -285 L 445 -285 L 445 -100 Z" fill={warna} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        <path d="M -425 -200 L 445 -200" stroke={nada(warna, -0.2)} strokeWidth={6} />
        <path d="M -40 -285 L -40 -110" stroke={nada(warna, -0.3)} strokeWidth={4} />
        <rect x={20} y={-250} width={50} height={12} rx={5} fill={nada(warna, -0.35)} />
        <rect x={415} y={-260} width={34} height={36} rx={8} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
        <rect x={-432} y={-260} width={24} height={30} rx={6} fill="#e0402a" stroke={GARIS} strokeWidth={3} />
        <rect x={-440} y={-130} width={900} height={30} rx={14} fill="#5a6068" stroke={GARIS} strokeWidth={4} />
        <Roda x={-260} r={72} t={t} gerak={gerak} />
        <Roda x={280} r={72} t={t} gerak={gerak} />
      </g>
    ),
  };
}

function Sirene({x, y, t}: {x: number; y: number; t: number}) {
  const nyala = Math.floor(t * 4) % 2 === 0;
  return (
    <g>
      <rect x={x - 70} y={y - 34} width={70} height={34} rx={8} fill={nyala ? '#ff3b3b' : '#8a1a1a'} stroke={GARIS} strokeWidth={4} />
      <rect x={x} y={y - 34} width={70} height={34} rx={8} fill={nyala ? '#1a2a8a' : '#3b6bff'} stroke={GARIS} strokeWidth={4} />
      <circle cx={x + (nyala ? -35 : 35)} cy={y - 20} r={70} fill={nyala ? '#ff3b3b' : '#3b6bff'} opacity={0.25} />
    </g>
  );
}

function Tulisan({x, y, teks, ukuran = 48, warna = '#ffffff'}: {x: number; y: number; teks: string; ukuran?: number; warna?: string}) {
  return (
    <text x={x} y={y} fontSize={ukuran} fontWeight={900} fontFamily="Arial, sans-serif" textAnchor="middle" fill={warna} stroke={GARIS} strokeWidth={2}>
      {teks}
    </text>
  );
}

function Van({t, gerak, warna, aksen, isi}: {t: number; gerak: number; warna: string; aksen: string; isi?: React.ReactNode}): Gbr {
  return {
    b: (
      <g>
        <Debu x={-420} t={t} gerak={gerak} />
        <path d="M -420 -100 L -420 -540 Q -420 -565 -390 -565 L 250 -565 Q 290 -565 310 -520 L 400 -340 Q 420 -320 420 -280 L 420 -100 Z" fill={warna} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        <path d="M 60 -330 L 60 -525 L 245 -525 Q 270 -525 285 -500 L 375 -330 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
        <rect x={-380} y={-525} width={190} height={150} rx={10} fill={KACA} stroke={GARIS} strokeWidth={4} />
        <rect x={-160} y={-525} width={190} height={150} rx={10} fill={KACA} stroke={GARIS} strokeWidth={4} />
      </g>
    ),
    d: (
      <g>
        <path d="M 60 -330 L 60 -525 L 245 -525 Q 270 -525 285 -500 L 375 -330 Z" fill="#ffffff" opacity={0.18} />
        <path d="M -425 -100 L -425 -335 L 425 -335 L 425 -100 Z" fill={warna} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        <rect x={-425} y={-290} width={850} height={34} fill={aksen} />
        <path d="M 40 -335 L 40 -110" stroke={nada(warna, -0.3)} strokeWidth={4} />
        {isi}
        <rect x={395} y={-300} width={34} height={40} rx={8} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
        <rect x={-440} y={-130} width={880} height={30} rx={14} fill="#5a6068" stroke={GARIS} strokeWidth={4} />
        <Roda x={-250} r={74} t={t} gerak={gerak} />
        <Roda x={270} r={74} t={t} gerak={gerak} />
      </g>
    ),
  };
}

function Bus({t, gerak}: {t: number; gerak: number}): Gbr {
  const w = '#2f7ab0';
  return {
    b: (
      <g>
        <Debu x={-780} t={t} gerak={gerak} />
        <rect x={-780} y={-660} width={1230} height={560} rx={40} fill={w} stroke={GARIS} strokeWidth={G} />
        {[-740, -560, -380, -200, -20].map((x) => (
          <rect key={x} x={x} y={-610} width={160} height={190} rx={12} fill={KACA} stroke={GARIS} strokeWidth={4} />
        ))}
        <rect x={170} y={-620} width={260} height={240} rx={16} fill={KACA} stroke={GARIS} strokeWidth={4} />
      </g>
    ),
    d: (
      <g>
        <rect x={170} y={-620} width={260} height={240} rx={16} fill="#ffffff" opacity={0.16} />
        <rect x={-785} y={-385} width={1240} height={285} rx={20} fill={w} stroke={GARIS} strokeWidth={G} />
        <rect x={-785} y={-330} width={1240} height={40} fill="#f2c14e" />
        <rect x={-120} y={-380} width={130} height={270} rx={6} fill={nada(w, -0.15)} stroke={GARIS} strokeWidth={4} />
        <rect x={420} y={-250} width={34} height={44} rx={8} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
        <Roda x={-560} r={88} t={t} gerak={gerak} />
        <Roda x={260} r={88} t={t} gerak={gerak} />
      </g>
    ),
  };
}

function Truk({t, gerak, pemadam}: {t: number; gerak: number; pemadam?: boolean}): Gbr {
  const kabin = pemadam ? '#d62a2a' : '#e0a020';
  const bak = pemadam ? '#c02020' : '#6a7a4a';
  return {
    b: (
      <g>
        <Debu x={-660} t={t} gerak={gerak} />
        <rect x={-660} y={pemadam ? -440 : -470} width={760} height={pemadam ? 340 : 370} rx={14} fill={bak} stroke={GARIS} strokeWidth={G} />
        {pemadam ? (
          <g>
            <rect x={-640} y={-500} width={700} height={36} fill="#c0c6cc" stroke={GARIS} strokeWidth={4} />
            {Array.from({length: 12}).map((_, i) => <line key={i} x1={-620 + i * 56} y1={-500} x2={-620 + i * 56} y2={-464} stroke={GARIS} strokeWidth={4} />)}
            <rect x={-660} y={-300} width={760} height={30} fill="#f2f2ee" />
            <Tulisan x={-280} y={-170} teks="DAMKAR" ukuran={70} />
          </g>
        ) : (
          [-560, -400, -240, -80].map((x) => <line key={x} x1={x} y1={-470} x2={x} y2={-100} stroke={nada(bak, -0.25)} strokeWidth={6} />)
        )}
        <path d="M 110 -100 L 110 -620 Q 110 -640 140 -640 L 360 -640 Q 400 -640 420 -600 L 450 -400 L 450 -100 Z" fill={kabin} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
        <path d="M 150 -390 L 150 -600 L 350 -600 Q 380 -600 390 -570 L 415 -390 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
        {pemadam ? <Sirene x={280} y={-640} t={t} /> : null}
      </g>
    ),
    d: (
      <g>
        <path d="M 150 -390 L 150 -600 L 350 -600 Q 380 -600 390 -570 L 415 -390 Z" fill="#ffffff" opacity={0.16} />
        <rect x={105} y={-395} width={350} height={295} rx={10} fill={kabin} stroke={GARIS} strokeWidth={G} />
        <rect x={200} y={-360} width={60} height={14} rx={6} fill={nada(kabin, -0.35)} />
        <rect x={430} y={-260} width={30} height={44} rx={8} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
        <rect x={-670} y={-130} width={1140} height={30} rx={14} fill="#3a3f48" stroke={GARIS} strokeWidth={4} />
        <Roda x={-480} r={90} t={t} gerak={gerak} />
        <Roda x={-280} r={90} t={t} gerak={gerak} />
        <Roda x={300} r={90} t={t} gerak={gerak} />
      </g>
    ),
  };
}

// ───────── gambar per kendaraan ─────────
function gambar(id: string, t: number, gerak: number): Gbr {
  switch (id) {
    case 'mobil':
      return Sedan({t, gerak, warna: '#c0392b'});
    case 'taksi':
      return Sedan({t, gerak, warna: '#3a8ad0', atap: <g><rect x={-40} y={-530} width={120} height={46} rx={8} fill="#f2c14e" stroke={GARIS} strokeWidth={4} /><Tulisan x={20} y={-494} teks="TAXI" ukuran={34} warna="#1e1e22" /></g>});
    case 'mobil-polisi': {
      const m = Sedan({t, gerak, warna: '#f2f2ee', atap: <Sirene x={20} y={-485} t={t} />});
      return {b: m.b, d: <g>{m.d}<rect x={-425} y={-200} width={870} height={40} fill="#1a2550" /><Tulisan x={0} y={-166} teks="POLISI" ukuran={38} /></g>};
    }
    case 'jip': {
      const w = '#5a6b3a';
      return {
        b: (
          <g>
            <Debu x={-430} t={t} gerak={gerak} />
            <path d="M 150 -300 L 180 -520 L 200 -520 L 175 -300 Z" fill={nada(w, -0.2)} stroke={GARIS} strokeWidth={4} />
            <path d="M 160 -300 L 186 -500 L 196 -500" fill="none" stroke={KACA} strokeWidth={10} />
            <path d="M -380 -300 L -360 -470 L -150 -470 L -170 -300" fill="none" stroke={GARIS} strokeWidth={10} />
            <circle cx={-460} cy={-230} r={80} fill={BAN} stroke={GARIS} strokeWidth={G} />
          </g>
        ),
        d: (
          <g>
            <path d="M -430 -110 L -430 -310 L 300 -310 L 420 -260 L 430 -110 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <rect x={-80} y={-280} width={80} height={14} rx={6} fill={nada(w, -0.3)} />
            <circle cx={410} cy={-230} r={20} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
            <path d="M -380 -170 L -180 -170 M 120 -170 L 330 -170" stroke={nada(w, -0.3)} strokeWidth={8} />
            <Roda x={-270} r={84} t={t} gerak={gerak} />
            <Roda x={260} r={84} t={t} gerak={gerak} />
          </g>
        ),
      };
    }
    case 'ambulans':
      return (() => {
        const v = Van({t, gerak, warna: '#f2f2ee', aksen: '#d62a2a', isi: <g><rect x={-300} y={-330} width={110} height={34} fill="#d62a2a" /><rect x={-262} y={-370} width={34} height={110} fill="#d62a2a" /><Tulisan x={-30} y={-190} teks="AMBULANS" ukuran={44} warna="#d62a2a" /></g>});
        return {b: <g>{v.b}<Sirene x={150} y={-565} t={t} /></g>, d: v.d};
      })();
    case 'angkot':
      return Van({t, gerak, warna: '#4ab0c0', aksen: '#f2c14e', isi: <Tulisan x={-200} y={-180} teks="ANGKOT" ukuran={50} />});
    case 'bus':
      return Bus({t, gerak});
    case 'truk':
      return Truk({t, gerak});
    case 'pemadam':
      return Truk({t, gerak, pemadam: true});
    case 'tank': {
      const w = '#5a6b3a';
      return {
        b: (
          <g>
            <Debu x={-460} t={t} gerak={gerak} />
            <path d="M -470 -60 Q -500 -160 -440 -170 L 440 -170 Q 500 -160 470 -60 Q 460 0 400 0 L -400 0 Q -460 0 -470 -60 Z" fill="#3a3f48" stroke={GARIS} strokeWidth={G} />
            {Array.from({length: 8}).map((_, i) => <circle key={i} cx={-350 + i * 100} cy={-80} r={42} fill="#5a6068" stroke={GARIS} strokeWidth={4} transform={`rotate(${t * gerak * 300} ${-350 + i * 100} -80)`} />)}
            <path d="M -420 -170 L -380 -290 L 400 -290 L 450 -170 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <rect x={160} y={-375} width={420} height={36} rx={14} fill={nada(w, -0.15)} stroke={GARIS} strokeWidth={G} />
          </g>
        ),
        d: (
          <g>
            <path d="M -220 -290 Q -230 -420 -20 -430 Q 190 -420 200 -290 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <ellipse cx={-20} cy={-430} rx={110} ry={20} fill={nada(w, -0.3)} stroke={GARIS} strokeWidth={4} />
            <circle cx={-150} cy={-330} r={18} fill={nada(w, -0.25)} />
            <circle cx={120} cy={-320} r={26} fill={nada(w, 0.1)} />
          </g>
        ),
      };
    }
    case 'traktor':
      return {
        b: (
          <g>
            <Debu x={-300} t={t} gerak={gerak} />
            <path d="M -20 -160 L -20 -330 L 330 -330 Q 360 -330 360 -290 L 360 -160 Z" fill="#d62a2a" stroke={GARIS} strokeWidth={G} />
            <rect x={240} y={-470} width={22} height={140} fill="#3a3f48" stroke={GARIS} strokeWidth={4} />
            {gerak > 0 ? <circle cx={250 - ((t * 60) % 60)} cy={-500 - ((t * 80) % 80)} r={26} fill="#9a9a9a" opacity={0.6} /> : null}
            <Roda x={280} r={86} t={t} gerak={gerak} />
            <rect x={-110} y={-280} width={90} height={30} rx={8} fill="#2a2a2e" stroke={GARIS} strokeWidth={4} />
            <line x1={60} y1={-330} x2={20} y2={-420} stroke={GARIS} strokeWidth={10} />
            <circle cx={20} cy={-424} r={26} fill="none" stroke={GARIS} strokeWidth={8} />
          </g>
        ),
        d: (
          <g>
            <Roda x={-170} r={160} t={t} gerak={gerak} warna="#2a2a2e" velg="#e8c547" />
            <path d="M -340 -180 Q -340 -360 -170 -360 Q 0 -360 0 -180" fill="none" stroke={GARIS} strokeWidth={26} />
            <path d="M -340 -180 Q -340 -360 -170 -360 Q 0 -360 0 -180" fill="none" stroke="#d62a2a" strokeWidth={16} />
          </g>
        ),
      };
    case 'motor': {
      const w = '#c0392b';
      return {
        b: (
          <g>
            <Debu x={-270} t={t} gerak={gerak} />
            <Roda x={-200} r={72} t={t} gerak={gerak} />
            <Roda x={210} r={72} t={t} gerak={gerak} />
            <line x1={210} y1={-72} x2={140} y2={-330} stroke={GARIS} strokeWidth={22} strokeLinecap="round" />
            <line x1={210} y1={-72} x2={140} y2={-330} stroke={VELG} strokeWidth={12} strokeLinecap="round" />
            <path d="M -260 -150 Q -230 -200 -150 -190 L 40 -175 Q 150 -230 170 -260 L 200 -220 Q 180 -140 100 -110 L -60 -100 Q -200 -100 -260 -150 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -180 -190 Q -100 -205 10 -185 L 10 -168 L -180 -172 Z" fill="#2a2a2e" stroke={GARIS} strokeWidth={4} />
            <path d="M -40 -110 L 60 -110 L 70 -60 L -30 -60 Z" fill="#5a6068" stroke={GARIS} strokeWidth={4} />
            <path d="M -60 -90 L -260 -80" stroke="#9aa3ad" strokeWidth={14} strokeLinecap="round" />
            <path d="M 110 -340 L 170 -320" stroke={GARIS} strokeWidth={14} strokeLinecap="round" />
            <circle cx={190} cy={-280} r={24} fill="#fff6c0" stroke={GARIS} strokeWidth={4} />
            <rect x={10} y={-120} width={70} height={12} rx={4} fill="#2a2a2e" />
          </g>
        ),
      };
    }
    case 'sepeda':
      return {
        b: (
          <g>
            <Roda x={-200} r={86} t={t} gerak={gerak} velg="#e8e8e8" jari={12} />
            <Roda x={190} r={86} t={t} gerak={gerak} velg="#e8e8e8" jari={12} />
            <path d="M -200 -86 L -20 -90 L 120 -250 L -60 -250 Z M -20 -90 L -80 -240 M 190 -86 L 130 -320" fill="none" stroke={GARIS} strokeWidth={20} strokeLinejoin="round" strokeLinecap="round" />
            <path d="M -200 -86 L -20 -90 L 120 -250 L -60 -250 Z M -20 -90 L -80 -240 M 190 -86 L 130 -320" fill="none" stroke="#2f8a5a" strokeWidth={11} strokeLinejoin="round" strokeLinecap="round" />
            <path d="M -120 -240 L -30 -240" stroke="#2a2a2e" strokeWidth={22} strokeLinecap="round" />
            <path d="M 100 -330 L 170 -330" stroke={GARIS} strokeWidth={12} strokeLinecap="round" />
            <g transform={`rotate(${t * gerak * 300} -20 -90)`}>
              <line x1={-60} y1={-90} x2={20} y2={-90} stroke={GARIS} strokeWidth={10} />
            </g>
          </g>
        ),
      };
    case 'becak':
      return {
        b: (
          <g>
            <Roda x={-280} r={80} t={t} gerak={gerak} jari={12} />
            <path d="M -280 -80 L -200 -300 L -20 -160" fill="none" stroke={GARIS} strokeWidth={16} />
            <rect x={-250} y={-330} width={90} height={26} rx={8} fill="#2a2a2e" />
            <path d="M -40 -160 L -40 -420 Q -10 -520 140 -500 Q 230 -480 240 -380 L 220 -380 Q 200 -460 120 -470 Q 0 -470 -10 -330 L -10 -230 Z" fill="#2a6a9a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <rect x={-30} y={-240} width={40} height={90} fill="#c0392b" stroke={GARIS} strokeWidth={4} />
            <Roda x={140} r={70} t={t} gerak={gerak} jari={12} />
          </g>
        ),
        d: (
          <g>
            <path d="M -30 -240 L 220 -240 Q 250 -150 230 -90 L -30 -90 Z" fill="#c0392b" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M 0 -200 Q 100 -240 200 -200 M 0 -140 Q 100 -180 210 -140" fill="none" stroke="#f2c14e" strokeWidth={8} />
            <circle cx={100} cy={-170} r={24} fill="#f2f2ee" stroke={GARIS} strokeWidth={3} />
            <path d="M 210 -90 L 300 -90" stroke={GARIS} strokeWidth={10} />
          </g>
        ),
      };
    case 'bajaj':
      return {
        b: (
          <g>
            <path d="M -240 -90 Q -260 -520 -40 -540 L 140 -540 Q 260 -520 270 -300 L 270 -90 Z" fill="#e07a2a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -200 -320 Q -200 -490 -40 -500 L 60 -500 L 60 -320 Z" fill="#2a2a2e" opacity={0.85} />
            <path d="M 80 -320 L 80 -500 L 140 -500 Q 230 -480 236 -320 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <path d="M -245 -90 L -245 -320 L 272 -320 L 272 -90 Z" fill="#e07a2a" stroke={GARIS} strokeWidth={G} />
            <rect x={240} y={-260} width={30} height={34} rx={8} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
            <Roda x={-150} r={58} t={t} gerak={gerak} />
            <Roda x={200} r={58} t={t} gerak={gerak} />
          </g>
        ),
      };
    case 'delman':
      return {
        b: (
          <g>
            <g transform="translate(420 0) scale(0.82)">
              <Kuda t={t} gerak={gerak} warna="#e8e2d0" surai="#8a6a4a" />
            </g>
            <path d="M -20 -250 L 470 -330" stroke={KAYU} strokeWidth={16} />
            {[-280, -10].map((x) => <rect key={x} x={x} y={-640} width={14} height={380} fill={KAYU} stroke={GARIS} strokeWidth={3} />)}
            <path d="M -320 -620 Q -140 -700 40 -620 L 40 -600 L -320 -600 Z" fill="#c0392b" stroke={GARIS} strokeWidth={G} />
            <rect x={-290} y={-260} width={280} height={30} rx={8} fill="#6a2a1a" stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <path d="M -300 -240 L 0 -240 L 0 -150 L -300 -150 Z" fill="#2d6a4f" stroke={GARIS} strokeWidth={G} />
            <path d="M -290 -200 L -10 -200" stroke="#f2c14e" strokeWidth={8} />
            <RodaKayu x={-150} r={140} t={t} gerak={gerak} />
          </g>
        ),
      };
    case 'gerobak':
      return {
        b: (
          <g>
            <g transform="translate(480 0) scale(0.72)">
              <Kerbau t={t} gerak={gerak} />
            </g>
            <path d="M 160 -180 L 460 -230" stroke={KAYU} strokeWidth={14} />
            <rect x={-280} y={-260} width={460} height={110} fill={nada(KAYU, -0.15)} stroke={GARIS} strokeWidth={G} />
          </g>
        ),
        d: (
          <g>
            <rect x={-290} y={-190} width={480} height={70} fill={KAYU} stroke={GARIS} strokeWidth={G} />
            {[-200, -80, 40, 140].map((x) => <line key={x} x1={x} y1={-190} x2={x} y2={-120} stroke={nada(KAYU, -0.3)} strokeWidth={5} />)}
            <RodaKayu x={-40} r={120} t={t} gerak={gerak} />
          </g>
        ),
      };
    case 'kereta-api': {
      const w = '#d62a2a';
      return {
        b: (
          <g>
            <rect x={-1100} y={-30} width={1700} height={22} fill="#6a6a6a" />
            <rect x={-1000} y={-620} width={860} height={520} rx={30} fill="#f2f2ee" stroke={GARIS} strokeWidth={G} />
            {[-960, -760, -560, -360].map((x) => <rect key={x} x={x} y={-560} width={160} height={170} rx={10} fill={KACA} stroke={GARIS} strokeWidth={4} />)}
            <rect x={-1000} y={-330} width={860} height={36} fill={w} />
            {[-900, -760, -380, -240].map((x) => <Roda key={x} x={x} r={50} t={t} gerak={gerak} />)}
            <path d="M -120 -100 L -120 -640 Q -120 -660 -90 -660 L 380 -660 Q 470 -640 480 -500 L 480 -100 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M 150 -380 L 150 -610 L 380 -610 Q 440 -600 445 -500 L 445 -380 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <path d="M 150 -380 L 150 -610 L 380 -610 Q 440 -600 445 -500 L 445 -380 Z" fill="#ffffff" opacity={0.16} />
            <rect x={-125} y={-385} width={610} height={285} rx={10} fill={w} stroke={GARIS} strokeWidth={G} />
            <rect x={-125} y={-300} width={610} height={36} fill="#f2f2ee" />
            <circle cx={450} cy={-200} r={26} fill="#fff6c0" stroke={GARIS} strokeWidth={3} />
            {[-40, 120, 300].map((x) => <Roda key={x} x={x} r={56} t={t} gerak={gerak} />)}
          </g>
        ),
      };
    }
    case 'perahu':
      return {
        b: (
          <g>
            <path d="M -330 -190 Q 0 -150 340 -200 L 320 -150 Q 0 -110 -310 -150 Z" fill={nada(KAYU, -0.35)} stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <path d="M -340 -190 Q -260 -30 -80 -20 L 100 -20 Q 270 -30 350 -200 Q 0 -140 -340 -190 Z" fill={KAYU} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -300 -150 Q 0 -100 310 -160" fill="none" stroke="#f2f2ee" strokeWidth={10} />
            <path d="M -240 -90 Q 0 -60 250 -100" fill="none" stroke={nada(KAYU, -0.25)} strokeWidth={6} />
            <Air lebar={460} t={t} />
          </g>
        ),
      };
    case 'sampan':
      return {
        b: (
          <g>
            <line x1={160} y1={-260} x2={300} y2={40} stroke={KAYU} strokeWidth={12} transform={`rotate(${Math.sin(t * 2.4) * 18 * Math.max(gerak, 0.3)} 160 -260)`} />
          </g>
        ),
        d: (
          <g>
            <path d="M -360 -230 Q -300 -170 -260 -150 Q -150 -20 0 -20 Q 150 -20 260 -150 Q 300 -170 360 -230 Q 200 -150 0 -150 Q -200 -150 -360 -230 Z" fill="#6a4a2a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -240 -130 Q 0 -80 240 -130" fill="none" stroke={nada('#6a4a2a', 0.2)} strokeWidth={6} />
            <Air lebar={460} t={t} />
          </g>
        ),
      };
    case 'speedboat':
      return {
        b: (
          <g>
            <path d="M 60 -200 L 160 -320 L 190 -320 L 120 -200 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
            <GarisLaju x={-380} y={-200} t={t} gerak={gerak} />
          </g>
        ),
        d: (
          <g>
            <path d="M -380 -210 L 300 -210 Q 400 -200 440 -160 Q 380 -40 200 -30 L -360 -30 Z" fill="#f2f2ee" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -370 -120 L 420 -120" stroke="#1f6bb0" strokeWidth={22} />
            <Air lebar={520} t={t} />
          </g>
        ),
      };
    case 'kapal':
      return {
        b: (
          <g>
            <rect x={-160} y={-760} width={80} height={200} fill="#d62a2a" stroke={GARIS} strokeWidth={G} />
            <circle cx={-110 - ((t * 40) % 80)} cy={-800 - ((t * 60) % 120)} r={40} fill="#c8c8c8" opacity={0.6} />
            <rect x={-220} y={-600} width={520} height={340} rx={16} fill="#f2f2ee" stroke={GARIS} strokeWidth={G} />
            {[-190, -70].map((x) => <circle key={x} cx={x + 40} cy={-500} r={30} fill={KACA} stroke={GARIS} strokeWidth={4} />)}
            <rect x={20} y={-570} width={250} height={190} rx={12} fill={KACA} stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <rect x={-225} y={-385} width={530} height={130} fill="#f2f2ee" stroke={GARIS} strokeWidth={G} />
            <path d="M -640 -260 L 640 -260 Q 600 -80 480 -30 L -560 -30 Q -620 -120 -640 -260 Z" fill="#1f3a6a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -630 -200 L 625 -200" stroke="#d62a2a" strokeWidth={22} />
            {[-480, -360, -240, 360, 480].map((x) => <circle key={x} cx={x} cy={-130} r={16} fill={KACA} stroke={GARIS} strokeWidth={3} />)}
            <Air lebar={760} t={t} />
          </g>
        ),
      };
    case 'kapal-layar': {
      const k = Math.sin(t * 2) * 8;
      return {
        b: (
          <g>
            <rect x={-30} y={-1080} width={24} height={830} fill={KAYU} stroke={GARIS} strokeWidth={4} />
            <rect x={300} y={-860} width={20} height={610} fill={KAYU} stroke={GARIS} strokeWidth={4} />
            <path d={`M -10 -1050 Q ${-260 + k} -820 -10 -560 Z`} fill="#f2ead8" stroke={GARIS} strokeWidth={G} />
            <path d={`M 10 -1040 Q ${260 + k} -800 10 -580 Z`} fill="#f2ead8" stroke={GARIS} strokeWidth={G} />
            <path d={`M 320 -840 Q ${520 + k} -660 320 -420 Z`} fill="#c0392b" stroke={GARIS} strokeWidth={G} />
            <path d="M -18 -1080 L 120 -1060 L -18 -1030 Z" fill="#d6324a" stroke={GARIS} strokeWidth={3} />
          </g>
        ),
        d: (
          <g>
            <path d="M -660 -380 Q -620 -300 -560 -290 L 560 -290 Q 640 -330 700 -400 Q 640 -60 480 -30 L -480 -30 Q -620 -80 -660 -380 Z" fill={KAYU} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            {[-230, -170, -110].map((y) => <path key={y} d={`M -600 ${y} Q 0 ${y + 30} 640 ${y - 10}`} fill="none" stroke={nada(KAYU, -0.3)} strokeWidth={5} />)}
            <path d="M -560 -290 L 560 -290" stroke={nada(KAYU, 0.2)} strokeWidth={10} />
            <Air lebar={800} t={t} />
          </g>
        ),
      };
    }
    case 'bahtera-nuh':
      // berlayar di atas air bah
      return {
        b: <RumahBahtera t={t} merpati />,
        d: (
          <g transform={`rotate(${Math.sin(t * 1.2) * 1.5})`}>
            <LambungBahtera />
            <Air lebar={820} t={t} />
          </g>
        ),
      };
    case 'bahtera-darat':
      // sudah rampung, bersandar di darat: penyangga kayu & titian tempat hewan naik
      return {
        b: <RumahBahtera t={t} />,
        d: (
          <g>
            {[-420, -200, 20, 240, 440].map((x) => <path key={x} d={`M ${x - 40} 0 L ${x} -60 L ${x + 40} 0`} fill="none" stroke={nada(KAYU_BAHTERA, -0.25)} strokeWidth={14} />)}
            <LambungBahtera pintu />
            <path d="M 120 -112 L 270 -112 L 700 0 L 520 0 Z" fill={nada(KAYU_BAHTERA, 0.1)} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            {[0.2, 0.4, 0.6, 0.8].map((u) => <line key={u} x1={120 + 400 * u} x2={270 + 430 * u} y1={-112 + 112 * u} y2={-112 + 112 * u} stroke={nada(KAYU_BAHTERA, -0.25)} strokeWidth={4} />)}
          </g>
        ),
      };
    case 'bahtera-dibangun':
      return {b: <BahteraDibangun t={t} />};
    case 'pesawat':
      return {
        b: (
          <g>
            <GarisLaju x={-760} y={-380} t={t} gerak={Math.max(gerak, 0.6)} />
            <path d="M -660 -260 L -760 -560 L -650 -560 L -480 -300 Z" fill="#1f5a9a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -40 -200 L -320 -20 L -200 -20 L 120 -180 Z" fill="#c0c6cc" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" opacity={0.85} />
            <path d="M -720 -300 Q -720 -400 -600 -400 L 400 -400 Q 560 -380 600 -240 Q 590 -40 400 -30 L -600 -30 Q -720 -60 -720 -300 Z" fill="#f2f2ee" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            {[-520, -420, -320, -220, -120, -20, 80].map((x) => <rect key={x} x={x} y={-300} width={50} height={60} rx={22} fill={KACA} stroke={GARIS} strokeWidth={3} />)}
            <path d="M 240 -250 L 250 -380 L 420 -380 Q 530 -360 560 -250 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <path d="M 240 -250 L 250 -380 L 420 -380 Q 530 -360 560 -250 Z" fill="#ffffff" opacity={0.18} />
            <path d="M -720 -250 L 580 -250 Q 590 -60 400 -30 L -600 -30 Q -720 -60 -720 -250 Z" fill="#f2f2ee" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -715 -180 L 585 -180" stroke="#1f5a9a" strokeWidth={24} />
            <path d="M -60 -150 L -260 120 L -120 120 L 140 -130 Z" fill="#c0c6cc" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <rect x={-170} y={20} width={160} height={70} rx={34} fill="#9aa3ad" stroke={GARIS} strokeWidth={4} />
          </g>
        ),
      };
    case 'helikopter': {
      const r = Math.sin(t * 40) * 600;
      return {
        b: (
          <g>
            <path d="M -120 -330 L -680 -300 L -680 -250 L -120 -230 Z" fill="#2f7a3a" stroke={GARIS} strokeWidth={G} />
            <circle cx={-690} cy={-300} r={70} fill="#c0c6cc" opacity={0.35} />
            <path d="M -690 -380 L -690 -220" stroke={GARIS} strokeWidth={10} transform={`rotate(${t * 900} -690 -300)`} />
            <ellipse cx={60} cy={-270} rx={250} ry={200} fill="#2f7a3a" stroke={GARIS} strokeWidth={G} />
            <path d="M 30 -230 L 30 -440 Q 220 -450 290 -300 Q 300 -260 290 -230 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
            <rect x={40} y={-500} width={30} height={40} fill="#3a3f48" />
            <path d={`M ${55 - Math.abs(r)} -500 L ${55 + Math.abs(r)} -500`} stroke="#3a3f48" strokeWidth={16} strokeLinecap="round" opacity={0.8} />
            <ellipse cx={55} cy={-500} rx={600} ry={20} fill="#3a3f48" opacity={0.12} />
          </g>
        ),
        d: (
          <g>
            <path d="M 30 -230 L 30 -440 Q 220 -450 290 -300 Q 300 -260 290 -230 Z" fill="#ffffff" opacity={0.16} />
            <path d="M -190 -235 L 305 -235 Q 290 -100 60 -80 Q -150 -90 -190 -235 Z" fill="#2f7a3a" stroke={GARIS} strokeWidth={G} />
            <path d="M -160 -60 L -120 -20 M 220 -60 L 180 -20 M -220 -10 L 300 -10" stroke={GARIS} strokeWidth={12} strokeLinecap="round" />
          </g>
        ),
      };
    }
    case 'balon-udara': {
      const warna = ['#d6324a', '#f2c14e', '#2f7ab0', '#2f8a5a', '#f2f2ee', '#d6324a'];
      return {
        b: (
          <g>
            {warna.map((w, i) => (
              <path key={i} d={`M 0 -380 C ${-360 + i * 120} -500 ${-360 + i * 120} -1100 0 -1180 C ${-240 + i * 120} -1100 ${-240 + i * 120} -500 0 -380 Z`} fill={w} stroke={GARIS} strokeWidth={4} />
            ))}
            <path d="M -330 -760 C -330 -1180 330 -1180 330 -760 C 330 -560 120 -420 0 -380 C -120 -420 -330 -560 -330 -760 Z" fill="none" stroke={GARIS} strokeWidth={G} />
            <path d="M -110 -170 L -60 -400 M 110 -170 L 60 -400" stroke={GARIS} strokeWidth={4} />
            <path d="M -40 -330 L 40 -330 L 30 -390 L -30 -390 Z" fill="#ff9d3b" opacity={0.8 + Math.sin(t * 12) * 0.2} />
          </g>
        ),
        d: (
          <g>
            <path d="M -140 -180 L 140 -180 L 120 0 L -120 0 Z" fill="#c99a52" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            {[-130, -90, -50].map((y) => <path key={y} d={`M -132 ${y} L 132 ${y}`} stroke={nada('#c99a52', -0.3)} strokeWidth={4} />)}
          </g>
        ),
      };
    }
    case 'roket':
      return {
        b: (
          <g>
            <path d={`M -110 -60 Q 0 ${120 + Math.sin(t * 30) * 30} 110 -60 Z`} fill="#ff9d3b" opacity={0.9} />
            <path d={`M -60 -60 Q 0 ${40 + Math.sin(t * 25) * 20} 60 -60 Z`} fill="#fff3b0" />
            <circle cx={0} cy={-600} r={120} fill="#1a2550" />
          </g>
        ),
        d: (
          <g>
            <path fillRule="evenodd" d="M -160 -100 L -160 -1100 Q -160 -1300 0 -1420 Q 160 -1300 160 -1100 L 160 -100 Z M 0 -720 A 110 110 0 1 0 0 -500 A 110 110 0 1 0 0 -720 Z" fill="#f2f2ee" stroke={GARIS} strokeWidth={G} />
            <circle cx={0} cy={-610} r={112} fill="none" stroke="#9aa3ad" strokeWidth={16} />
            <path d="M -160 -1100 Q 0 -1180 160 -1100 Q 160 -1300 0 -1420 Q -160 -1300 -160 -1100 Z" fill="#d6324a" stroke={GARIS} strokeWidth={G} />
            <path d="M -160 -340 L -300 -60 L -160 -100 Z M 160 -340 L 300 -60 L 160 -100 Z" fill="#d6324a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <Tulisan x={0} y={-860} teks="RI" ukuran={80} warna="#d6324a" />
          </g>
        ),
      };
    case 'kuda':
      return {b: <Kuda t={t} gerak={gerak} />};
    case 'kuda-bersayap':
      return {b: <Kuda t={t} gerak={gerak} warna="#f4f4f8" surai="#c8d8ff" sayap />};
    case 'gajah':
      return {b: <Gajah t={t} gerak={gerak} />};
    case 'unta':
      return {b: <Unta t={t} gerak={gerak} />};
    case 'kerbau':
      return {b: <Kerbau t={t} gerak={gerak} />};
    case 'karpet-terbang': {
      const g = (x: number) => Math.sin(t * 4 + x / 80) * 14;
      const atas = Array.from({length: 9}).map((_, i) => {
        const x = -300 + i * 75;
        return `${i ? 'L' : 'M'} ${x} ${-70 + g(x)}`;
      });
      const bawah = Array.from({length: 9}).map((_, i) => {
        const x = 300 - i * 75;
        return `L ${x} ${-40 + g(x)}`;
      });
      return {
        b: (
          <g>
            <path d={`${atas.join(' ')} ${bawah.join(' ')} Z`} fill="#8a1f3d" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d={atas.join(' ').replace(/M (-?\d+) (-?[\d.]+)/, (_m, x, y) => `M ${x} ${Number(y) + 8}`)} fill="none" stroke="#f2c14e" strokeWidth={6} />
            {[-300, 300].map((x) => [0, 1, 2].map((i) => <line key={`${x}${i}`} x1={x} y1={-60 + i * 12 + g(x)} x2={x + Math.sign(x) * 30} y2={-50 + i * 14 + g(x)} stroke="#f2c14e" strokeWidth={5} />))}
          </g>
        ),
      };
    }
    case 'awan-terbang': {
      const awan = (op: number) => (
        <g opacity={op}>
          {[[-200, -60, 90], [-90, -110, 110], [40, -120, 120], [170, -80, 100], [250, -40, 70], [-280, -20, 60], [0, -30, 110]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y + Math.sin(t * 2 + i) * 6} r={r} fill={i % 2 ? '#ffffff' : '#f0f6ff'} stroke={GARIS} strokeWidth={4} />
          ))}
        </g>
      );
      return {b: awan(1), d: <g transform="translate(0 30) scale(0.95 0.7)">{awan(0.95)}</g>};
    }
    case 'sapu-terbang':
      return {
        b: (
          <g>
            <rect x={-200} y={-172} width={470} height={18} rx={9} fill="#8a5a32" stroke={GARIS} strokeWidth={4} transform={`rotate(-4 0 -160)`} />
            <path d={`M -190 -175 L -380 ${-230 + Math.sin(t * 6) * 10} L -400 ${-110 + Math.sin(t * 6 + 1) * 10} L -190 -150 Z`} fill="#d9b46a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <rect x={-210} y={-186} width={30} height={44} fill="#c0392b" stroke={GARIS} strokeWidth={3} />
            {[0, 1, 2].map((i) => <circle key={i} cx={-420 - ((t * 200 + i * 80) % 240)} cy={-170 + Math.sin(t * 5 + i) * 30} r={8} fill="#fff8c0" opacity={0.8} />)}
          </g>
        ),
      };
    case 'naga': {
      const k = Math.sin(t * 3) * 30;
      const w = '#2f8a5a';
      const sayap = (dx: number, op: number) => (
        <path d={`M ${dx} -280 Q ${dx - 120} ${-560 - k} ${dx - 360} ${-620 - k} Q ${dx - 260} -480 ${dx - 300} -400 Q ${dx - 200} -420 ${dx - 220} -340 Q ${dx - 120} -360 ${dx - 100} -270 Z`} fill={nada(w, -0.15)} opacity={op} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
      );
      return {
        b: (
          <g>
            {sayap(40, 0.85)}
            <path d={`M -700 ${-100 + k * 0.6} Q -520 ${-60 - k} -380 -170 Q -200 -290 0 -260 Q 180 -240 260 -330 Q 300 -400 360 -420 L 380 -330 Q 300 -300 240 -200 Q 160 -150 0 -150 Q -200 -150 -340 -90 Q -480 ${-10 - k} -700 ${-100 + k * 0.6} Z`} fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            {[-500, -400, -300, -180, -60, 60, 180].map((x, i) => <path key={x} d={`M ${x} ${-200 - (i > 2 ? 60 : 30 - i * 10)} l 30 -50 l 20 48 Z`} fill="#d6324a" stroke={GARIS} strokeWidth={3} />)}
            <path d="M 330 -440 Q 470 -470 520 -400 Q 520 -350 440 -340 L 360 -330 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M 360 -430 L 330 -520 L 400 -450 Z M 400 -440 L 410 -530 L 440 -450 Z" fill="#f2c14e" stroke={GARIS} strokeWidth={3} />
            <circle cx={450} cy={-410} r={10} fill="#ffe066" stroke={GARIS} strokeWidth={2} />
            <path d={`M 520 -380 Q 560 ${-370 + k * 0.3} 620 -400 M 500 -360 Q 560 ${-330 - k * 0.3} 600 -340`} fill="none" stroke="#f2c14e" strokeWidth={5} />
            <path d="M -120 -150 L -150 -60 L -100 -60 M 140 -180 L 120 -90 L 170 -90" fill="none" stroke={GARIS} strokeWidth={14} strokeLinecap="round" />
          </g>
        ),
        d: sayap(0, 1),
      };
    }
    case 'garuda': {
      const k = Math.sin(t * 3.5) * 40;
      const w = '#c98a2a';
      const sayap = (dx: number, op: number) => (
        <path d={`M ${dx} -250 Q ${dx - 100} ${-520 - k} ${dx - 420} ${-640 - k} Q ${dx - 330} -540 ${dx - 380} -480 Q ${dx - 270} -480 ${dx - 300} -400 Q ${dx - 190} -410 ${dx - 200} -330 Q ${dx - 110} -330 ${dx - 90} -250 Z`} fill={nada(w, op < 1 ? -0.15 : 0.05)} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" opacity={op} />
      );
      return {
        b: (
          <g>
            {sayap(60, 0.9)}
            <path d="M -260 -220 L -440 -300 L -420 -200 L -460 -140 L -260 -160 Z" fill="#d6324a" stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <ellipse cx={0} cy={-190} rx={260} ry={90} fill={w} stroke={GARIS} strokeWidth={G} />
            <path d="M 200 -230 Q 260 -340 330 -340 Q 400 -330 400 -280 L 460 -260 L 390 -240 Q 330 -200 240 -170 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M 400 -282 L 470 -262 L 400 -246 Z" fill="#f2c14e" stroke={GARIS} strokeWidth={3} />
            <circle cx={350} cy={-300} r={9} fill="#1a1a1a" />
            <path d="M 300 -340 L 290 -400 L 330 -345 Z" fill="#d6324a" stroke={GARIS} strokeWidth={3} />
            <path d="M -60 -110 L -80 -20 M 80 -110 L 70 -20" stroke="#e0a020" strokeWidth={14} strokeLinecap="round" />
          </g>
        ),
        d: sayap(0, 1),
      };
    }
    case 'kereta-kencana':
    case 'kereta-labu': {
      const labu = id === 'kereta-labu';
      const w = labu ? '#e07a2a' : '#e0b245';
      return {
        b: (
          <g>
            <g transform="translate(400 0) scale(0.78)">
              <Kuda t={t} gerak={gerak} warna={labu ? '#f4f4f8' : '#2a2a2e'} surai={labu ? '#c8d8ff' : '#1a1a1a'} />
            </g>
            <path d="M 60 -250 L 500 -330" stroke={w} strokeWidth={14} />
            {labu ? (
              <path d="M -120 -680 C -440 -680 -420 -160 -120 -150 C 180 -160 200 -680 -120 -680 Z" fill={w} stroke={GARIS} strokeWidth={G} />
            ) : (
              <path d="M -360 -160 L -380 -560 Q -120 -720 120 -560 L 100 -160 Z" fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            )}
            {labu ? [-260, -190, -50, 20].map((x) => <path key={x} d={`M -120 -670 Q ${x} -420 -120 -160`} fill="none" stroke={nada(w, -0.25)} strokeWidth={6} />) : null}
            <path d="M -120 -700 L -100 -760 L -80 -700" fill={labu ? '#2f8a5a' : '#f2c14e'} stroke={GARIS} strokeWidth={4} />
            <path d="M -270 -360 Q -280 -560 -120 -570 Q 40 -560 30 -360 Z" fill={KACA} stroke={GARIS} strokeWidth={4} />
          </g>
        ),
        d: (
          <g>
            <path d="M -270 -360 Q -280 -560 -120 -570 Q 40 -560 30 -360 Z" fill="#ffffff" opacity={0.14} />
            <path d={labu ? 'M -360 -370 L 120 -370 Q 110 -170 -120 -150 Q -350 -170 -360 -370 Z' : 'M -372 -370 L 110 -370 L 100 -160 L -362 -160 Z'} fill={w} stroke={GARIS} strokeWidth={G} strokeLinejoin="round" />
            <path d="M -330 -300 Q -120 -250 90 -300" fill="none" stroke={labu ? '#2f8a5a' : '#c0392b'} strokeWidth={10} />
            <circle cx={-120} cy={-260} r={30} fill={labu ? '#f2c14e' : '#c0392b'} stroke={GARIS} strokeWidth={4} />
            <RodaKayu x={-300} r={120} t={t} gerak={gerak} warna={labu ? '#2f8a5a' : '#e0b245'} />
            <RodaKayu x={50} r={100} t={t} gerak={gerak} warna={labu ? '#2f8a5a' : '#e0b245'} />
          </g>
        ),
      };
    }
    default:
      return {b: null};
  }
}

export const Kendaraan: React.FC<{id: string; t: number; lapis?: LapisKendaraan; gerak?: number}> = ({id, t, lapis = 'semua', gerak = 0}) => {
  const g = gambar(id, t, gerak);
  if (lapis === 'belakang') return <g>{g.b}</g>;
  if (lapis === 'depan') return <g>{g.d}</g>;
  return (
    <g>
      {g.b}
      {g.d}
    </g>
  );
};
