// Subtitle kata-per-kata dengan kata aktif yang disorot, sinkron dengan timestamp ElevenLabs.
import React from 'react';
import {AbsoluteFill, interpolate, spring} from 'remotion';
import type {GayaSubtitle, KataWaktu} from '../shared/tipe';
import {potongKata} from '../shared/waktu';

export const Subtitle: React.FC<{kata: KataWaktu[]; t: number; gaya: GayaSubtitle; fps: number}> = ({kata, t, gaya, fps}) => {
  const potongan = potongKata(kata, Math.max(1, gaya.kataPerBaris));
  let aktif = -1;
  for (let i = 0; i < potongan.length; i++) {
    const selesai = i + 1 < potongan.length ? potongan[i + 1].mulai : potongan[i].akhir + 0.5;
    if (t >= potongan[i].mulai - 0.05 && t < selesai) aktif = i;
  }
  if (aktif < 0) return null;
  const p = potongan[aktif];
  const muncul = spring({frame: Math.max(0, Math.round((t - p.mulai + 0.05) * fps)), fps, config: {damping: 12, stiffness: 180, mass: 0.6}});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          top: `${gaya.posisiY * 100}%`,
          transform: `translateY(-50%) scale(${interpolate(muncul, [0, 1], [0.7, 1])})`,
          opacity: muncul,
          textAlign: 'center',
          fontFamily: `'${gaya.font}', 'Arial Black', sans-serif`,
          fontWeight: 800,
          fontSize: gaya.ukuran,
          lineHeight: 1.12,
          textTransform: gaya.hurufBesar ? 'uppercase' : 'none',
        }}
      >
        {p.kata.map((k, i) => {
          const sedang = gaya.sorotKata && t >= k.mulai - 0.03 && t < (p.kata[i + 1]?.mulai ?? p.akhir + 0.5);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                margin: '0 0.2em',
                color: sedang ? gaya.warnaSorot : gaya.warna,
                WebkitTextStroke: `${Math.round(gaya.ukuran * 0.16)}px ${gaya.warnaGaris}`,
                paintOrder: 'stroke fill',
                transform: sedang ? 'scale(1.12) translateY(-4px)' : 'scale(1)',
                textShadow: `0 ${Math.round(gaya.ukuran * 0.08)}px 0 rgba(0,0,0,0.55)`,
              }}
            >
              {k.teks}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
