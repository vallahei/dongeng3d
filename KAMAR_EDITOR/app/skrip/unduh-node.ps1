# Mengunduh Node.js 22 portabel (zip resmi nodejs.org) ke KAMAR_EDITOR\alat\node.
# Dipanggil oleh MULAI.bat bila Node.js 20+ belum terpasang. Kompatibel Windows PowerShell 5.1.
param([Parameter(Mandatory = $true)][string]$Root)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$base = 'https://nodejs.org/dist/latest-v22.x'
$arch = 'x64'
if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { $arch = 'arm64' }

$daftar = (Invoke-WebRequest -UseBasicParsing "$base/SHASUMS256.txt").Content
$pola = "node-v[0-9.]+-win-$arch\.zip$"
$baris = ($daftar -split "`n" | Where-Object { $_.Trim() -match $pola } | Select-Object -First 1)
if (-not $baris) { throw "Berkas Node.js untuk win-$arch tidak ditemukan" }
$bagian = $baris.Trim() -split '\s+'
$sum = $bagian[0].ToLower()
$file = $bagian[1]

$tmp = Join-Path $Root 'cache\tmp'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$zip = Join-Path $tmp $file
Write-Host "  mengunduh $file ..."
Invoke-WebRequest -UseBasicParsing "$base/$file" -OutFile $zip

$hash = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
if ($hash -ne $sum) { Remove-Item $zip -Force; throw 'Checksum Node.js tidak cocok (unduhan rusak), coba lagi' }

$alat = Join-Path $Root 'alat'
New-Item -ItemType Directory -Force -Path $alat | Out-Null
$tujuan = Join-Path $alat 'node'
if (Test-Path $tujuan) { Remove-Item -Recurse -Force $tujuan }
Expand-Archive -Path $zip -DestinationPath $alat -Force
Rename-Item -Path (Join-Path $alat ($file -replace '\.zip$', '')) -NewName 'node'
Remove-Item $zip -Force
Write-Host "  Node.js tersimpan di $tujuan"
