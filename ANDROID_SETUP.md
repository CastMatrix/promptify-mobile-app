# Android setup

Application id: `com.castmatrix.luvdale`.

The React Native template initially placed Kotlin sources under `java/com/com.castmatrix.luvdale` while the package declaration was `com.castmatrix.luvdale`. The sources now live in `android/app/src/main/java/com/castmatrix/luvdale`.

## Build

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:PATH = "$env:LOCALAPPDATA\node22;$env:JAVA_HOME\bin;" + $env:PATH
cd android
.\gradlew.bat assembleDebug -PreactNativeArchitectures=x86_64
```

Omit `-PreactNativeArchitectures` to build all ABIs configured in `gradle.properties`.

Windows ninja rejects an object path longer than 260 characters. `android\gradlew.bat` maps the project to a short drive letter such as `S:` before Gradle starts, then builds from there. CMake follows a directory junction back to the real path, so the script uses `subst` instead. Run Gradle through `gradlew.bat` rather than a long project path.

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

- `LUVDALE_UPLOAD_STORE_FILE`
- `LUVDALE_UPLOAD_STORE_PASSWORD`
- `LUVDALE_UPLOAD_KEY_ALIAS`
- `LUVDALE_UPLOAD_KEY_PASSWORD`

```powershell
.\gradlew.bat assembleRelease -PLUVDALE_UPLOAD_STORE_FILE=upload.keystore -PLUVDALE_UPLOAD_STORE_PASSWORD=... -PLUVDALE_UPLOAD_KEY_ALIAS=upload -PLUVDALE_UPLOAD_KEY_PASSWORD=...
```

Release enables R8 and resource shrinking. `-PallowDebugSigningForRelease=true` signs a release smoke build with the debug keystore. Do not upload that artifact.

## Deep links

The debug and release manifests register the `luvdale://` scheme. Android App Links need a verified host and `assetlinks.json`, which are not configured.

## Notifications

`POST_NOTIFICATIONS` is declared. The runtime request is in `src/core/permissions/permissions.ts` and should run when FCM is connected.
