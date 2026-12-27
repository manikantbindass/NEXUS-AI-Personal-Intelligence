# Windows release build. Supply the signing password through NEXUS_SIGN_PASS.
param(
    [Parameter(Mandatory)][string]$JavaHome,
    [Parameter(Mandatory)][string]$BuildTools,
    [Parameter(Mandatory)][string]$AndroidJar,
    [Parameter(Mandatory)][string]$KeyStore
)
$ErrorActionPreference = 'Stop'
if (!$env:NEXUS_SIGN_PASS) { throw 'Missing signing password' }
$bin = Join-Path (Resolve-Path $JavaHome) 'bin'
$tools = (Resolve-Path $BuildTools).Path
$platform = (Resolve-Path $AndroidJar).Path
$store = (Resolve-Path $KeyStore).Path
$signer = Join-Path $tools 'lib/apksigner.jar'
$out = Join-Path $PSScriptRoot ('build/' + [guid]::NewGuid().ToString('N'))
$classes = Join-Path $out 'classes'
[IO.Directory]::CreateDirectory($classes) | Out-Null
function Invoke-AndroidTool($exe) {
    & $exe @args
    if ($LASTEXITCODE) { throw "Android build failed at $exe" }
}
Push-Location -LiteralPath $out
try {
    Invoke-AndroidTool "$tools/aapt2.exe" compile --dir "$PSScriptRoot/res" -o res.zip
    Invoke-AndroidTool "$tools/aapt2.exe" link -I $platform --manifest "$PSScriptRoot/AndroidManifest.xml" -o raw.apk res.zip
    Invoke-AndroidTool "$bin/javac.exe" --release 8 -encoding UTF-8 -cp $platform -d $classes "$PSScriptRoot/src/MainActivity.java"
    Invoke-AndroidTool "$bin/jar.exe" --create --file classes.jar -C $classes .
    Invoke-AndroidTool "$bin/java.exe" -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --lib $platform --min-api 26 --output $out classes.jar
    Invoke-AndroidTool "$tools/aapt.exe" add raw.apk classes.dex
    Invoke-AndroidTool "$tools/zipalign.exe" -f -p 4 raw.apk aligned.apk
    $apk = 'NEXUS-AI-0.13.0.apk'
    Invoke-AndroidTool "$bin/java.exe" -jar $signer sign --ks $store --ks-key-alias nexus --ks-pass env:NEXUS_SIGN_PASS --out $apk aligned.apk
    Invoke-AndroidTool "$bin/java.exe" -jar $signer verify --verbose --print-certs $apk
    Invoke-AndroidTool "$tools/zipalign.exe" -c 4 $apk
    Invoke-AndroidTool "$tools/aapt.exe" dump badging $apk | Select-String 'package:|sdkVersion|targetSdkVersion|launchable-activity|uses-permission'
    $digest = (Get-FileHash -Algorithm SHA256 $apk).Hash.ToLowerInvariant()
    "$digest  $apk" | Set-Content -Encoding ascii SHA256SUMS.txt
    Write-Output "Verified release files in $out"
} finally {
    Pop-Location
}
