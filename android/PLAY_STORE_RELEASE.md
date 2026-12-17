# Google Play release preparation

This project uses a native Capacitor Android app with application ID
`com.smartkidsquiz.app`. Keep that ID unchanged. The configured `versionCode`
is `6`, higher than the highest previously uploaded code (`5`) reported from
Play Console. Confirm no newer upload has occurred before uploading.

## Target SDK and edge-to-edge

The Android project compiles and targets API 36, meeting Google Play's API 36
requirement for app updates submitted from August 31, 2026. `MainActivity`
extends Capacitor's `BridgeActivity`; Capacitor registers `SystemBars` with CSS
inset handling by default. Because the web viewport does not set
`viewport-fit=cover`, Capacitor applies system-bar insets as WebView padding to
keep content clear of status and navigation bars.

## Build a signed App Bundle on Windows

Use JDK 21 (Android Studio's JBR is supported) and an installed Android SDK.
Use the existing upload keystore for this Play Console listing. Do not generate
a replacement key.

The script requires these process environment variables:

- `KEYSTORE_PATH` — absolute path to the existing upload keystore, outside this
  repository.
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

It locates the Android SDK from `ANDROID_HOME`, `ANDROID_SDK_ROOT`, or the
standard `%LOCALAPPDATA%\Android\Sdk` directory.

In a PowerShell session at the repository root, enter the path, alias, and
passwords interactively. Password input is masked and the values are kept only
in that session; do not use `setx`, put them in a command, or save them in a
project file. Set `JAVA_HOME` to Android Studio's JBR before certificate
verification:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:KEYSTORE_PATH = Read-Host 'Absolute path to the existing upload keystore'
$env:KEY_ALIAS = Read-Host 'Existing upload-key alias'
$storePointer = [IntPtr]::Zero
$keyPointer = [IntPtr]::Zero
$storeSecret = Read-Host 'Keystore password' -AsSecureString
$keySecret = Read-Host 'Key password' -AsSecureString
try {
    $storePointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($storeSecret)
    $keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($keySecret)
    $env:KEYSTORE_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($storePointer)
    $env:KEY_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)
} finally {
    if ($storePointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($storePointer)
    }
    if ($keyPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
    }
}
```

Keep the keystore outside the repository and restrict access to your Windows
account. The build script refuses paths inside the repository and does not
print signing credentials.

## Verify the upload certificate

Run `keytool` with the same keystore and alias. It prompts for the keystore
password without placing it in command history:

```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -list -v -keystore "$env:KEYSTORE_PATH" -alias "$env:KEY_ALIAS"
```

Compare the displayed SHA-256 certificate fingerprint with the **Upload key
certificate** in Play Console under **App integrity / App signing**. Do not
compare against the separate app-signing certificate.

## Build the bundle

Run this from the repository root. The `finally` block clears process
credentials even if the build fails:

```powershell
try {
    .\android\build-aab.ps1
} finally {
    Remove-Item Env:KEYSTORE_PATH, Env:KEYSTORE_PASSWORD, Env:KEY_ALIAS, Env:KEY_PASSWORD -ErrorAction SilentlyContinue
}
```

The signed bundle is written to:

`android/app/build/outputs/bundle/release/app-release.aab`

The batch wrapper `android/build-aab.bat` delegates to the same checks. Release
signing fails if credentials are incomplete, the keystore is missing or inside
the repository, or no key is configured.

Keystore files, key files, signing property files, and local `.env.*` files are
ignored by Git. The existing `smart-kids-quiz.keystore` is being removed from
the Git index only; its local file is preserved. Earlier Git history is not
rewritten.

## Public Git history exposure

The GitHub repository is public, and `smart-kids-quiz.keystore` appears in
commit `1a5cccfc` (2025-12-29). If its certificate matches the current Play
upload-key certificate, treat that upload key as exposed and do not use it to
sign a release. With Play App Signing enabled, request an upload-key reset in
Play Console and register a new upload key. No replacement key has been
generated and no history rewrite has been performed.

## Play Console submission

Creating the bundle does not submit it. Play Console access and explicit
approval are required to upload or publish it.
