@echo off
setlocal EnableExtensions
chcp 65001 >nul
title KAMAR EDITOR
rem KAMAR EDITOR - klik dua kali untuk Windows.
rem Mengunduh otomatis semua yang dibutuhkan (Node.js portabel bila belum ada, paket aplikasi,
rem FFmpeg, browser render) ke DALAM folder ini, lalu membuka studio di http://localhost:3000.
rem   MULAI.bat          -> siapkan (bila perlu) + buka studio
rem   MULAI.bat pasang   -> hanya unduh/siapkan semuanya

cd /d "%~dp0"
set "DIR=%CD%"
set "TMPDIR=%DIR%\cache\tmp"
set "TEMP=%TMPDIR%"
set "TMP=%TMPDIR%"
if not exist "%TMPDIR%" mkdir "%TMPDIR%"
if not exist "%DIR%\alat" mkdir "%DIR%\alat"

if exist "%DIR%\alat\node\node.exe" set "PATH=%DIR%\alat\node;%PATH%"

set "NODE_OK="
where node >nul 2>nul && node -e "process.exit(+process.versions.node.split('.')[0]>=20?0:1)" && set "NODE_OK=ya"
if not "%NODE_OK%"=="ya" (
  echo ... Node.js 20+ belum ada - mengunduh Node.js portabel ke alat\node
  powershell -NoProfile -ExecutionPolicy Bypass -File "%DIR%\app\skrip\unduh-node.ps1" -Root "%DIR%"
  if errorlevel 1 (
    echo X Gagal mengunduh Node.js. Periksa koneksi internet lalu coba lagi.
    pause
    exit /b 1
  )
  set "PATH=%DIR%\alat\node;%PATH%"
)

set "PASANG="
if not exist "%DIR%\app\node_modules\.bin\tsx.cmd" set "PASANG=1"
if not exist "%DIR%\app\node_modules\remotion\package.json" set "PASANG=1"
if not exist "%DIR%\app\node_modules\@fontsource\amiri\package.json" set "PASANG=1"
if /i "%~1"=="pasang" set "PASANG=1"
if exist "%DIR%\cache\perlu-pasang" set "PASANG=1"
if not defined PASANG goto :sesudah_pasang
echo.
echo Memasang paket aplikasi... (beberapa menit, JANGAN tutup jendela ini)
pushd app
set /a COBA=0
:ulang_pasang
set /a COBA+=1
call npm install --no-fund --no-audit --include=dev
if not errorlevel 1 goto :pasang_ok
if %COBA% GEQ 3 goto :pasang_gagal
echo.
echo ! Pemasangan terputus (percobaan %COBA% dari 3). Mencoba lagi dalam 10 detik...
timeout /t 10 /nobreak >nul
goto :ulang_pasang
:pasang_gagal
echo.
echo X Pemasangan paket gagal 3 kali. Biasanya karena:
echo   - koneksi internet putus-putus: coba lagi nanti / pakai jaringan lain
echo   - antivirus mengunci file: tunggu sebentar lalu klik MULAI lagi
echo   - lokasi folder terlalu panjang: pindahkan folder KAMAR_EDITOR ke C:\KAMAR_EDITOR
popd
pause
exit /b 1
:pasang_ok
if exist "%DIR%\cache\perlu-pasang" del /q "%DIR%\cache\perlu-pasang"
call npm run siapkan
popd
:sesudah_pasang

if /i "%~1"=="pasang" (
  pause
  exit /b 0
)

echo.
echo Menyalakan studio... browser akan terbuka sendiri. JANGAN tutup jendela ini.
set "BUKA_BROWSER=1"
cd app
call npm run studio
pause
