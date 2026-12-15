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
  echo X Pembaruan gagal. Periksa koneksi internet lalu coba lagi. Data Anda tidak berubah.
  pause
  exit /b 1
)
echo.
echo V Selesai diperbarui. Sekarang jalankan MULAI.bat atau PENULIS-NASKAH.bat.
pause
