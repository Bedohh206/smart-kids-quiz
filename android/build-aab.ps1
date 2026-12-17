$ErrorActionPreference = 'Stop'

$requiredVariables = @(
    'KEYSTORE_PATH',
    'KEYSTORE_PASSWORD',
    'KEY_ALIAS',
    'KEY_PASSWORD'
)
$missingVariables = @($requiredVariables | Where-Object {
    [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($_))
})
if ($missingVariables.Count -gt 0) {
    throw "Set these environment variables before building a release bundle: $($missingVariables -join ', ')."
}

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$keystorePath = [System.IO.Path]::GetFullPath($env:KEYSTORE_PATH)
$repositoryPrefix = $repositoryRoot.TrimEnd('\') + '\'
if ($keystorePath.StartsWith($repositoryPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Keep the release keystore outside the repository.'
}
if (-not (Test-Path -LiteralPath $keystorePath -PathType Leaf)) {
    throw 'KEYSTORE_PATH must point to an existing keystore file.'
}

$androidStudioJbr = 'C:\Program Files\Android\Android Studio\jbr'
if (Test-Path -LiteralPath (Join-Path $androidStudioJbr 'bin\java.exe')) {
    $env:JAVA_HOME = $androidStudioJbr
}
if ([string]::IsNullOrWhiteSpace($env:JAVA_HOME) -or
    -not (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    throw 'Set JAVA_HOME to a valid JDK 21 installation (Android Studio JBR is recommended).'
}
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

$sdkCandidates = @()
if (-not [string]::IsNullOrWhiteSpace($env:ANDROID_HOME)) {
    $sdkCandidates += $env:ANDROID_HOME
}
if (-not [string]::IsNullOrWhiteSpace($env:ANDROID_SDK_ROOT)) {
    $sdkCandidates += $env:ANDROID_SDK_ROOT
}
if (-not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) {
    $sdkCandidates += Join-Path $env:LOCALAPPDATA 'Android\Sdk'
}
$androidSdk = $sdkCandidates |
    Where-Object { Test-Path -LiteralPath (Join-Path $_ 'platforms') -PathType Container } |
    Select-Object -First 1
if ([string]::IsNullOrWhiteSpace($androidSdk)) {
    throw 'Set ANDROID_HOME or ANDROID_SDK_ROOT to a valid Android SDK directory.'
}
$env:ANDROID_HOME = $androidSdk
$env:ANDROID_SDK_ROOT = $androidSdk

Push-Location $repositoryRoot
try {
    Write-Host 'Building and syncing the web app for Android...' -ForegroundColor Cyan
    npm run build:android
    if ($LASTEXITCODE -ne 0) {
        throw 'The Android web build or Capacitor sync failed.'
    }

    Push-Location (Join-Path $repositoryRoot 'android')
    try {
        Write-Host 'Building the signed Android App Bundle...' -ForegroundColor Cyan
        & .\gradlew.bat bundleRelease
        if ($LASTEXITCODE -ne 0) {
            throw 'Gradle failed to build the Android App Bundle.'
        }
    }
    finally {
        Pop-Location
    }
}
finally {
    Pop-Location
}

$aabPath = Join-Path $repositoryRoot 'android\app\build\outputs\bundle\release\app-release.aab'
if (-not (Test-Path -LiteralPath $aabPath -PathType Leaf)) {
    throw 'Gradle completed without producing the expected Android App Bundle.'
}

$aab = Get-Item -LiteralPath $aabPath
Write-Host "Release bundle ready: $($aab.FullName)" -ForegroundColor Green
Write-Host "Size: $([math]::Round($aab.Length / 1MB, 2)) MB"
