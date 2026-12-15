// Karakter SVG bersendi: kepala, mata, alis, mulut, lengan (2 ruas), kaki (2 ruas) terpisah
// sehingga bisa digerakkan per frame. Semua digambar sebagai kode (gratis, tanpa layanan gambar).
import React from 'react';
import type {Aksi, DesainKarakter, Ekspresi} from '../../shared/tipe';
import {GARIS, nada, alfa} from '../warna';
import {hitungPose, type Lengan, type Kaki, type CaraDuduk} from './pose';
import {Senjata} from '../efek/Senjata';

const RAD = Math.PI / 180;
const arah = (deg: number): [number, number] => [Math.sin(deg * RAD), Math.cos(deg * RAD)];

export interface PropsKarakter {
  desain: DesainKarakter;
  ekspresi: Ekspresi;
  aksi: Aksi;
  t: number; // detik sejak adegan mulai
  mulut: number; // 0..1 bukaan mulut (lip-sync)
  memegangPedang?: boolean;
  /** id senjata yang digenggam ('pedang' / senjata adat); diutamakan dari memegangPedang */
  senjata?: string;
  garis?: number;
  seed?: number;
  duduk?: CaraDuduk;
}

// ───────── Anggota tubuh (lengan / kaki) ─────────
function Ruas({x, y, sudut1, p1, sudut2, p2, lebar, warna1, warna2, ujung, g}: {
  x: number; y: number; sudut1: number; p1: number; sudut2: number; p2: number; lebar: number; warna1: string; warna2: string; ujung: React.ReactNode; g: number;
}) {
  const [dx1, dy1] = arah(sudut1);
  const x1 = x + dx1 * p1;
  const y1 = y + dy1 * p1;
  const [dx2, dy2] = arah(sudut1 + sudut2);
  const x2 = x1 + dx2 * p2;
  const y2 = y1 + dy2 * p2;
  return (
    <g>
      <line x1={x} y1={y} x2={x1} y2={y1} stroke={GARIS} strokeWidth={lebar + g * 2} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={GARIS} strokeWidth={lebar * 0.92 + g * 2} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x1} y2={y1} stroke={warna1} strokeWidth={lebar} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={warna2} strokeWidth={lebar * 0.92} strokeLinecap="round" />
      <g transform={`translate(${x2} ${y2}) rotate(${-(sudut1 + sudut2)})`}>{ujung}</g>
    </g>
  );
}

function LenganSvg({x, y, l, d, g, pedang, t}: {x: number; y: number; l: Lengan; d: DesainKarakter; g: number; pedang?: string; t: number}) {
  const tangan = (
    <g>
      {pedang ? <Senjata id={pedang} t={t} /> : null}
      <circle cx={0} cy={6} r={17} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
    </g>
  );
  return <Ruas x={x} y={y} sudut1={l.bahu} p1={74} sudut2={l.siku} p2={66} lebar={30} warna1={d.baju} warna2={d.kulit} ujung={tangan} g={g} />;
}

function KakiSvg({x, y, k, d, g}: {x: number; y: number; k: Kaki; d: DesainKarakter; g: number}) {
  const sepatu = <ellipse cx={10} cy={6} rx={26} ry={13} fill={d.sepatu} stroke={GARIS} strokeWidth={g} />;
  return <Ruas x={x} y={y} sudut1={k.paha} p1={78} sudut2={k.lutut} p2={72} lebar={36} warna1={d.celana} warna2={d.celana} ujung={sepatu} g={g} />;
}

// ───────── Wajah ─────────
const ALIS: Record<Ekspresi, [number, number]> = {
  netral: [0, 0],
  senang: [-3, -5],
  sedih: [-11, 4],
  marah: [9, -8],
  terkejut: [-15, -13],
  takut: [-13, 0],
  tekad: [6, -4],
  licik: [5, -3],
  sakit: [-9, 5],
};

function Mata({cx, cy, ry, kedip, pupil, warna, ekspresi}: {cx: number; cy: number; ry: number; kedip: number; pupil: number; warna: string; ekspresi: Ekspresi}) {
  const tinggi = Math.max(1.5, ry * kedip);
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={15} ry={tinggi} fill="#ffffff" stroke={GARIS} strokeWidth={3.5} />
      {kedip > 0.25 ? (
        <g>
          <circle cx={cx + 4} cy={cy + 2} r={pupil} fill={warna} />
          <circle cx={cx + 4} cy={cy + 2} r={pupil * 0.55} fill="#111" />
          <circle cx={cx + 1} cy={cy - 3} r={3} fill="#fff" />
        </g>
      ) : null}
      {ekspresi === 'marah' || ekspresi === 'licik' ? (
        <path d={`M ${cx - 17} ${cy - ry * 0.35} L ${cx + 17} ${cy - ry * 0.1}`} stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
      ) : null}
      {ekspresi === 'sedih' || ekspresi === 'sakit' ? (
        <path d={`M ${cx - 17} ${cy - ry * 0.25} L ${cx + 17} ${cy - ry * 0.45}`} stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
      ) : null}
    </g>
  );
}

function Mulut({ekspresi, m}: {ekspresi: Ekspresi; m: number}) {
  const terbuka = m > 0.06 || ekspresi === 'terkejut';
  if (terbuka) {
    const h = ekspresi === 'terkejut' ? 14 + 18 * Math.max(m, 0.4) : 5 + 26 * m;
    const w = ekspresi === 'terkejut' ? 10 + 4 * m : ekspresi === 'senang' ? 19 : ekspresi === 'marah' ? 18 : 15;
    const sudut = ekspresi === 'senang' ? -5 : ekspresi === 'sedih' || ekspresi === 'takut' ? 5 : 0;
    const d = `M ${-w} ${sudut} Q 0 ${-4} ${w} ${sudut} Q ${w * 0.8} ${h} 0 ${h + 2} Q ${-w * 0.8} ${h} ${-w} ${sudut} Z`;
    return (
      <g>
        <path d={d} fill="#5b1820" stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
        {h > 12 ? <ellipse cx={0} cy={h - 3} rx={w * 0.5} ry={h * 0.22} fill="#e2566a" /> : null}
        {h > 10 && ekspresi !== 'terkejut' ? <path d={`M ${-w * 0.7} 1 Q 0 -1 ${w * 0.7} 1 L ${w * 0.6} 5 Q 0 3 ${-w * 0.6} 5 Z`} fill="#fff" /> : null}
      </g>
    );
  }
  const jalur: Record<Ekspresi, string> = {
    netral: 'M -12 0 Q 0 4 12 0',
    senang: 'M -18 -3 Q 0 15 18 -3',
    sedih: 'M -14 7 Q 0 -6 14 7',
    marah: 'M -15 5 Q 0 -1 15 3',
    terkejut: '',
    takut: 'M -15 3 q 4 -5 7.5 0 t 7.5 0 t 7.5 0 t 7.5 0',
    tekad: 'M -14 2 Q 0 4 14 -1',
    licik: 'M -14 4 Q 4 8 17 -7',
    sakit: 'M -15 5 L -7 0 L 1 5 L 9 0 L 16 5',
  };
  return <path d={jalur[ekspresi]} fill="none" stroke={GARIS} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
}

function RambutBelakang({d}: {d: DesainKarakter}) {
  const g = 4.5;
  if (d.gayaRambut === 'panjang')
    return <path d="M -88 -20 C -110 60 -100 150 -70 190 L 60 190 C 90 150 96 60 84 -20 Z" fill={d.rambut} stroke={GARIS} strokeWidth={g} />;
  if (d.gayaRambut === 'sanggul')
    return (
      <g>
        <circle cx={-72} cy={-58} r={40} fill={d.rambut} stroke={GARIS} strokeWidth={g} />
        <path d="M -100 -70 Q -72 -96 -44 -70" fill="none" stroke={nada(d.rambut, 0.2)} strokeWidth={5} />
        {d.kalung ? <circle cx={-46} cy={-92} r={8} fill={d.kalung} stroke={GARIS} strokeWidth={3} /> : null}
      </g>
    );
  if (d.gayaRambut === 'kepang')
    return (
      <g>
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={-78 - i * 2} cy={40 + i * 34} rx={20 - i * 1.5} ry={22} fill={d.rambut} stroke={GARIS} strokeWidth={g} />
        ))}
      </g>
    );
  return null;
}

function RambutDepan({d, t}: {d: DesainKarakter; t: number}) {
  const g = 4.5;
  const r = d.rambut;
  const sorot = nada(r, 0.18);
  switch (d.gayaRambut) {
    case 'acak':
      return (
        <g>
          <path
            d="M -94 12 L -112 -40 L -84 -52 L -104 -98 L -58 -86 L -54 -134 L -14 -104 L 10 -142 L 34 -102 L 74 -124 L 70 -80 L 108 -76 L 92 -34 L 104 -6 L 70 -30 L 56 -10 L 40 -38 L 18 -14 L 4 -42 L -18 -18 L -34 -44 L -58 -18 L -70 -36 Z"
            fill={r}
            stroke={GARIS}
            strokeWidth={g}
            strokeLinejoin="round"
          />
          <path d="M -40 -96 L -20 -70 M 20 -110 L 30 -80" stroke={sorot} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case 'ikat':
      return (
        <g>
          <circle cx={-14} cy={-108} r={30} fill={r} stroke={GARIS} strokeWidth={g} />
          <path d="M -94 6 C -104 -96 96 -124 98 -4 C 66 -44 20 -56 -12 -52 C -46 -48 -76 -28 -94 6 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <rect x={-30} y={-90} width={32} height={10} rx={4} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'pendek':
      return (
        <path d="M -94 14 C -106 -92 96 -122 98 -6 C 76 -50 36 -62 2 -58 C -36 -54 -72 -34 -94 14 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      );
    case 'panjang':
    case 'kepang':
    case 'sanggul':
      return (
        <path d="M -96 30 C -110 -100 100 -128 100 0 C 80 -36 40 -60 0 -46 C -30 -36 -60 -20 -76 20 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      );
    case 'botak':
    default:
      return <ellipse cx={-20} cy={-60} rx={26} ry={12} fill="#ffffff" opacity={0.25} transform="rotate(-20)" />;
  }
}

/** Tutup kepala yang menutupi rambut bagian atas (rambut depan cukup digambar di sisi). */
const tutupRapat = (d: DesainKarakter) => ['blangkon', 'peci', 'sorban', 'helm', 'kerudung'].includes(d.tutupKepala ?? 'tidak');

function RambutSamping({d}: {d: DesainKarakter}) {
  if (d.gayaRambut === 'botak' || d.tutupKepala === 'kerudung') return null;
  return <path d="M -92 6 Q -98 -30 -84 -50 L -70 -30 Q -80 -10 -80 16 Z" fill={d.rambut} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />;
}

function TutupKepalaSvg({d, g}: {d: DesainKarakter; g: number}) {
  const jenis = d.tutupKepala ?? 'tidak';
  const emas = '#f2c14e';
  switch (jenis) {
    case 'mahkota': {
      const c = d.warnaTutup ?? emas;
      return (
        <g>
          <path d="M -72 -62 L -84 -150 L -44 -110 L -14 -170 L 16 -112 L 50 -168 L 70 -108 L 96 -146 L 82 -58 Q 6 -82 -72 -62 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -74 -76 Q 6 -98 84 -72" fill="none" stroke={nada(c, -0.25)} strokeWidth={8} />
          <circle cx={6} cy={-100} r={11} fill="#d6324a" stroke={GARIS} strokeWidth={3} />
          <circle cx={-46} cy={-92} r={7} fill="#3fa7d6" stroke={GARIS} strokeWidth={3} />
          <circle cx={58} cy={-90} r={7} fill="#3fa7d6" stroke={GARIS} strokeWidth={3} />
          <circle cx={-14} cy={-170} r={6} fill={nada(c, 0.4)} stroke={GARIS} strokeWidth={2} />
          <circle cx={50} cy={-168} r={6} fill={nada(c, 0.4)} stroke={GARIS} strokeWidth={2} />
        </g>
      );
    }
    case 'blangkon': {
      const c = d.warnaTutup ?? '#4a2f22';
      return (
        <g>
          <circle cx={-92} cy={-30} r={26} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -96 -8 C -104 -112 100 -128 100 -10 Q 4 -46 -96 -8 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -70 -60 Q 4 -96 80 -54 M -60 -34 Q 4 -62 74 -30" fill="none" stroke={nada(c, 0.35)} strokeWidth={5} strokeDasharray="10 8" />
        </g>
      );
    }
    case 'peci': {
      const c = d.warnaTutup ?? '#1c1c22';
      return (
        <g>
          <path d="M -78 -46 L -70 -122 Q 8 -140 86 -120 L 90 -44 Q 6 -62 -78 -46 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -74 -110 Q 8 -126 88 -108" fill="none" stroke={nada(c, 0.25)} strokeWidth={4} />
        </g>
      );
    }
    case 'sorban': {
      const c = d.warnaTutup ?? '#f3efe4';
      return (
        <g>
          <ellipse cx={6} cy={-92} rx={104} ry={66} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -90 -70 Q 6 -150 100 -90 M -80 -48 Q 10 -118 98 -60" fill="none" stroke={nada(c, -0.15)} strokeWidth={6} />
          <path d="M -96 -60 Q 6 -40 104 -64 L 100 -40 Q 6 -20 -94 -36 Z" fill={nada(c, -0.06)} stroke={GARIS} strokeWidth={g} />
        </g>
      );
    }
    case 'helm': {
      const c = d.warnaTutup ?? '#9aa3ad';
      return (
        <g>
          <path d="M -98 -18 C -104 -130 104 -140 102 -16 L 108 -6 L -104 -6 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -60 -96 Q 4 -128 70 -96" fill="none" stroke={nada(c, 0.4)} strokeWidth={6} />
          <path d="M 4 -128 Q -30 -190 -86 -176 Q -40 -160 -10 -124 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <rect x={-6} y={-132} width={20} height={20} rx={4} fill={emas} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    }
    case 'caping': {
      const c = d.warnaTutup ?? '#d9b46a';
      return (
        <g>
          <path d="M -190 -52 L 6 -176 L 200 -52 Q 6 -30 -190 -52 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[-120, -60, 0, 60, 120].map((x) => (
            <line key={x} x1={6} y1={-170} x2={x + 6} y2={-48} stroke={nada(c, -0.2)} strokeWidth={3} />
          ))}
        </g>
      );
    }
    case 'kerudung': {
      const c = d.warnaTutup ?? d.bajuAksen;
      return (
        <path d="M -100 40 C -120 -120 116 -130 104 30 Q 92 -60 6 -70 Q -84 -64 -100 40 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      );
    }
    default:
      return null;
  }
}

function Kepala({d, ekspresi, mulut, kedip, g, t}: {d: DesainKarakter; ekspresi: Ekspresi; mulut: number; kedip: number; g: number; t: number}) {
  const [ai, ao] = ALIS[ekspresi];
  const ryMata = ekspresi === 'terkejut' || ekspresi === 'takut' ? 22 : ekspresi === 'marah' || ekspresi === 'licik' ? 16 : 19;
  const pupil = ekspresi === 'terkejut' || ekspresi === 'takut' ? 7 : 9;
  const warnaAlis = d.gayaRambut === 'botak' ? '#e8e8e8' : nada(d.rambut, -0.2);
  const tebalAlis = d.gayaRambut === 'botak' ? 10 : 7;
  const kibar = Math.sin(t * 6) * 8;
  return (
    <g>
      {d.tutupKepala === 'kerudung' ? (
        <path d="M -104 -20 Q -130 120 -90 200 L 100 200 Q 128 120 104 -20 Z" fill={nada(d.warnaTutup ?? d.bajuAksen, -0.1)} stroke={GARIS} strokeWidth={g} />
      ) : (
        <RambutBelakang d={d} />
      )}
      {/* telinga (sisi belakang) */}
      <ellipse cx={-84} cy={8} rx={14} ry={20} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      <circle cx={0} cy={0} r={90} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      {/* bayangan rahang */}
      <path d="M -80 30 Q -40 92 30 88 Q -30 76 -80 30 Z" fill={nada(d.kulit, -0.12)} opacity={0.6} />
      {ekspresi === 'senang' || ekspresi === 'sakit' ? (
        <g opacity={0.45}>
          <ellipse cx={-36} cy={36} rx={14} ry={8} fill="#ff6b81" />
          <ellipse cx={62} cy={36} rx={12} ry={8} fill="#ff6b81" />
        </g>
      ) : null}
      {ekspresi === 'takut' || ekspresi === 'sakit' ? <path d="M 70 -40 q 6 12 0 18 q -6 -6 0 -18 Z" fill="#9fd8ff" stroke={GARIS} strokeWidth={2} /> : null}
      <Mata cx={-14} cy={4} ry={ryMata} kedip={kedip} pupil={pupil} warna={d.mata} ekspresi={ekspresi} />
      <Mata cx={46} cy={4} ry={ryMata} kedip={kedip} pupil={pupil} warna={d.mata} ekspresi={ekspresi} />
      {/* alis: titik dalam & luar */}
      <path d={`M ${-34} ${-26 + ao} L ${0} ${-28 + ai}`} stroke={warnaAlis} strokeWidth={tebalAlis} strokeLinecap="round" />
      <path d={`M ${32} ${-28 + (ekspresi === 'licik' ? -10 : ai)} L ${64} ${-26 + (ekspresi === 'licik' ? -14 : ao)}`} stroke={warnaAlis} strokeWidth={tebalAlis} strokeLinecap="round" />
      {/* hidung */}
      <path d="M 24 18 Q 30 30 20 32" fill="none" stroke={nada(d.kulit, -0.35)} strokeWidth={4} strokeLinecap="round" />
      {d.topeng ? (
        <g>
          <path d={`M -88 22 Q 16 ${40 + mulut * 8} 92 18 L 86 70 Q 10 ${100 + mulut * 10} -70 66 Z`} fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d={`M -86 40 q -30 ${10 + kibar} -50 ${40 + kibar}`} stroke={d.bajuAksen} strokeWidth={14} strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <g transform="translate(16 52)">
          <Mulut ekspresi={ekspresi} m={mulut} />
        </g>
      )}
      {d.jenggot === 'panjang' ? (
        <g>
          <path d={`M -62 40 Q -40 ${150 + Math.sin(t * 2) * 6} 14 ${176 + Math.sin(t * 2) * 8} Q 64 140 78 38 Q 50 ${74 + mulut * 18} 14 ${70 + mulut * 18} Q -30 ${74 + mulut * 18} -62 40 Z`} fill="#f1f1ee" stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -20 46 Q 16 34 54 46 Q 60 58 40 56 Q 16 46 -6 58 Q -26 58 -20 46 Z" fill="#ffffff" stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
      {d.jenggot === 'tipis' ? <path d="M -50 60 Q 16 110 80 56" fill="none" stroke={nada(d.rambut, -0.1)} strokeWidth={10} strokeLinecap="round" opacity={0.85} /> : null}
      {tutupRapat(d) ? <RambutSamping d={d} /> : <RambutDepan d={d} t={t} />}
      <TutupKepalaSvg d={d} g={g} />
      {d.ikatKepala && !tutupRapat(d) ? (
        <g>
          <path d="M -90 -46 Q 6 -80 94 -50 L 92 -34 Q 6 -62 -90 -30 Z" fill={d.ikatKepala} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d={`M -88 -40 Q -130 ${-32 + kibar} -160 ${-12 + kibar * 1.5}`} stroke={d.ikatKepala} strokeWidth={12} fill="none" strokeLinecap="round" />
          <path d={`M -88 -36 Q -126 ${-12 + kibar} -150 ${14 + kibar}`} stroke={nada(d.ikatKepala, -0.15)} strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

// ───────── Jubah / kain panjang (menutupi kaki bagian atas) ─────────
function Bawahan({d, g, t, gerak, duduk}: {d: DesainKarakter; g: number; t: number; gerak: number; duduk?: boolean}) {
  if (d.pakaian !== 'jubah' && d.pakaian !== 'kain') return null;
  const ayun = Math.sin(t * 6) * 10 * gerak;
  const warna = d.pakaian === 'jubah' ? d.baju : d.celana;
  const panjang = d.pakaian === 'jubah' ? 128 : 118;
  if (duduk) {
    // kain menutup pangkuan lalu jatuh di depan lutut
    return (
      <g>
        <path d="M -74 -12 L 76 -26 Q 122 -22 124 12 L 120 72 Q 70 84 30 66 L -20 40 Z" fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        {d.pakaian === 'kain' ? [6, 34, 60].map((y) => <path key={y} d={`M ${-40 + y * 0.8} ${y - 16} Q 60 ${y - 6} 120 ${y - 8}`} fill="none" stroke={d.bajuAksen} strokeWidth={5} strokeDasharray="14 8" />) : null}
      </g>
    );
  }
  return (
    <g>
      <path d={`M -74 -10 L ${-92 + ayun} ${panjang} Q 0 ${panjang + 12} ${92 + ayun} ${panjang} L 74 -10 Z`} fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      {d.pakaian === 'kain'
        ? [24, 56, 88].map((y) => <path key={y} d={`M ${-80 + ayun * (y / 128)} ${y} Q 0 ${y + 8} ${80 + ayun * (y / 128)} ${y}`} fill="none" stroke={d.bajuAksen} strokeWidth={5} strokeDasharray="14 8" />)
        : <path d={`M 0 -10 L ${ayun * 0.5} ${panjang + 6}`} stroke={nada(warna, -0.25)} strokeWidth={5} />}
    </g>
  );
}

// ───────── Jubah kebesaran (raja/pangeran/ratu) ─────────
function JubahBesar({warna, tepi, g, t, duduk, gerak}: {warna: string; tepi: string; g: number; t: number; duduk: boolean; gerak: number}) {
  const ayun = Math.sin(t * 2.2) * 8 + Math.sin(t * 6) * 10 * gerak;
  const bawah = duduk ? 70 : 142;
  const belakang = duduk ? -150 : -128;
  return (
    <g>
      <path
        d={`M 44 -182 C -10 -196 -64 -186 -78 -150 Q -100 -40 ${belakang + ayun} ${bawah} Q -60 ${bawah + 18} 18 ${bawah - 6} Q 30 -20 44 -182 Z`}
        fill={warna}
        stroke={GARIS}
        strokeWidth={g}
        strokeLinejoin="round"
      />
      <path d={`M -78 -150 Q -100 -40 ${belakang + ayun} ${bawah}`} fill="none" stroke={nada(warna, 0.18)} strokeWidth={8} opacity={0.6} />
      <path d={`M ${belakang + ayun + 6} ${bawah - 2} Q -60 ${bawah + 14} 16 ${bawah - 10}`} fill="none" stroke={tepi} strokeWidth={9} strokeLinecap="round" />
      {/* kerah tegak berbordir */}
      <path d="M -60 -176 Q -40 -206 0 -200 Q 40 -206 60 -176" fill="none" stroke={tepi} strokeWidth={10} strokeLinecap="round" />
    </g>
  );
}

// ───────── Badan ─────────
function Badan({d, g, napas}: {d: DesainKarakter; g: number; napas: number}) {
  return (
    <g transform={`scale(1 ${napas})`}>
      <rect x={-15} y={-196} width={30} height={30} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      <path d="M -54 -172 Q -70 -90 -76 14 L 76 14 Q 70 -90 54 -172 Q 0 -190 -54 -172 Z" fill={d.baju} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      <path d="M -54 -172 Q -70 -90 -76 14 L -30 14 Q -40 -90 -30 -178 Z" fill="#000" opacity={0.12} />
      <path d="M -24 -178 L 0 -126 L 24 -178 Z" fill={d.kulit} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M -30 -180 L 0 -116 L 30 -180" fill="none" stroke={d.bajuAksen} strokeWidth={10} strokeLinejoin="round" />
      <path d="M 0 -116 L 0 -70" stroke={d.bajuAksen} strokeWidth={6} />
      <rect x={-70} y={-84} width={140} height={22} rx={8} fill={d.sabuk} stroke={GARIS} strokeWidth={g} />
      <path d="M 26 -64 L 18 -26 L 34 -30 L 38 -64 Z" fill={d.sabuk} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      {d.pakaian === 'zirah' ? (
        <g>
          <path d="M -58 -170 Q -66 -120 -62 -88 L 62 -88 Q 66 -120 58 -170 Q 0 -150 -58 -170 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[-150, -126, -104].map((y) => (
            <path key={y} d={`M -56 ${y} Q 0 ${y + 10} 56 ${y}`} fill="none" stroke={nada(d.bajuAksen, -0.3)} strokeWidth={4} />
          ))}
          <ellipse cx={-58} cy={-166} rx={30} ry={20} fill={nada(d.bajuAksen, 0.15)} stroke={GARIS} strokeWidth={g} />
          <ellipse cx={58} cy={-166} rx={30} ry={20} fill={nada(d.bajuAksen, 0.15)} stroke={GARIS} strokeWidth={g} />
        </g>
      ) : null}
      {d.selendang ? (
        <path d="M -50 -176 L -34 -180 L 70 -70 L 60 -20 L 44 -24 L 52 -70 Z" fill={d.selendang} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      ) : null}
      {d.kalung ? (
        <g>
          <path d="M -30 -176 Q 0 -120 30 -176" fill="none" stroke={d.kalung} strokeWidth={8} strokeLinecap="round" />
          <circle cx={0} cy={-136} r={9} fill={d.kalung} stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
      {d.tambalan ? (
        <g>
          <rect x={-46} y={-140} width={30} height={26} fill={nada(d.baju, 0.25)} stroke={GARIS} strokeWidth={3} transform="rotate(-8 -31 -127)" />
          <path d="M -44 -136 l 26 -4 M -42 -122 l 26 -4" stroke={GARIS} strokeWidth={2} strokeDasharray="4 4" />
          <rect x={28} y={-40} width={26} height={22} fill={nada(d.baju, -0.2)} stroke={GARIS} strokeWidth={3} transform="rotate(10 41 -29)" />
          <path d="M -60 10 l 10 -14 l 8 14 M 40 10 l 8 -12 l 8 12" fill="none" stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
    </g>
  );
}

function Aura({kuat, warna, t}: {kuat: number; warna: string; t: number}) {
  if (kuat <= 0.01) return null;
  const id = `aura-${warna.replace('#', '')}`;
  return (
    <g opacity={kuat}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={warna} stopOpacity={0.55} />
          <stop offset="60%" stopColor={warna} stopOpacity={0.18} />
          <stop offset="100%" stopColor={warna} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={-280} rx={260 + Math.sin(t * 5) * 14} ry={360 + Math.sin(t * 4) * 16} fill={`url(#${id})`} />
    </g>
  );
}

// ───────── Karakter lengkap ─────────
export const Karakter: React.FC<PropsKarakter> = ({desain: d, ekspresi, aksi, t, mulut, memegangPedang, senjata, garis = 5, seed = 1, duduk}) => {
  const dipegang = senjata && senjata !== 'tidak' ? senjata : memegangPedang ? 'pedang' : undefined;
  const p = hitungPose(aksi, t, seed, duduk);
  const sedangDuduk = Boolean(duduk || aksi === 'duduk') && !['berjalan', 'berlari', 'melompat', 'jatuh', 'meditasi'].includes(aksi);
  // jubah kebesaran: dari desain, atau otomatis untuk tokoh bermahkota (raja, ratu, pangeran)
  const jubah = d.jubahBesar ?? (d.tutupKepala === 'mahkota' && !d.tembus ? nada(d.baju, -0.28) : '');
  // kedip: tiap ~3.3 detik, 4 frame, fase berbeda tiap karakter
  const periode = 3.1 + (seed % 5) * 0.23;
  const u = (t + seed * 0.77) % periode;
  const kedip = ekspresi === 'terkejut' ? 1 : u < 0.06 ? 1 - u / 0.06 : u < 0.13 ? (u - 0.06) / 0.07 : 1;
  const g = garis;
  const hipY = -150;
  const roh = Boolean(d.tembus);
  const warnaAura = roh ? '#8ff3ff' : '#ffd36b';
  const auraKuat = roh ? Math.max(0.6, p.aura) : p.aura;

  const tubuh = (
    <g transform={`translate(${p.geser} ${p.naik})`}>
      <Aura kuat={auraKuat} warna={warnaAura} t={t} />
      {jubah ? (
        <g transform={`translate(0 ${hipY}) rotate(${p.badan})`}>
          <JubahBesar warna={jubah} tepi={d.bajuAksen} g={g} t={t} duduk={sedangDuduk} gerak={['berjalan', 'berlari'].includes(aksi) ? 1 : 0.2} />
        </g>
      ) : null}
      {/* lengan belakang */}
      <g transform={`rotate(${p.badan} 0 ${hipY})`}>
        <LenganSvg x={-50} y={hipY - 160} l={p.belakang} d={{...d, baju: nada(d.baju, -0.18), kulit: nada(d.kulit, -0.12)}} g={g} t={t} />
      </g>
      {/* kaki */}
      {roh ? (
        <path
          d={`M -70 ${hipY + 8} Q -60 ${hipY + 80} ${-10 + Math.sin(t * 3) * 20} ${hipY + 150} Q ${30 + Math.sin(t * 3 + 1) * 24} ${hipY + 90} 70 ${hipY + 8} Z`}
          fill={d.baju}
          opacity={0.75}
          stroke={GARIS}
          strokeWidth={g}
        />
      ) : (
        <g>
          <KakiSvg x={-24} y={hipY} k={p.kakiBelakang} d={{...d, celana: nada(d.celana, -0.18), sepatu: nada(d.sepatu, -0.15)}} g={g} />
          <KakiSvg x={24} y={hipY} k={p.kakiDepan} d={d} g={g} />
        </g>
      )}
      {!roh ? (
        <g transform={`translate(0 ${hipY})`}>
          <Bawahan d={d} g={g} t={t} gerak={['berjalan', 'berlari'].includes(aksi) ? 1 : 0.15} duduk={sedangDuduk} />
        </g>
      ) : null}
      <g transform={`translate(0 ${hipY}) rotate(${p.badan})`}>
        <Badan d={d} g={g} napas={p.napas} />
        <g transform={`translate(4 ${-180 * p.napas}) rotate(${p.kepala}) translate(6 -86)`}>
          <Kepala d={d} ekspresi={ekspresi} mulut={mulut} kedip={kedip} g={g} t={t} />
        </g>
      </g>
      {/* lengan depan */}
      <g transform={`rotate(${p.badan} 0 ${hipY})`}>
        <LenganSvg x={50} y={hipY - 160} l={p.depan} d={d} g={g} pedang={dipegang} t={t} />
      </g>
    </g>
  );

  const skalaBayangan = Math.max(0.4, 1 + Math.min(0, p.naik) / 220);
  return (
    <g>
      {!roh ? <ellipse cx={0} cy={4} rx={95 * skalaBayangan} ry={16 * skalaBayangan} fill="#000" opacity={0.28} /> : null}
      {roh ? (
        <g opacity={0.86} style={{filter: `drop-shadow(0 0 18px ${alfa('#8ff3ff', 0.9)})`}} transform={`translate(0 ${-30 + Math.sin(t * 1.8) * 10})`}>
          {tubuh}
        </g>
      ) : (
        tubuh
      )}
    </g>
  );
};
