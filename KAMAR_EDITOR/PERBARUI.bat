@echo off
setlocal EnableExtensions
chcp 65001 >nul
title KAMAR EDITOR - Perbarui
rem Memperbarui KAMAR EDITOR ke versi terbaru. Proyek, naskah, .env, dan karakter Anda TIDAK hilang.
cd /d "%~dp0"
echo.
echo Memperbarui KAMAR EDITOR ke versi terbaru...
echo (proyek, naskah, .env, dan karakter Anda tetap aman)
echo Tutup dulu jendela hitam KAMAR EDITOR yang lain bila masih terbuka.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0app\skrip\perbarui.ps1" -Root "%~dp0."
if errorlevel 1 (
  echo.
  echo X Pembaruan gagal (lihat pesan merah di atas). Data Anda tidak berubah.
echo   - Tutup semua jendela KAMAR EDITOR lain, lalu jalankan PERBARUI.bat lagi.
echo   - Masih gagal? Hapus folder cache\tmp di folder ini, lalu coba lagi.
  pause
  exit /b 1
)
echo.
echo V Selesai diperbarui. Sekarang jalankan MULAI.bat atau PENULIS-NASKAH.bat.
pause
