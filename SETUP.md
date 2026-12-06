# Setup

## Toolchain

1. Install Node.js 22.23.5. This machine keeps it at `%LOCALAPPDATA%\node22` so the system Node 25 install stays untouched. Put that directory first on `PATH` before npm or Gradle commands.
2. Install JDK 17 or newer. Android Studio's bundled JDK 21 is suitable. Point `JAVA_HOME` at it. JDK 11 cannot build this project.
3. Install Android SDK platform `android-37.0`, build-tools `37.0.0`, and NDK `27.1.12297006`.
4. Create `android/local.properties` with `sdk.dir` if Android Studio has not created it. That file is gitignored.

## Install

```powershell
npm install
```

The `prepare` script installs Husky. Commits run lint-staged.

## First launch

```powershell
npm start
npm run android
```

Debug reads `.env.development`, which points at `http://10.0.2.2:3000` for the Android emulator. Replace that URL with the real development API when you have it. Cleartext HTTP is allowed only for localhost and the emulator hosts.

## iOS

iOS dependencies are not installed on Windows. On a Mac:

```sh
bundle install
cd ios && bundle exec pod install
cd .. && npm run ios
```

React Native 0.88 uses Swift Package Manager by default on macOS unless you pass `--skip-spm` during init. This project was initialized on Windows, so the iOS project still expects the usual Xcode setup. Follow `IOS_SETUP.md` on a Mac before the first iOS run.
