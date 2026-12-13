// Cahaya berpendar lembut (radial gradient) — dipakai untuk kristal, api, pusaka, dll.
import React from 'react';

export const Pendar: React.FC<{cx?: number; cy?: number; rx: number; ry?: number; warna: string; op?: number}> = ({cx = 0, cy = 0, rx, ry, warna, op = 1}) => {
  const id = `pendar-${warna.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <g opacity={op}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={warna} stopOpacity={0.75} />
          <stop offset="0.4" stopColor={warna} stopOpacity={0.3} />
          <stop offset="1" stopColor={warna} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry ?? rx} fill={`url(#${id})`} />
    </g>
  );
};
