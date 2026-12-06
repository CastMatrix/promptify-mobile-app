# iOS setup

Bundle id: `com.castmatrix.promptify`. Display name: Promptify.

This project was created on Windows. CocoaPods and Xcode were not run here. Finish these steps on a Mac before the first iOS build.

## Prerequisites

- Xcode 26 or newer
- CocoaPods 1.13 or newer, unless you migrate the generated project to Swift Package Manager
- Node.js matching `package.json` `engines`

## Install pods

```sh
cd ios
bundle install
bundle exec pod install
```

Open `Promptify.xcworkspace` if CocoaPods created it.

## Project settings already in the repo

- Portrait and landscape are enabled on iPhone and iPad.
- Arbitrary HTTP loads are disabled. Local network loads stay allowed for development.
- The empty location permission string from the template was removed. Add a purpose string only when a feature requests that permission.
- The `promptify` URL scheme is registered for deep links.
- Universal Links are not configured. Add the associated domain and the apple-app-site-association file when the production domain exists.

## Signing

Select the team and a unique provisioning profile in Xcode. Do not commit certificates or private keys.

## Push

Add the Push Notifications capability and the APNs key in Firebase only after `FIREBASE_SETUP.md` is completed. Do not enable background modes that the app does not use.
