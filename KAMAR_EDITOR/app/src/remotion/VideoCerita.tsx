// Komposisi utama: menyusun adegan berurutan + narasi + SFX + musik (ducking) + subtitle + grading.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig, delayRender, continueRender, random} from 'remotion';
import type {PropsVideo} from '../shared/tipe';
import {ambilPreset, type PresetGaya} from '../shared/preset';
import {AdeganView} from './Adegan';
import {Subtitle} from './Subtitle';
import {SubtitleAyat} from './SubtitleAyat';

/** Tunggu font subtitle selesai dimuat agar frame pertama tidak memakai font cadangan. */
export function useFontSiap(font: string) {
  const [h] = useState(() => (typeof document !== 'undefined' ? delayRender(`font ${font}`) : null));
  useEffect(() => {
    if (h === null) return;
    let selesai = false;
    const lanjut = () => {
      if (!selesai) {
        selesai = true;
        continueRender(h);
      }
    };
    Promise.all([document.fonts.load(`800 60px "${font}"`), document.fonts.load('400 60px "Amiri"', 'بِسْمِ ٱللَّهِ'), document.fonts.ready]).then(lanjut, lanjut);
    const batas = setTimeout(lanjut, 4000);
    return () => clearTimeout(batas);
  }, [h, font]);
}

export const Grading: React.FC<{preset: PresetGaya; frame: number}> = ({preset, frame}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    {preset.tintOpacity > 0 ? <AbsoluteFill style={{background: preset.tint, mixBlendMode: preset.tintBlend, opacity: preset.tintOpacity}} /> : null}
    {preset.vignette > 0 ? (
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${preset.vignette}) 100%)`}} />
    ) : null}
    {preset.grain > 0 ? (
      <AbsoluteFill style={{opacity: preset.grain * 2.2, mixBlendMode: 'overlay'}}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={Math.floor(random(`g${frame}`) * 1000)} />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    ) : null}
  </AbsoluteFill>
);

const Judul: React.FC<{teks: string; f: number; fps: number}> = ({teks, f, fps}) => {
  const masuk = interpolate(f, [0, fps * 0.35], [0, 1], {extrapolateRight: 'clamp'});
  const keluar = interpolate(f, [fps * 2.6, fps * 3.1], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const o = Math.min(masuk, keluar);
  if (o <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: 210,
        left: 70,
        right: 70,
        textAlign: 'center',
        opacity: o,
        transform: `translateY(${(1 - masuk) * -40}px)`,
        fontFamily: `'Baloo 2', 'Arial Black', sans-serif`,
        fontWeight: 800,
        fontSize: 92,
        lineHeight: 1.05,
        color: '#fff',
        WebkitTextStroke: '16px #111',
        paintOrder: 'stroke fill',
        textShadow: '0 10px 0 rgba(0,0,0,.5)',
        textTransform: 'uppercase',
      }}
    >
      {teks}
    </div>
  );
};

/**
 * Hook pembuka: desir singkat → KILAT + teks layar besar menghantam masuk (selaras dengan dentuman
 * musik/hook.mp3 di detik 0,32), sedikit bergetar, lalu judul kecil muncul di bawahnya.
 */
const HookLayar: React.FC<{teks: string; judul: string; f: number; fps: number; batas: number}> = ({teks, judul, f, fps, batas}) => {
  const hantam = Math.round(fps * 0.32);
  const g = f - hantam;
  if (g < 0 || f > batas) return null;
  const masuk = Math.min(1, g / (fps * 0.18));
  const skala = 1 + 0.75 * (1 - masuk) ** 2 + (g < fps * 0.18 ? 0 : 0.025 * Math.sin((g / fps) * 3));
  const getar = g < 8 ? (random(`hk${f}`) - 0.5) * 18 * (1 - g / 8) : 0;
  const keluar = interpolate(f, [batas - fps * 0.3, batas], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const kilat = interpolate(g, [0, 7], [0.85, 0], {extrapolateRight: 'clamp'});
  const kata = teks.toUpperCase().split(/\s+/).filter(Boolean);
  // Sorot 1–2 kata terakhir (biasanya inti rasa penasaran) dengan warna kuning.
  const sorot = kata.length >= 4 ? 2 : 1;
  const panjang = teks.length;
  const besar = panjang <= 18 ? 116 : panjang <= 34 ? 96 : panjang <= 52 ? 82 : 70;
  const judulMasuk = interpolate(g, [fps * 0.7, fps * 1.0], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.25) 38%, rgba(0,0,0,0) 55%)', opacity: keluar}} />
      <div
        style={{
          position: 'absolute',
          top: 215,
          left: 56,
          right: 56,
          textAlign: 'center',
          opacity: keluar,
          transform: `translate(${getar}px, ${getar * 0.6}px) scale(${skala}) rotate(-2deg)`,
          fontFamily: `'Baloo 2', 'Arial Black', sans-serif`,
          fontWeight: 800,
          fontSize: besar,
          lineHeight: 1.04,
          color: '#fff',
          WebkitTextStroke: '18px #0b0b0b',
          paintOrder: 'stroke fill',
          textShadow: '0 12px 0 rgba(0,0,0,.55)',
        }}
      >
        {kata.map((k, i) => (
          <span key={i} style={{color: i >= kata.length - sorot ? '#ffd400' : '#fff'}}>
            {k}
            {i < kata.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
      {judul && judul.toUpperCase() !== teks.toUpperCase() ? (
        <div style={{position: 'absolute', top: 96, left: 0, right: 0, textAlign: 'center', opacity: judulMasuk * keluar}}>
          <span
            style={{
              display: 'inline-block',
              background: 'rgba(10,10,14,.78)',
              border: '3px solid #ffd400',
              color: '#ffd400',
              borderRadius: 999,
              padding: '6px 26px',
              fontFamily: `'Baloo 2', 'Arial Black', sans-serif`,
              fontWeight: 800,
              fontSize: 40,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {judul}
          </span>
        </div>
      ) : null}
      {kilat > 0 ? <AbsoluteFill style={{background: '#fff', opacity: kilat}} /> : null}
    </AbsoluteFill>
  );
};

export const VideoCerita: React.FC<PropsVideo> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sb = props.storyboard;
  const preset = ambilPreset(sb.gaya);
  useFontSiap(sb.subtitle.font);
  const aktif = props.adegan.findIndex((a) => frame >= a.mulaiFrame && frame < a.mulaiFrame + a.durasiFrame);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {props.adegan.map((info, i) => {
        const a = sb.adegan[i];
        if (!a) return null;
        return (
          <Sequence key={info.id} from={info.mulaiFrame} durationInFrames={info.durasiFrame} name={`Adegan ${i + 1}`}>
            {Math.abs(i - aktif) <= 0 ? <AdeganView adegan={a} info={info} desain={props.desain} preset={preset} f={frame - info.mulaiFrame} fps={fps} denganTransisi={i > 0} /> : null}
            {info.audioSrc ? (
              <Sequence from={info.offsetAudioFrame} layout="none">
                <Audio src={info.audioSrc} />
              </Sequence>
            ) : null}
            {info.sfx.map((s, j) => (
              <Sequence key={j} from={s.mulaiFrame} layout="none">
                <Audio src={s.src} volume={s.volume} />
              </Sequence>
            ))}
          </Sequence>
        );
      })}
      <Grading preset={preset} frame={frame} />
      {aktif >= 0 && props.adegan[aktif].ayat ? (
        <SubtitleAyat
          {...props.adegan[aktif].ayat!}
          t={(frame - props.adegan[aktif].mulaiFrame - props.adegan[aktif].offsetAudioFrame) / fps}
          durasi={(props.adegan[aktif].durasiFrame - props.adegan[aktif].offsetAudioFrame) / fps - 0.5}
        />
      ) : aktif >= 0 ? (
        <Subtitle
          kata={props.adegan[aktif].kata}
          t={(frame - props.adegan[aktif].mulaiFrame - props.adegan[aktif].offsetAudioFrame) / fps}
          gaya={sb.subtitle}
          fps={fps}
        />
      ) : null}
      {aktif === 0 ? (
        sb.hook ? (
          <HookLayar teks={sb.hook} judul={sb.judul} f={frame} fps={fps} batas={Math.min(props.adegan[0].durasiFrame - 4, Math.round(fps * 3.4))} />
        ) : (
          <Judul teks={sb.judul} f={frame} fps={fps} />
        )
      ) : null}
      {props.hookSrc && sb.hook ? (
        <Sequence from={0} durationInFrames={Math.round(fps * 2.6)} layout="none">
          <Audio src={props.hookSrc} volume={0.85} />
        </Sequence>
      ) : null}
      {props.musikSrc ? <Audio src={props.musikSrc} volume={(f) => props.musikGain[Math.min(props.musikGain.length - 1, f)] ?? 0.2} /> : null}
    </AbsoluteFill>
  );
};

export const Thumbnail: React.FC<PropsVideo> = (props) => {
  const {fps} = useVideoConfig();
  const sb = props.storyboard;
  const preset = ambilPreset(sb.gaya);
  useFontSiap(sb.subtitle.font);
  const idx = Math.min(Math.max(0, sb.thumbnail?.adegan ?? 0), props.adegan.length - 1);
  const info = props.adegan[idx];
  const a = sb.adegan[idx];
  if (!info || !a) return <AbsoluteFill style={{background: '#111'}} />;
  return (
    <AbsoluteFill>
      <AdeganView adegan={a} info={info} desain={props.desain} preset={preset} f={Math.round(info.durasiFrame * 0.6)} fps={fps} denganTransisi={false} />
      <Grading preset={preset} frame={0} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.65) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 70%, rgba(0,0,0,.6) 100%)'}} />
      <div
        style={{
          position: 'absolute',
          top: 170,
          left: 60,
          right: 60,
          textAlign: 'center',
          fontFamily: `'Baloo 2', 'Arial Black', sans-serif`,
          fontWeight: 800,
          fontSize: 118,
          lineHeight: 1.02,
          color: sb.subtitle.warnaSorot,
          WebkitTextStroke: '20px #111',
          paintOrder: 'stroke fill',
          textShadow: '0 14px 0 rgba(0,0,0,.55)',
          textTransform: 'uppercase',
        }}
      >
        {sb.thumbnail?.teks || sb.judul}
      </div>
    </AbsoluteFill>
  );
};
