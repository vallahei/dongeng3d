// Satu adegan: latar berlapis + properti + karakter + partikel + kamera + transisi masuk.
import {infoEmosi} from '../shared/emosi';
import React from 'react';
import {AbsoluteFill, interpolate, Easing, random} from 'remotion';
import type {Adegan, DesainKarakter, PropsVideo} from '../shared/tipe';
import type {PresetGaya} from '../shared/preset';
import {Latar, LatarDepan, Lapisan, W, H, type Kamera} from './latar/Latar';
import {Karakter} from './karakter/Karakter';
import {Partikel} from './efek/Partikel';
import {LapisanCuaca} from './efek/Cuaca';
import {Properti} from './efek/Properti';
import {Singgasana, Kursi} from './efek/Singgasana';
import {PAUS, Cipratan} from './efek/Paus';
import {pilihFiguran, dudukOtomatis, dudukManual, tataFiguran} from '../shared/figuran';
import {alatOtomatis} from '../shared/alat';
import {ekspresiFiguran} from '../shared/emosi';
import {kendaraanOtomatis, kapalSesuaiZaman, KENDARAAN_PER_ID, PINGGUL_DUDUK} from '../shared/kendaraan';
import {Kendaraan} from './efek/Kendaraan';
import {PELONTAR, mangkukPelontar} from './efek/Kisah';
import {kisahOtomatis} from '../shared/kisah';
import {GARIS} from './warna';
import {Benda, KonteksAtur} from './Benda';

/** Titik poros saat latar diperbesar/diperkecil: sekitar garis tanah, agar lantai tetap di bawah kaki tokoh. */
const POROS_LATAR = 0.84;
/** Bahtera Nabi Nuh (bukan kapal biasa) — ukurannya raksasa dibanding manusia. */
const BAHTERA = ['bahtera-nuh', 'bahtera-darat', 'bahtera-dibangun'];
/** Ukuran maksimum tokoh/figuran yang berdiri di samping bahtera. */
const SKALA_DEKAT_BAHTERA = 0.3;

export function hitungKamera(a: Adegan, f: number, durasi: number, seed: string): Kamera {
  const k = a.kamera?.kekuatan ?? 1;
  const p = interpolate(f, [0, Math.max(1, durasi)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  let x = 0;
  let y = 0;
  let zoom = 1.06;
  let putar = 0;
  let guncang = 0;
  switch (a.kamera?.gerak) {
    case 'zoom-in':
      zoom = 1.04 + 0.26 * k * p;
      y = -40 * p;
      break;
    case 'zoom-out':
      zoom = 1.04 + 0.26 * k * (1 - p);
      break;
    case 'pan-kiri':
      x = 150 * k * (1 - 2 * p);
      zoom = 1.12;
      break;
    case 'pan-kanan':
      x = -150 * k * (1 - 2 * p);
      zoom = 1.12;
      break;
    case 'naik':
      y = 220 * k * (1 - 2 * p);
      zoom = 1.12;
      break;
    case 'turun':
      y = -220 * k * (1 - 2 * p);
      zoom = 1.12;
      break;
    case 'guncang':
      guncang = 16 * k;
      zoom = 1.1;
      break;
    case 'zoom-guncang':
      zoom = 1.04 + 0.3 * k * p;
      guncang = 10 * k + 14 * k * p;
      break;
    case 'diam':
    default:
      zoom = 1.06 + 0.03 * p;
      x = 12 * Math.sin(f / 90);
  }
  if (guncang) {
    x += (random(`${seed}-gx-${f}`) - 0.5) * guncang * 2;
    y += (random(`${seed}-gy-${f}`) - 0.5) * guncang * 2;
    putar = (random(`${seed}-gr-${f}`) - 0.5) * guncang * 0.08;
  }
  return {x, y, zoom, putar};
}

function bukaanMulut(amp: number[], i: number): number {
  if (i < 0 || i >= amp.length) return 0;
  const v = (amp[i] * 0.6 + (amp[i - 1] ?? 0) * 0.25 + (amp[i + 1] ?? 0) * 0.15) * 1.25;
  return v < 0.12 ? 0 : Math.min(1, v);
}

export const AdeganView: React.FC<{
  adegan: Adegan;
  info: PropsVideo['adegan'][number];
  desain: Record<string, DesainKarakter>;
  preset: PresetGaya;
  f: number; // frame lokal adegan
  fps: number;
  denganTransisi?: boolean;
}> = ({adegan: aAsli, info, desain, preset, f, fps, denganTransisi = true}) => {
  const t = f / fps;
  // Sutradara kisah: adegan diperkaya otomatis dari narasinya (api, tali, kapak, pelontar, doa, …).
  const a = React.useMemo(() => (aAsli.sutradaraOtomatis === false ? aAsli : kisahOtomatis(aAsli, desain)), [aAsli, desain]);
  const kamera = hitungKamera(a, f, info.durasiFrame, a.id);
  const iAudio = f - info.offsetAudioFrame;

  // transisi masuk
  const T = Math.round(fps * 0.4);
  let gelap = 0;
  let putih = 0;
  let geserX = 0;
  let skalaMasuk = 1;
  if (denganTransisi) {
    switch (a.transisi) {
      case 'pudar':
        gelap = interpolate(f, [0, T], [1, 0], {extrapolateRight: 'clamp'});
        break;
      case 'gelap':
        gelap = interpolate(f, [0, T * 2], [1, 0], {extrapolateRight: 'clamp'});
        break;
      case 'kilat':
        putih = interpolate(f, [0, T], [1, 0], {extrapolateRight: 'clamp'});
        break;
      case 'geser':
        geserX = interpolate(f, [0, T], [W, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
        break;
      case 'zoom':
        skalaMasuk = interpolate(f, [0, T], [1.35, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
        gelap = interpolate(f, [0, T * 0.6], [0.7, 0], {extrapolateRight: 'clamp'});
        break;
    }
  }

  // Ukuran isi panggung (diatur di dashboard).
  const skalaLatar = a.skalaLatar ?? 1;
  // ukuran singgasana/kursi tidak lagi diatur terpisah (pakai properti bila perlu ukuran lain)
  const skalaPerabot = 1;
  const properti = (a.properti ?? [])
    .map((p, i) => ({...p, i, jenis: (a.sutradaraOtomatis !== false ? kapalSesuaiZaman(p.jenis, a, desain) : p.jenis) as typeof p.jenis}))
    // bahtera Nabi Nuh itu raksasa: di samping manusia ia selalu jauh lebih besar dari tokoh
    .map((p) => (a.sutradaraOtomatis !== false && BAHTERA.includes(p.jenis) ? {...p, skala: Math.max(p.skala ?? 1, 1.8)} : p));
  const gambarProperti = (p: (typeof properti)[number]) => {
    const s = p.skala ?? 1;
    // properti buatan user → diatur lewat x/y/skala-nya; properti tambahan sutradara otomatis → lewat adegan.atur
    const milikUser = p.i < (aAsli.properti?.length ?? 0);
    const isi = (
      <g key={`p${p.i}`} data-pilih={milikUser ? `properti:${p.i}` : undefined} transform={`translate(${p.x * W} ${(p.y ?? 0.8) * H}) scale(${p.balik ? -s : s} ${s})`}>
        <Properti jenis={p.jenis} t={t} saba={a.latar === 'istana-saba' || /(singgasana|takhta|tahta) (sang )?(ratu )?(balqis|bilqis|saba)/i.test(a.narasi ?? '')} menelan={a.karakter.some((k) => k.aksi === 'tercebur')} idUnik={`${a.id}-p${p.i}`} />
      </g>
    );
    return milikUser ? isi : (
      <Benda key={`p${p.i}`} kunci={`properti-otomatis:${p.jenis}-${p.i}`} ax={p.x * W} ay={(p.y ?? 0.8) * H}>
        {isi}
      </Benda>
    );
  };

  // Sutradara otomatis: siapa yang duduk (singgasana/kursi/bersila) dan pemeran latar yang mengisi panggung.
  const otomatis = a.sutradaraOtomatis !== false;
  const duduk = otomatis ? dudukOtomatis(a, desain) : dudukManual(a);
  // ada bahtera (tidak dinaiki) di panggung → manusia di sekitarnya digambar kecil agar proporsinya masuk akal
  const adaBahtera = otomatis && (properti.some((p) => BAHTERA.includes(p.jenis)) || BAHTERA.includes(kapalSesuaiZaman(kendaraanOtomatis(a, desain).properti?.id, a, desain) ?? ''));
  const figuran = tataFiguran(a, a.figuran ?? (otomatis ? pilihFiguran(a, desain) : []), desain, duduk).map((fg, i) => ({...fg, ekspresi: ekspresiFiguran(a.narasi, a.emosi, fg.ekspresi, i), ...(adaBahtera ? {skala: Math.min(fg.skala, SKALA_DEKAT_BAHTERA)} : {})}));
  const gambarFiguran = (fg: (typeof figuran)[number]) => {
    const s = 1.55 * fg.skala * (a.skalaFiguran ?? 1);
    const balik = fg.menghadap === 'kiri' ? -1 : 1;
    return (
      <Benda key={fg.kunci} kunci={`figuran:${fg.kunci}`} ax={fg.x * W} ay={fg.y * H}>
        <g transform={`translate(${fg.x * W} ${fg.y * H}) scale(${s * balik} ${s})`} style={{filter: fg.y < 0.86 ? 'saturate(0.82) brightness(0.9)' : 'saturate(0.9) brightness(0.8)'}}>
          <Karakter desain={fg.desain} ekspresi={fg.ekspresi} aksi={fg.aksi} t={t + fg.seed * 0.13} mulut={0} senjata={fg.memegang} garis={preset.garisTepi} seed={fg.seed} duduk={fg.duduk} balik={fg.menghadap === 'kiri'} />
        </g>
      </Benda>
    );
  };
  // Sutradara otomatis: alat kerja yang digenggam & kendaraan yang dinaiki/tampil.
  const alat = otomatis ? alatOtomatis(a, desain) : a.karakter.map((k) => k.memegang);
  const rencanaMentah = otomatis ? kendaraanOtomatis(a, desain) : {naik: a.karakter.map((k) => k.naik), bergerak: false, properti: undefined};
  // kisah Nabi Nuh / kisah kuno: kapal modern diganti bahtera / kapal layar kayu
  const rencana = otomatis
    ? {...rencanaMentah, naik: rencanaMentah.naik.map((n) => kapalSesuaiZaman(n, a, desain)), properti: rencanaMentah.properti ? {...rencanaMentah.properti, id: kapalSesuaiZaman(rencanaMentah.properti.id, a, desain)!} : undefined}
    : rencanaMentah;
  let tengahBahtera = false;
  // satu tokoh di tengah air bah bersama bahtera → tokoh berada di atas bahtera
  if (otomatis && rencana.properti?.id === 'bahtera-nuh' && a.karakter.length === 1 && !rencana.naik[0] && ['diam', 'bicara', 'berdoa', 'menunjuk', 'takut', 'menunduk'].includes(a.karakter[0].aksi)) {
    rencana.naik = ['bahtera-nuh'];
    rencana.properti = undefined;
    tengahBahtera = true;
  }
  const karakter = a.karakter
    .map((k, i) => ({...k, ...(tengahBahtera && !k.posisiManual ? {x: 0.5} : {}), ...(adaBahtera && !rencana.naik[i] && !k.posisiManual ? {skala: Math.min(k.skala ?? 1, SKALA_DEKAT_BAHTERA)} : {}), duduk: duduk[i], memegang: alat[i] ?? k.memegang, naik: rencana.naik[i] && KENDARAAN_PER_ID[rencana.naik[i] as string] ? rencana.naik[i] : undefined}))
    // tokoh burung tidak duduk & tidak menaiki kendaraan
    .map((k) => (desain[k.id]?.wujud === 'burung' ? {...k, duduk: undefined, naik: undefined} : k))
    .sort((x, y) => (x.y ?? 0.86) - (y.y ?? 0.86));
  // kapal/bahtera yang sudah ada di properti adegan tidak digambar dua kali
  const KAPAL_SEJENIS = ['kapal', 'kapal-layar', 'speedboat', 'bahtera-nuh', 'bahtera-darat', 'bahtera-dibangun', 'perahu', 'sampan'];
  const sudahAdaKapal = properti.some((p) => KAPAL_SEJENIS.includes(p.jenis));
  const propKendaraan = rencana.properti && KENDARAAN_PER_ID[rencana.properti.id] && !(sudahAdaKapal && KAPAL_SEJENIS.includes(rencana.properti.id)) ? rencana.properti : undefined;
  const gambarPropKendaraan = () => {
    if (!propKendaraan) return null;
    const kd = KENDARAAN_PER_ID[propKendaraan.id];
    const kiri = (karakter[0]?.x ?? 0.5) >= 0.5;
    const terbang = kd.terbang ?? 0;
    const raksasa = BAHTERA.includes(propKendaraan.id);
    let x = (kiri ? (raksasa ? 0.34 : 0.2) : raksasa ? 0.66 : 0.8) * W;
    if (propKendaraan.melintas) x = -0.5 * W + t * W * 0.32;
    const s = raksasa ? 1.5 : 1.55 * kd.skala * 0.8;
    const balik = propKendaraan.melintas || !kiri ? 1 : -1;
    return (
      <Benda kunci={`kendaraan:${propKendaraan.id}`} ax={x} ay={0.8 * H}>
      <g transform={`translate(${x} ${0.8 * H - terbang * s * 1.4 + (terbang ? Math.sin(t * 1.6) * 14 : 0)}) scale(${s * balik} ${s})`} style={{filter: 'saturate(0.9) brightness(0.92)'}}>
        <Kendaraan id={propKendaraan.id} t={t} gerak={propKendaraan.melintas ? 1 : 0} />
      </g>
      </Benda>
    );
  };
  // Kayu bakar yang dilempar ke kobaran api oleh tokoh/figuran beraksi "melempar".
  const kayuTerbang = () => {
    const api = properti.find((p) => p.jenis === 'kobaran-api' || p.jenis === 'api-unggun');
    if (!api) return null;
    const fx = api.x * W;
    const fy = (api.y ?? 0.8) * H - 160 * (api.skala ?? 1);
    const pelempar = [
      ...karakter.filter((k) => k.aksi === 'melempar').map((k, i) => ({x: k.x * W, y: (k.y ?? 0.86) * H, s: 1.55 * (k.skala ?? 1), tt: t, seed: i * 7 + k.id.length})),
      ...figuran.filter((fg) => fg.aksi === 'melempar').map((fg) => ({x: fg.x * W, y: fg.y * H, s: 1.55 * fg.skala * (a.skalaFiguran ?? 1), tt: t + fg.seed * 0.13, seed: fg.seed})),
    ];
    return pelempar.map((p, i) => {
      const periode = 1.4;
      const u = (((p.tt + p.seed * 1.7 * 0.3) % periode) + periode) % periode / periode;
      const v = ((u - 0.56) * periode) / 0.6;
      if (v < 0 || v > 1) return null;
      const arah = fx >= p.x ? 1 : -1;
      const sx = p.x + arah * 60 * p.s;
      const sy = p.y - 430 * p.s;
      const x = sx + (fx - sx) * v;
      const y = sy + (fy - sy) * v - 260 * 4 * v * (1 - v);
      return (
        <g key={`kayu-${i}`} transform={`translate(${x} ${y}) rotate(${v * 540 * arah}) scale(${0.8 + 0.4 * p.s / 1.55})`}>
          <rect x={-60} y={-14} width={120} height={28} rx={13} fill="#6e4a2e" stroke={GARIS} strokeWidth={4} />
          <circle cx={56} cy={0} r={11} fill="#a8794a" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    });
  };
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        style={{transform: `translateX(${geserX}px) scale(${skalaMasuk})`, filter: `saturate(${preset.saturasi}) contrast(${preset.kontras})`}}
      >
        <KonteksAtur.Provider value={aAsli.atur ?? {}}>
        {skalaLatar === 1 ? (
          <Latar jenis={a.latar} waktu={a.waktu} cuaca={a.cuaca} t={t} kamera={kamera} id={a.id} />
        ) : (
          <g transform={`translate(${W / 2} ${H * POROS_LATAR}) scale(${skalaLatar}) translate(${-W / 2} ${-H * POROS_LATAR})`}>
            {skalaLatar < 1 ? (
              // latar diperkecil: sisi kiri-kanan sudah tergambar lebar; celah di atas diisi salinan bagian langit/langit-langit (tajam, tanpa buram)
              <g transform="translate(0 -500)">
                <Latar jenis={a.latar} waktu={a.waktu} cuaca={a.cuaca} t={t} kamera={kamera} id={`${a.id}-isi`} />
              </g>
            ) : null}
            <Latar jenis={a.latar} waktu={a.waktu} cuaca={a.cuaca} t={t} kamera={kamera} id={a.id} />
          </g>
        )}
        <Lapisan d={1} k={kamera}>
          {properti.filter((p) => !p.depan).map(gambarProperti)}
          {gambarPropKendaraan()}
          {figuran.filter((fg) => fg.y < 0.86).map(gambarFiguran)}
          {karakter.map((k, i) => {
            const d = desain[k.id];
            if (!d) return null;
            const s = 1.55 * (k.skala ?? 1) * (d.tinggi ?? 1);
            let x = k.x * W;
            let aksi = k.aksi;
            if (k.masuk && k.masuk !== 'tidak') {
              const dari = k.masuk === 'kiri' ? -300 : W + 300;
              const pm = interpolate(f, [0, fps * 1.2], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
              x = dari + (x - dari) * pm;
              if (pm < 1) aksi = d.wujud === 'burung' ? 'terbang' : 'berjalan';
            }
            const balik = k.menghadap === 'kiri' ? -1 : 1;
            const mulut = k.bicara ? bukaanMulut(info.amplitudo, iAudio) : 0;
            let yKaki = (k.y ?? 0.86) * H;
            let putar = 0;
            let sTerbang = s;
            if (k.aksi === 'dilontarkan') {
              // duduk terikat di mangkuk pelontar → dilontarkan melengkung → jatuh ke tengah kobaran api
              const pl = properti.find((p) => p.jenis === 'pelontar');
              const api = properti.find((p) => p.jenis === 'kobaran-api');
              const plx = (pl?.x ?? 0.2) * W;
              const ply = (pl?.y ?? 0.84) * H;
              const pls = pl?.skala ?? 1;
              const arah = pl?.balik ? -1 : 1;
              const titik = (tt: number) => {
                const [mx, my] = mangkukPelontar(tt);
                return [plx + mx * pls * arah, ply + my * pls] as const;
              };
              const tujuanX = (api?.x ?? 0.72) * W;
              const tujuanY = (k.y ?? 0.86) * H;
              const lepas = PELONTAR.lepas;
              const terbang = 1.5;
              sTerbang = s * 0.7;
              if (t < lepas) {
                [x, yKaki] = titik(t);
                putar = -20;
              } else if (t < lepas + terbang) {
                const u = (t - lepas) / terbang;
                const [sx, sy] = titik(lepas);
                const cx = (sx + tujuanX) / 2;
                const cy = Math.min(sy, tujuanY) - 520;
                x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * tujuanX;
                yKaki = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * tujuanY;
                putar = -20 + 50 * u;
                sTerbang = s * (0.7 + 0.3 * u);
              } else {
                x = tujuanX;
                sTerbang = s;
              }
            }
            let cebur: number | undefined;
            if (k.aksi === 'tercebur') {
              // melompat / terlempar dari kapal → tercebur, setengah badan di air → (bila ada paus) ditelan
              const LOMPAT = 1;
              const tx = x;
              const ty = yKaki;
              const sx = tx - 220 * balik;
              const sy = ty - 380;
              if (t < LOMPAT) {
                const u = t / LOMPAT;
                const cx = (sx + tx) / 2;
                const cy = sy - 220;
                x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * tx;
                yKaki = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ty;
                putar = (-20 + 40 * u) * balik;
                aksi = 'melompat';
              } else {
                cebur = t - LOMPAT;
                yKaki = ty + Math.sin(t * 2.3) * 8;
              }
              const paus = properti.find((p) => p.jenis === 'paus');
              if (paus && t > PAUS.telan + 0.15 && Math.abs(paus.x * W - tx) < 700) return null;
            }
            const ekspresi = k.id === a.pembicara && (!k.ekspresi || k.ekspresi === 'netral') ? infoEmosi(a.emosi)?.ekspresi ?? k.ekspresi : k.ekspresi;
            const seed = i * 7 + k.id.length;
            const kd = k.naik ? KENDARAAN_PER_ID[k.naik] : undefined;
            if (kd) {
              // menaiki kendaraan: kendaraan (belakang) → penumpang duduk → kendaraan (depan, menutupi kaki)
              const sk = 1.55 * (k.skala ?? 1) * kd.skala;
              const masuk = aksi === 'berjalan' && k.aksi !== 'berjalan';
              const gerak = rencana.bergerak || masuk || ['berjalan', 'berlari'].includes(k.aksi) ? 1 : 0;
              const aksiNaik = ['berjalan', 'berlari', 'melompat', 'jatuh', 'meditasi', 'duduk', 'sholat', 'mengaji', 'bertasbih', 'memalu'].includes(aksi) ? 'diam' : aksi;
              const terbang = kd.terbang ? -kd.terbang + Math.sin(t * 1.6 + i) * 16 : gerak ? Math.abs(Math.sin(t * 9)) * -6 : 0;
              const p = kd.penumpang;
              return (
                <g key={`${k.id}-${i}`} data-pilih={`tokoh:${k.id}`}>
                  {kd.terbang ? <ellipse cx={x} cy={(k.y ?? 0.86) * H} rx={220 * sk} ry={26 * sk} fill="#000" opacity={0.18} /> : null}
                  <g transform={`translate(${x} ${(k.y ?? 0.86) * H}) scale(${sk * balik} ${sk}) translate(0 ${terbang})`}>
                    <Kendaraan id={kd.id} t={t} lapis="belakang" gerak={gerak} />
                    <g transform={`translate(${kd.kursi[0]} ${kd.kursi[1] - PINGGUL_DUDUK[kd.duduk] * p}) scale(${p})`}>
                      <Karakter desain={d} ekspresi={ekspresi} aksi={aksiNaik} t={t} mulut={mulut} senjata={k.memegang && kd.id.includes(k.memegang) ? undefined : k.memegang} garis={preset.garisTepi} seed={seed} duduk={kd.duduk} balik={balik < 0} />
                    </g>
                    <Kendaraan id={kd.id} t={t} lapis="depan" gerak={gerak} />
                  </g>
                </g>
              );
            }
            return (
              <g key={`${k.id}-${i}`} data-pilih={`tokoh:${k.id}`} transform={`translate(${x} ${yKaki}) rotate(${putar}) scale(${sTerbang * balik} ${sTerbang})`}>
                {k.duduk === 'singgasana' ? (
                  <g transform={`scale(${0.82 * skalaPerabot} ${skalaPerabot})`}>
                    <Singgasana t={t} arab={d.adat === 'arab' || ['kota-arab', 'kabah', 'istana-arab'].includes(a.latar)} saba={a.latar === 'istana-saba' || /balqis|bilqis|ratu saba/i.test(d.nama ?? '')} />
                  </g>
                ) : k.duduk === 'kursi' ? (
                  <g transform={`scale(${skalaPerabot})`}>
                    <Kursi />
                  </g>
                ) : null}
                {cebur !== undefined ? (
                  <>
                    <defs>
                      <clipPath id={`${a.id}-cebur-${i}`} clipPathUnits="userSpaceOnUse">
                        <rect x={-700} y={-2400} width={1400} height={2400 - 172} />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${a.id}-cebur-${i})`}>
                      <Karakter desain={d} ekspresi={ekspresi} aksi={aksi} t={t} mulut={mulut} senjata={k.memegang} garis={preset.garisTepi} seed={seed} balik={balik < 0} arah={k.menghadap === 'depan' || k.menghadap === 'belakang' ? k.menghadap : undefined} />
                    </g>
                    <g transform="translate(0 -172)">
                      <Cipratan lebar={120} t={t} kuat={Math.max(0, 1 - cebur / 0.7)} />
                    </g>
                  </>
                ) : (
                  <Karakter desain={d} ekspresi={ekspresi} aksi={aksi} t={t} mulut={mulut} senjata={k.memegang} garis={preset.garisTepi} seed={seed} duduk={k.duduk} balik={balik < 0} arah={k.menghadap === 'depan' || k.menghadap === 'belakang' ? k.menghadap : undefined} />
                )}
              </g>
            );
          })}
          {figuran.filter((fg) => fg.y >= 0.86).map(gambarFiguran)}
          {kayuTerbang()}
          {properti.filter((p) => p.depan).map(gambarProperti)}
        </Lapisan>
        <LatarDepan jenis={a.latar} waktu={a.waktu} cuaca={a.cuaca} t={t} kamera={kamera} />
        <Lapisan d={0.6} k={kamera}>
          <Partikel jenis={a.partikel} t={t} seed={a.id} />
        </Lapisan>
        <LapisanCuaca cuaca={a.cuaca} latar={a.latar} t={t} />
        </KonteksAtur.Provider>
      </svg>
      {gelap > 0 ? <AbsoluteFill style={{background: '#000', opacity: gelap}} /> : null}
      {putih > 0 ? <AbsoluteFill style={{background: '#fff', opacity: putih}} /> : null}
    </AbsoluteFill>
  );
};
