// Menemukan FFmpeg/FFprobe tanpa perlu instal manual.
// Urutan: FFMPEG_PATH/FFPROBE_PATH di .env → FFmpeg di PATH sistem → FFmpeg bawaan Remotion
// (ikut terunduh otomatis bersama `npm install`, paket @remotion/compositor-<os>-<cpu>).
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const exe = process.platform === 'win32' ? '.exe' : '';

export interface Alat {
  ffmpeg: string;
  ffprobe: string;
  env: NodeJS.ProcessEnv;
  sumber: 'env' | 'sistem' | 'remotion';
}

function bisaJalan(cmd: string, env: NodeJS.ProcessEnv = process.env): boolean {
  try {
    return spawnSync(cmd, ['-version'], {env, stdio: 'ignore', windowsHide: true}).status === 0;
  } catch {
    return false;
  }
}

function paketCompositor(): string[] {
  const {platform, arch} = process;
  if (platform === 'win32') return ['@remotion/compositor-win32-x64-msvc'];
  if (platform === 'darwin') return [`@remotion/compositor-darwin-${arch}`];
  return [`@remotion/compositor-linux-${arch}-gnu`, `@remotion/compositor-linux-${arch}-musl`];
}

let cache: Alat | null | undefined;

export function cariAlat(): Alat | null {
  if (cache !== undefined) return cache;
  const f = process.env.FFMPEG_PATH?.trim();
  const p = process.env.FFPROBE_PATH?.trim();
  if (f && p && bisaJalan(f) && bisaJalan(p)) return (cache = {ffmpeg: f, ffprobe: p, env: process.env, sumber: 'env'});
  if (bisaJalan('ffmpeg') && bisaJalan('ffprobe')) return (cache = {ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', env: process.env, sumber: 'sistem'});
  for (const nama of paketCompositor()) {
    let dir: string;
    try {
      dir = path.dirname(require.resolve(`${nama}/package.json`));
    } catch {
      continue;
    }
    const ffmpeg = path.join(dir, `ffmpeg${exe}`);
    const ffprobe = path.join(dir, `ffprobe${exe}`);
    if (!fs.existsSync(ffmpeg) || !fs.existsSync(ffprobe)) continue;
    const env = {
      ...process.env,
      LD_LIBRARY_PATH: [dir, process.env.LD_LIBRARY_PATH].filter(Boolean).join(path.delimiter),
      DYLD_LIBRARY_PATH: [dir, process.env.DYLD_LIBRARY_PATH].filter(Boolean).join(path.delimiter),
      PATH: [dir, process.env.PATH].filter(Boolean).join(path.delimiter),
    };
    if (bisaJalan(ffmpeg, env)) return (cache = {ffmpeg, ffprobe, env, sumber: 'remotion'});
  }
  return (cache = null);
}

// ───────────────────── Browser untuk render ─────────────────────
// Urutan: REMOTION_BROWSER di .env → Chrome Headless Shell yang diunduh Remotion (node_modules/.remotion)
// → Chrome/Edge/Chromium yang sudah terpasang di komputer → biarkan Remotion mengunduh sendiri.
export interface Browser {
  path?: string;
  chromeMode?: 'headless-shell' | 'chrome-for-testing';
  sumber: 'env' | 'remotion' | 'sistem' | 'unduh';
}

function modeUntuk(p: string): Browser['chromeMode'] {
  return /headless[-_]shell/i.test(path.basename(p)) || /headless[-_]shell/i.test(p) ? 'headless-shell' : 'chrome-for-testing';
}

function cariFile(dir: string, nama: string[], kedalaman: number): string | null {
  if (kedalaman < 0 || !fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (e.isFile() && nama.includes(e.name)) return p;
    if (e.isDirectory()) {
      const r = cariFile(p, nama, kedalaman - 1);
      if (r) return r;
    }
  }
  return null;
}

function browserSistem(): string | null {
  const calon: string[] = [];
  if (process.platform === 'win32') {
    const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean) as string[];
    for (const d of pf) {
      calon.push(path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      calon.push(path.join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
      calon.push(path.join(d, 'Chromium', 'Application', 'chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    calon.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    );
  } else {
    for (const d of (process.env.PATH ?? '').split(path.delimiter)) {
      for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) calon.push(path.join(d, n));
    }
  }
  return calon.find((p) => fs.existsSync(p)) ?? null;
}

export function folderBrowserRemotion(): string {
  return path.join(path.dirname(require.resolve('@remotion/renderer/package.json')), '..', '..', '.remotion');
}

export function cariBrowser(): Browser {
  const env = process.env.REMOTION_BROWSER?.trim();
  if (env) return {path: env, chromeMode: modeUntuk(env), sumber: 'env'};
  const unduhan = cariFile(path.join(folderBrowserRemotion(), 'chrome-headless-shell'), ['chrome-headless-shell', 'chrome-headless-shell.exe'], 4);
  if (unduhan) return {sumber: 'remotion'};
  const sistem = browserSistem();
  if (sistem) return {path: sistem, chromeMode: 'chrome-for-testing', sumber: 'sistem'};
  return {sumber: 'unduh'};
}
