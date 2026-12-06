# Build and release

## Versions

Keep `appConfig.version`, Android `versionName`, and iOS `MARKETING_VERSION` aligned. They are all `1.0.0` / version code 1 today. Remote Config's minimum version compares against `appConfig.version`.

## Android debug

```powershell
cd android
.\gradlew.bat assembleDebug
```

The APK is under `android/app/build/outputs/apk/debug/`.

## Android release

1. Replace `API_BASE_URL` in `.env.production` with the real HTTPS API. The placeholder host ends in `.invalid` and the app will not start.
2. Create an upload keystore outside the repository.
3. Pass the `PROMPTIFY_UPLOAD_*` Gradle properties from `ANDROID_SETUP.md`.
4. Run `.\gradlew.bat bundleRelease`.

Play App Signing should use the upload key. Do not commit the keystore.

## iOS release

Archive from Xcode on a Mac after pods, signing, and the production env file are in place. Set `ENVFILE=.env.production` for the release configuration.

## CI

`bitbucket-pipelines.yml` runs typecheck, lint, Prettier, and unit tests on Node 22.23.5, then `assembleDebug` in `reactnativecommunity/react-native-android:latest`.

The git remote is GitHub (`CastMatrix/promptify-mobile-app`). Bitbucket will not run until the repository is mirrored or the pipeline file is used on Bitbucket. Pin the Android image tag after the first green build. iOS CI needs a macOS runner, which Bitbucket Cloud does not provide by default.

## Local quality gate

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
```
