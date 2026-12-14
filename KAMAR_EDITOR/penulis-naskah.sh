#!/usr/bin/env bash
# PENULIS NASKAH — macOS & Linux. Sama seperti mulai.sh, tetapi langsung membuka halaman Penulis Naskah.
cd "$(dirname "$0")" && BUKA_HALAMAN=naskah exec bash mulai.sh "$@"
