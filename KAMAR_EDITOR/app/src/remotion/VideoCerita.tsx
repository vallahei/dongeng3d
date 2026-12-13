// Komposisi utama: menyusun adegan berurutan + narasi + SFX + musik (ducking) + subtitle + grading.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig, delayRender, continueRender, random} from 'remotion';
import type {PropsVideo} from '../shared/tipe';
import {ambilPreset, type PresetGaya} from '../shared/preset';
import {AdeganView} from './Adegan';
import {Subtitle} from './Subtitle';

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
    Promise.all([document.fonts.load(`800 60px "${font}"`), document.fonts.ready]).then(lanjut, lanjut);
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
      {aktif >= 0 ? (
        <Subtitle
          kata={props.adegan[aktif].kata}
          t={(frame - props.adegan[aktif].mulaiFrame - props.adegan[aktif].offsetAudioFrame) / fps}
          gaya={sb.subtitle}
          fps={fps}
        />
      ) : null}
      {aktif === 0 ? <Judul teks={sb.judul} f={frame} fps={fps} /> : null}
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
