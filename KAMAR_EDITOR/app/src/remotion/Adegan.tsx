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
import {pilihFiguran, dudukOtomatis, dudukManual, tataFiguran} from '../shared/figuran';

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
}> = ({adegan: a, info, desain, preset, f, fps, denganTransisi = true}) => {
  const t = f / fps;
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

  // Sutradara otomatis: siapa yang duduk (singgasana/kursi/bersila) dan pemeran latar yang mengisi panggung.
  const otomatis = a.sutradaraOtomatis !== false;
  const duduk = otomatis ? dudukOtomatis(a, desain) : dudukManual(a);
  const figuran = tataFiguran(a, a.figuran ?? (otomatis ? pilihFiguran(a, desain) : []), desain, duduk);
  const gambarFiguran = (fg: (typeof figuran)[number]) => {
    const s = 1.55 * fg.skala;
    const balik = fg.menghadap === 'kiri' ? -1 : 1;
    return (
      <g key={fg.kunci} transform={`translate(${fg.x * W} ${fg.y * H}) scale(${s * balik} ${s})`} style={{filter: fg.y < 0.86 ? 'saturate(0.82) brightness(0.9)' : 'saturate(0.9) brightness(0.8)'}}>
        <Karakter desain={fg.desain} ekspresi={fg.ekspresi} aksi={fg.aksi} t={t + fg.seed * 0.13} mulut={0} senjata={fg.memegang} garis={preset.garisTepi} seed={fg.seed} duduk={fg.duduk} />
      </g>
    );
  };
  const karakter = a.karakter.map((k, i) => ({...k, duduk: duduk[i]})).sort((x, y) => (x.y ?? 0.86) - (y.y ?? 0.86));
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        style={{transform: `translateX(${geserX}px) scale(${skalaMasuk})`, filter: `saturate(${preset.saturasi}) contrast(${preset.kontras})`}}
      >
        <Latar jenis={a.latar} waktu={a.waktu} cuaca={a.cuaca} t={t} kamera={kamera} id={a.id} />
        <Lapisan d={1} k={kamera}>
          {(a.properti ?? []).map((p, i) => (
            <g key={i} transform={`translate(${p.x * W} ${(p.y ?? 0.8) * H}) scale(${p.skala ?? 1})`}>
              <Properti jenis={p.jenis} t={t} />
            </g>
          ))}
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
              if (pm < 1) aksi = 'berjalan';
            }
            const balik = k.menghadap === 'kiri' ? -1 : 1;
            const mulut = k.bicara ? bukaanMulut(info.amplitudo, iAudio) : 0;
            return (
              <g key={`${k.id}-${i}`} transform={`translate(${x} ${(k.y ?? 0.86) * H}) scale(${s * balik} ${s})`}>
                {k.duduk === 'singgasana' ? (
                  <g transform="scale(0.82 1)">
                    <Singgasana t={t} />
                  </g>
                ) : k.duduk === 'kursi' ? (
                  <Kursi />
                ) : null}
                <Karakter desain={d} ekspresi={k.id === a.pembicara && (!k.ekspresi || k.ekspresi === 'netral') ? infoEmosi(a.emosi)?.ekspresi ?? k.ekspresi : k.ekspresi} aksi={aksi} t={t} mulut={mulut} senjata={k.memegang} garis={preset.garisTepi} seed={i * 7 + k.id.length} duduk={k.duduk} />
              </g>
            );
          })}
          {figuran.filter((fg) => fg.y >= 0.86).map(gambarFiguran)}
        </Lapisan>
        <LatarDepan jenis={a.latar} waktu={a.waktu} cuaca={a.cuaca} t={t} kamera={kamera} />
        <Lapisan d={0.6} k={kamera}>
          <Partikel jenis={a.partikel} t={t} seed={a.id} />
        </Lapisan>
        <LapisanCuaca cuaca={a.cuaca} latar={a.latar} t={t} />
      </svg>
      {gelap > 0 ? <AbsoluteFill style={{background: '#000', opacity: gelap}} /> : null}
      {putih > 0 ? <AbsoluteFill style={{background: '#fff', opacity: putih}} /> : null}
    </AbsoluteFill>
  );
};
