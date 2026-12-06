# Android setup

Application id: `com.castmatrix.promptify`.

The React Native template initially placed Kotlin sources under `java/com/com.castmatrix.promptify` while the package declaration was `com.castmatrix.promptify`. The sources now live in `android/app/src/main/java/com/castmatrix/promptify`.

## Build

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:PATH = "$env:LOCALAPPDATA\node22;$env:JAVA_HOME\bin;" + $env:PATH
cd android
.\gradlew.bat assembleDebug -PreactNativeArchitectures=x86_64
```

Omit `-PreactNativeArchitectures` to build all ABIs configured in `gradle.properties`.

Windows ninja rejects object paths longer than 260 characters. A directory junction is not enough, because CMake resolves it back to the long path. Map a drive letter and build from there:

```powershell
subst S: C:\path\to\promptify-mobile-app
cd S:\android
.\gradlew.bat assembleDebug -PreactNativeArchitectures=x86_64
```

The debug APK was produced this way for `x86_64`.

The project uses:

- React Native 0.88.1
- compileSdk 37, targetSdk 36, minSdk 24
- build-tools 37.0.0
- NDK 27.1.12297006
- Android Gradle Plugin 9.2.1 via the React Native Gradle plugin
- Gradle 9.4.1
- Kotlin 2.2.0
- Hermes and the new architecture
- edge-to-edge layout

## Network

Release builds disable cleartext through the React Native Gradle plugin. `src/main/res/xml/network_security_config.xml` trusts system CAs only. The debug overlay allows HTTP to localhost, `10.0.2.2`, and `10.0.3.2`.

## Release signing

`assembleRelease` is unsigned unless these Gradle properties are set:

- `PROMPTIFY_UPLOAD_STORE_FILE`
- `PROMPTIFY_UPLOAD_STORE_PASSWORD`
- `PROMPTIFY_UPLOAD_KEY_ALIAS`
- `PROMPTIFY_UPLOAD_KEY_PASSWORD`

```powershell
.\gradlew.bat assembleRelease -PPROMPTIFY_UPLOAD_STORE_FILE=upload.keystore -PPROMPTIFY_UPLOAD_STORE_PASSWORD=... -PPROMPTIFY_UPLOAD_KEY_ALIAS=upload -PPROMPTIFY_UPLOAD_KEY_PASSWORD=...
```

Release enables R8 and resource shrinking. `-PallowDebugSigningForRelease=true` signs a release smoke build with the debug keystore. Do not upload that artifact.

## Deep links

The debug and release manifests register the `promptify://` scheme. Android App Links need a verified host and `assetlinks.json`, which are not configured.

## Notifications

`POST_NOTIFICATIONS` is declared. The runtime request is in `src/core/permissions/permissions.ts` and should run when FCM is connected.
