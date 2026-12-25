$ErrorActionPreference = "Stop"

$IosDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $IosDir
$WwwDir = Join-Path $IosDir "Phantom\www"

if (Test-Path $WwwDir) {
    Remove-Item -Recurse -Force $WwwDir
}
New-Item -ItemType Directory -Force -Path $WwwDir | Out-Null

foreach ($file in @("index.html", "styles.css", "icons.js", "qr.js", "app.js", "manifest.json")) {
    $src = Join-Path $RootDir $file
    if (Test-Path $src) {
        Copy-Item -Force $src (Join-Path $WwwDir $file)
    }
}

$FontsSrc = Join-Path $RootDir "fonts"
if (Test-Path $FontsSrc) {
    $FontsDst = Join-Path $WwwDir "fonts"
    New-Item -ItemType Directory -Force -Path $FontsDst | Out-Null
    Copy-Item -Recurse -Force (Join-Path $FontsSrc "*") $FontsDst
}

$ImgAssetsSrc = Join-Path $RootDir "assets"
if (Test-Path $ImgAssetsSrc) {
    $ImgAssetsDst = Join-Path $WwwDir "assets"
    New-Item -ItemType Directory -Force -Path $ImgAssetsDst | Out-Null
    Copy-Item -Recurse -Force (Join-Path $ImgAssetsSrc "*") $ImgAssetsDst
}

Write-Host "[iOS] Web assets, fonts & artwork synced to ios/Phantom/www"
