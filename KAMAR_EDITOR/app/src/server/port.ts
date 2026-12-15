// Menyiapkan port dashboard tanpa merepotkan pengguna:
// - kalau port dipakai Kamar Editor LAMA (jendela lain / versi sebelum update) → yang lama dimatikan otomatis;
// - kalau dipakai program lain → pindah ke port kosong berikutnya.
import net from 'node:net';
import {execFileSync} from 'node:child_process';

export function portKosong(port: number): Promise<boolean> {
  return new Promise((ok) => {
    const s = net.createServer();
    s.once('error', () => ok(false));
    s.once('listening', () => s.close(() => ok(true)));
    s.listen(port);
  });
}

/** Apakah yang menjawab di port ini adalah Kamar Editor? */
async function kamarEditorDi(port: number): Promise<boolean> {
  for (const [jalur, kunci] of [['/api/meta', 'latar'], ['/api/status', 'root']] as const) {
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 6000);
      const r = await fetch(`http://127.0.0.1:${port}${jalur}`, {signal: ac.signal});
      clearTimeout(t);
      const j = (await r.json()) as Record<string, unknown>;
      if (j && typeof j === 'object' && kunci in j) return true;
    } catch {
      /* coba berikutnya */
    }
  }
  return false;
}

function pidPendengar(port: number): number[] {
  try {
    if (process.platform === 'win32') {
      const out = execFileSync('netstat', ['-ano', '-p', 'tcp'], {encoding: 'utf8', windowsHide: true});
      const pid = new Set<number>();
      for (const baris of out.split(/\r?\n/)) {
        const k = baris.trim().split(/\s+/);
        // status bisa diterjemahkan Windows (LISTENING/ABHÖREN/...), jadi kenali dari alamat tujuan kosong
        if (k.length >= 5 && new RegExp(`[:.]${port}$`).test(k[1]) && (/LISTEN/i.test(k[3]) || /^(0\.0\.0\.0|\[::\]):0$/.test(k[2]))) pid.add(Number(k[k.length - 1]));
      }
      return [...pid].filter((p) => p > 0 && p !== process.pid);
    }
    const out = execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], {encoding: 'utf8'});
    return out.split(/\s+/).map(Number).filter((p) => p > 0 && p !== process.pid);
  } catch {
    return [];
  }
}

function prosesNode(pid: number): boolean {
  try {
    if (process.platform === 'win32') {
      const out = execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], {encoding: 'utf8', windowsHide: true});
      return /node(\.exe)?/i.test(out);
    }
    const out = execFileSync('ps', ['-p', String(pid), '-o', 'comm='], {encoding: 'utf8'});
    return /node|tsx/i.test(out);
  } catch {
    return false;
  }
}

function matikan(pid: number) {
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {windowsHide: true, stdio: 'ignore'});
    else process.kill(pid, 'SIGTERM');
  } catch {
    /* sudah mati */
  }
}

async function tunggu(port: number, detik: number) {
  for (let i = 0; i < detik * 4; i++) {
    if (await portKosong(port)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

/** Kembalikan port yang siap dipakai (dashboard) + port untuk websocket pratinjau. */
export async function siapkanPort(awal: number): Promise<{port: number; hmr: number}> {
  let port = awal;
  if (!(await portKosong(port))) {
    if (await kamarEditorDi(port)) {
      console.log(`↻ Kamar Editor lama masih berjalan di port ${port} — ditutup otomatis supaya versi terbaru yang dipakai...`);
      for (const p of [...pidPendengar(port), ...pidPendengar(port + 1)]) if (prosesNode(p)) matikan(p);
      if (await tunggu(port, 8)) console.log('✔ Kamar Editor lama sudah ditutup.');
    }
    if (!(await portKosong(port))) {
      for (let p = awal + 5; p < awal + 60; p += 5) {
        if ((await portKosong(p)) && (await portKosong(p + 1))) {
          console.log(`ℹ Port ${awal} dipakai program lain — Kamar Editor memakai port ${p}.`);
          port = p;
          break;
        }
      }
    }
  }
  let hmr = port + 1;
  if (!(await portKosong(hmr))) {
    for (const p of pidPendengar(hmr)) if (prosesNode(p)) matikan(p);
    if (!(await tunggu(hmr, 3))) for (hmr = port + 2; hmr < port + 40 && !(await portKosong(hmr)); hmr++);
  }
  return {port, hmr};
}
