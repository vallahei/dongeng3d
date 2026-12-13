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

if [ ! -d "$DIR/app/node_modules" ] || [ "${1:-}" = "pasang" ]; then
  (cd app && npm install --no-fund --no-audit)
  (cd app && npm run siapkan) || true
fi
[ "${1:-}" = "pasang" ] && exit 0

PORT="$(grep -E '^PORT=' .env 2>/dev/null | cut -d= -f2 | tr -d '[:space:]' || true)"; PORT="${PORT:-3000}"
( sleep 6; if command -v open >/dev/null 2>&1; then open "http://localhost:$PORT"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:$PORT" >/dev/null 2>&1; fi ) &
cd app && exec npm run studio
