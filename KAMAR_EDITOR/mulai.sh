#!/usr/bin/env bash
# KAMAR EDITOR — sekali klik untuk macOS & Linux.
# Mengunduh otomatis semua yang dibutuhkan (Node.js portabel bila belum ada, paket aplikasi,
# FFmpeg, browser render) ke DALAM folder ini, lalu membuka studio di http://localhost:3000.
#   bash mulai.sh            → siapkan (bila perlu) + buka studio
#   bash mulai.sh pasang     → hanya unduh/siapkan semuanya
set -euo pipefail
cd "$(dirname "$0")"
DIR="$(pwd)"
export TMPDIR="$DIR/cache/tmp"
mkdir -p "$TMPDIR" "$DIR/alat"

ver_ok() { # Node >= 20?
  command -v node >/dev/null 2>&1 && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]
}

if [ -x "$DIR/alat/node/bin/node" ]; then export PATH="$DIR/alat/node/bin:$PATH"; fi

if ! ver_ok; then
  echo "… Node.js 20+ belum ada — mengunduh Node.js portabel ke alat/node"
  case "$(uname -s)" in Darwin) OS=darwin; EXT=tar.gz ;; Linux) OS=linux; EXT=tar.xz ;; *) echo "✖ Sistem tidak dikenal"; exit 1 ;; esac
  case "$(uname -m)" in x86_64|amd64) ARCH=x64 ;; arm64|aarch64) ARCH=arm64 ;; *) echo "✖ CPU tidak didukung: $(uname -m)"; exit 1 ;; esac
  BASE="https://nodejs.org/dist/latest-v22.x"
  if command -v curl >/dev/null 2>&1; then GET="curl -fsSL"; GETO="curl -fL --progress-bar -o"; else GET="wget -qO-"; GETO="wget -q --show-progress -O"; fi
  LINE="$($GET "$BASE/SHASUMS256.txt" | grep " node-v.*-$OS-$ARCH.$EXT\$")"
  SUM="${LINE%% *}"; FILE="${LINE##* }"
  $GETO "$TMPDIR/$FILE" "$BASE/$FILE"
  if command -v sha256sum >/dev/null 2>&1; then GOT="$(sha256sum "$TMPDIR/$FILE" | cut -d' ' -f1)"; else GOT="$(shasum -a 256 "$TMPDIR/$FILE" | cut -d' ' -f1)"; fi
  [ "$GOT" = "$SUM" ] || { echo "✖ Checksum Node.js tidak cocok, unduhan rusak. Coba lagi."; rm -f "$TMPDIR/$FILE"; exit 1; }
  rm -rf "$DIR/alat/node" && mkdir -p "$DIR/alat/node"
  tar -xf "$TMPDIR/$FILE" -C "$DIR/alat/node" --strip-components=1
  rm -f "$TMPDIR/$FILE"
  export PATH="$DIR/alat/node/bin:$PATH"
  echo "✔ Node.js $(node -v) siap (alat/node)"
fi

if [ ! -x "$DIR/app/node_modules/.bin/tsx" ] || [ ! -f "$DIR/app/node_modules/remotion/package.json" ] || [ "${1:-}" = "pasang" ]; then
  echo "Memasang paket aplikasi… (beberapa menit, jangan tutup jendela ini)"
  ok=0
  for coba in 1 2 3; do
    if (cd app && npm install --no-fund --no-audit --include=dev); then ok=1; break; fi
    echo "! Pemasangan terputus (percobaan $coba dari 3). Mencoba lagi dalam 10 detik…"; sleep 10
  done
  [ "$ok" = 1 ] || { echo "✖ Pemasangan paket gagal 3 kali. Periksa koneksi internet lalu jalankan lagi."; exit 1; }
  (cd app && npm run siapkan) || true
fi
[ "${1:-}" = "pasang" ] && exit 0

echo "Menyalakan studio… browser akan terbuka sendiri. Jangan tutup jendela ini."
export BUKA_BROWSER=1
cd app && exec npm run studio
