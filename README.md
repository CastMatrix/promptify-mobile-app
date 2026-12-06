# Promptify

React Native CLI application for Android and iOS. The app uses TypeScript, a feature-based layout, a shared design system, and a typed API layer for an existing Node.js backend.

The Android application id and iOS bundle id are `com.castmatrix.promptify`.

## Current status

The foundation builds as an Android debug app and the unit tests cover environment safety, token refresh, API errors, validation, and the primary button.

These items are intentionally unfinished until you provide them:

- The Node.js route contract. Authentication screens validate input, then stop with a clear message instead of calling a guessed URL.
- Firebase native projects. Analytics, Crashlytics, Remote Config, and FCM have safe defaults and do not link the native SDK yet.
- iOS compilation. This repository includes the Xcode project, and it has to be built on a Mac.

## Requirements

- Node.js 22.23.5, or another version matching `package.json` `engines`. Node 25 is not supported.
- JDK 17 or newer. Local Android builds on this machine use Android Studio's JDK 21.
- Android SDK platform 37.0, build-tools 37.0.0, and NDK 27.1.12297006.
- A Mac with Xcode 26 or newer for iOS.

## Run Android

```powershell
$env:PATH = "$env:LOCALAPPDATA\node22;" + $env:PATH
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
npm install
npm run android
```

Use an emulator or a device. Debug builds read `.env.development`.

## Checks

```powershell
npm run typecheck
npm run lint
npm run test
```

Read `SETUP.md` before the first install and `API_INTEGRATION.md` before connecting the backend.
