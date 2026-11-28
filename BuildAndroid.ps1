$ErrorActionPreference = 'Continue'
$env:JAVA_HOME = 'C:\Program Files\Unity\Hub\Editor\6000.3.28f1\Editor\Data\PlaybackEngines\AndroidPlayer\OpenJDK'
$env:ANDROID_HOME = 'C:\Users\ADMIN\AppData\Local\Android\Sdk'
$env:CMAKE_BUILD_PARALLEL_LEVEL = '2'
$env:NODE_ENV = 'production'

$appDir = 'D:\nghephat-app'
$outDir = Join-Path $appDir 'Builds'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Write-Host 'Dang bien dich Nghe Phat Android (APK + AAB)...' -ForegroundColor Cyan
Set-Location (Join-Path $appDir 'android')
& .\gradlew.bat bundleRelease assembleRelease --no-daemon --max-workers=2 '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a' *> (Join-Path $appDir 'android\build_release.log')
$code = $LASTEXITCODE
& .\gradlew.bat --stop *> $null

$apk = Join-Path $appDir 'android\app\build\outputs\apk\release\app-release.apk'
$aab = Join-Path $appDir 'android\app\build\outputs\bundle\release\app-release.aab'

if ($code -ne 0 -or -not (Test-Path $apk) -or -not (Test-Path $aab)) {
    Write-Host "Build failed with code $code. Check android\build_release.log" -ForegroundColor Red
    Get-Content (Join-Path $appDir 'android\build_release.log') -Tail 45
    exit 1
}

$dstApk = Join-Path $outDir 'NghePhat-1-0-0.apk'
$dstAab = Join-Path $outDir 'NghePhat-1-0-0.aab'
Copy-Item $apk $dstApk -Force
Copy-Item $aab $dstAab -Force
Write-Host "HOAN TAT BUILD ANDROID! APK: $dstApk | AAB: $dstAab" -ForegroundColor Green
