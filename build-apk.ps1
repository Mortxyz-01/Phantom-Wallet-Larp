$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AndroidDir = Join-Path $RootDir "android"
$AssetsWww = Join-Path $AndroidDir "app\src\main\assets\www"

# 1. Sync latest web assets into Android assets/www
New-Item -ItemType Directory -Force -Path $AssetsWww | Out-Null
foreach ($file in @("index.html", "styles.css", "icons.js", "qr.js", "app.js", "manifest.json")) {
    Copy-Item -Force (Join-Path $RootDir $file) (Join-Path $AssetsWww $file)
}
$FontsSrc = Join-Path $RootDir "fonts"
if (Test-Path $FontsSrc) {
    $FontsDst = Join-Path $AssetsWww "fonts"
    New-Item -ItemType Directory -Force -Path $FontsDst | Out-Null
    Copy-Item -Force (Join-Path $FontsSrc "*") $FontsDst
}
$ImgAssetsSrc = Join-Path $RootDir "assets"
if (Test-Path $ImgAssetsSrc) {
    $ImgAssetsDst = Join-Path $AssetsWww "assets"
    New-Item -ItemType Directory -Force -Path $ImgAssetsDst | Out-Null
    Copy-Item -Force (Join-Path $ImgAssetsSrc "*") $ImgAssetsDst
}
Write-Host "[1/3] Web assets, fonts & artwork synced to android/app/src/main/assets/www"

# 2. Configure JDK 21 & Android SDK
$Jdk21 = "$env:USERPROFILE\.gradle\jdks\eclipse_adoptium-21-amd64-windows.2"
if (Test-Path "$Jdk21\bin\java.exe") {
    $env:JAVA_HOME = $Jdk21
    $env:PATH = "$Jdk21\bin;$env:PATH"
}
if (-not $env:ANDROID_HOME -and (Test-Path "$env:LOCALAPPDATA\Android\Sdk")) {
    $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
}

# 3. Check optional local release signing configuration
$SigningProperties = Join-Path $AndroidDir "keystore.properties"
if (-not (Test-Path $SigningProperties)) {
    Write-Warning "No local signing config found. The release APK will be unsigned."
}

# 4. Run Gradle assembleRelease
Write-Host "[3/3] Building Android Release APK..."
Push-Location $AndroidDir
try {
    $GradleWrapper = Join-Path $AndroidDir "gradlew.bat"
    if (Test-Path $GradleWrapper) {
        & $GradleWrapper assembleRelease --no-daemon
    } else {
        $CachedGradle = Get-ChildItem "$env:USERPROFILE\.gradle\wrapper\dists\gradle-8.10.2-all" -Recurse -Filter "gradle.bat" | Select-Object -First 1 -ExpandProperty FullName
        & $CachedGradle wrapper --gradle-version 8.10.2 --no-daemon
        & (Join-Path $AndroidDir "gradlew.bat") assembleRelease --no-daemon
    }
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed with exit code $LASTEXITCODE" }
} finally {
    Pop-Location
}

$BuiltApk = Join-Path $AndroidDir "app\build\outputs\apk\release\app-release.apk"
$OutApk = Join-Path $RootDir "Phantom.apk"
Copy-Item -Force $BuiltApk $OutApk
$SizeMB = [Math]::Round((Get-Item $OutApk).Length / 1MB, 2)
Write-Host "SUCCESS! APK ready at: $OutApk ($SizeMB MB)"
