// Tampilan ayat Al-Qur'an saat murattal dilantunkan: teks Arab (kanan→kiri) + terjemahan bergantian + label surah.
import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {potongTerjemah} from '../shared/quran';

export const FONT_ARAB = "'Amiri','Scheherazade New','KFGQPC Uthmanic Script HAFS','Noto Naskh Arabic','Traditional Arabic','Arabic Typesetting','Segoe UI',Tahoma,Arial";

/** Ukuran huruf Arab menyesuaikan panjang ayat agar muat di layar 9:16. */
export function ukuranArab(arab: string): number {
  const n = arab.length;
  if (n < 40) return 86;
  if (n < 90) return 74;
  if (n < 160) return 62;
  if (n < 260) return 52;
  if (n < 420) return 44;
  return 38;
}

export const SubtitleAyat: React.FC<{arab: string; terjemah: string; label: string; t: number; durasi: number}> = ({arab, terjemah, label, t, durasi}) => {
  const masuk = interpolate(t, [-0.2, 0.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const keluar = interpolate(t, [durasi - 0.4, durasi + 0.2], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const op = Math.min(masuk, keluar);
  if (op <= 0) return null;
  const bagian = potongTerjemah(terjemah);
  const per = Math.max(0.5, durasi) / Math.max(1, bagian.length);
  const idx = Math.min(bagian.length - 1, Math.max(0, Math.floor(Math.max(0, t) / per)));
  const tb = Math.max(0, t) - idx * per;
  const opTerj = bagian.length > 1 ? Math.min(interpolate(tb, [0, 0.35], [0, 1], {extrapolateRight: 'clamp'}), idx === bagian.length - 1 ? 1 : interpolate(tb, [per - 0.3, per], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})) : 1;
  const ukuran = ukuranArab(arab);
  const ukTerj = bagian[idx] && bagian[idx].length > 140 ? 36 : 42;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', justifyContent: 'flex-end', alignItems: 'center', boxSizing: 'border-box', paddingBottom: 250, opacity: op}}>
      <div
        style={{
          width: 960,
          padding: '40px 46px 36px',
          borderRadius: 34,
          background: 'linear-gradient(180deg, rgba(8,22,18,0.72), rgba(4,12,10,0.82))',
          border: '2px solid rgba(232,200,120,0.55)',
          boxShadow: '0 18px 60px rgba(0,0,0,0.45), inset 0 0 40px rgba(232,200,120,0.08)',
          textAlign: 'center',
          transform: `translateY(${(1 - masuk) * 30}px)`,
        }}
      >
        {arab ? (
          <div
            dir="rtl"
            lang="ar"
            style={{
              fontFamily: FONT_ARAB,
              fontSize: ukuran,
              lineHeight: 1.75,
              color: '#fff6dc',
              textShadow: '0 3px 10px rgba(0,0,0,0.6)',
              wordSpacing: '0.08em',
            }}
          >
            {arab} <span style={{color: '#e8c878', fontSize: ukuran * 0.8}}>﴿{label.split(':').pop()?.trim().replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])}﴾</span>
          </div>
        ) : null}
        <div style={{height: 2, margin: '22px auto 20px', width: '60%', background: 'linear-gradient(90deg, transparent, rgba(232,200,120,0.8), transparent)'}} />
        <div
          style={{
            fontFamily: "'Poppins','Segoe UI',Arial,sans-serif",
            fontSize: ukTerj,
            fontWeight: 600,
            lineHeight: 1.35,
            color: '#ffffff',
            fontStyle: 'italic',
            opacity: opTerj,
            minHeight: ukTerj * 2.7,
          }}
        >
          “{bagian[idx] ?? ''}”
        </div>
        <div style={{marginTop: 16, fontFamily: "'Poppins','Segoe UI',Arial,sans-serif", fontSize: 30, fontWeight: 700, letterSpacing: 1, color: '#e8c878'}}>{label}</div>
      </div>
    </AbsoluteFill>
  );
};
