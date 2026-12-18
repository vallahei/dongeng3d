# Memperbarui KAMAR EDITOR ke versi terbaru TANPA menyentuh data Anda.
# Yang TIDAK disentuh: .env, proyek\, naskah\, cache\, alat\, log\, app\node_modules\, dan karakter pustaka buatan Anda.
# Dipanggil oleh PERBARUI.bat. Kompatibel Windows PowerShell 5.1.
param([Parameter(Mandatory = $true)][string]$Root)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$url = 'https://github.com/vallahei/dongeng3d/archive/refs/heads/claude/cool-euler-zjlaxp.zip'
# Unduhan disimpan di folder TEMP Windows dengan nama unik: file sisa pembaruan sebelumnya yang
# terkunci (antivirus, jendela lain yang masih terbuka) tidak lagi membuat pembaruan gagal.
$tmp = Join-Path ([IO.Path]::GetTempPath()) ("kamar-editor-" + (Get-Date -Format 'yyyyMMddHHmmss') + "-" + $PID)
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$zip = Join-Path $tmp 'kamar-editor-terbaru.zip'
$ekstrak = Join-Path $tmp 'kamar-editor-terbaru'
# Bersihkan sisa lama di cache\tmp bila bisa (diabaikan bila masih terkunci).
Remove-Item (Join-Path $Root 'cache\tmp\kamar-editor-terbaru*') -Recurse -Force -ErrorAction SilentlyContinue

Write-Host '  mengunduh versi terbaru ...'
$berhasil = $false
for ($i = 1; $i -le 3 -and -not $berhasil; $i++) {
  try {
    Invoke-WebRequest -UseBasicParsing $url -OutFile $zip
    $berhasil = $true
  } catch {
    Write-Host "  percobaan $i gagal: $($_.Exception.Message)"
    try {
      (New-Object Net.WebClient).DownloadFile($url, $zip)
      $berhasil = $true
    } catch { Start-Sleep -Seconds (3 * $i) }
  }
}
if (-not $berhasil) { throw 'Tidak bisa mengunduh versi terbaru. Periksa koneksi internet, lalu coba lagi.' }
Write-Host '  membuka zip ...'
Expand-Archive -Path $zip -DestinationPath $ekstrak -Force

$sumber = Get-ChildItem -Path $ekstrak -Directory -Recurse -Filter 'KAMAR_EDITOR' | Select-Object -First 1
if (-not $sumber) { throw 'Folder KAMAR_EDITOR tidak ditemukan di dalam zip.' }
$src = $sumber.FullName

$pkgLama = ''
$pkgFile = Join-Path $Root 'app\package.json'
if (Test-Path $pkgFile) { $pkgLama = (Get-FileHash $pkgFile).Hash }

# Salin file aplikasi. Folder data Anda dikecualikan; tidak ada yang dihapus.
Write-Host '  memasang file aplikasi baru (data Anda tidak disentuh) ...'
$kecuali = @('proyek', 'naskah', 'cache', 'alat', 'log', 'node_modules', 'rilis')
& robocopy $src $Root /E /XD @($kecuali | ForEach-Object { Join-Path $src $_ }) (Join-Path $src 'app\node_modules') /XF '.env' /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Gagal menyalin file (robocopy kode $LASTEXITCODE)." }

# Proyek & naskah contoh hanya ditambahkan bila belum ada (tidak menimpa milik Anda).
foreach ($f in @('proyek', 'naskah')) {
  $s = Join-Path $src $f
  if (Test-Path $s) { & robocopy $s (Join-Path $Root $f) /E /XC /XN /XO /NFL /NDL /NJH /NJS /NP | Out-Null }
}
foreach ($f in @('log')) {
  $s = Join-Path $src $f
  if (Test-Path $s) { & robocopy $s (Join-Path $Root $f) /E /XC /XN /XO /NFL /NDL /NJH /NJS /NP | Out-Null }
}

if ((Get-FileHash $pkgFile).Hash -ne $pkgLama) {
  New-Item -ItemType File -Force -Path (Join-Path $Root 'cache\perlu-pasang') | Out-Null
  Write-Host '  daftar paket berubah: paket akan dipasang ulang saat MULAI dijalankan.'
}
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
$global:LASTEXITCODE = 0
Write-Host '  selesai.'
exit 0
