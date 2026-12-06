# Firebase setup

Firebase native modules are not installed. `@react-native-firebase/*` autolinks the Google Services plugin, and the Android build fails without `google-services.json`. The app therefore keeps a typed facade in `src/core/firebase` until real project files exist.

Do not put a Firebase Admin service account, private key, or server credential in this repository or in the app binary.

## When the console projects exist

Create one Firebase project, or one project per environment. Download:

- `android/app/google-services.json`
- `ios/Promptify/GoogleService-Info.plist`

Install the native packages that match React Native 0.88. The versions verified as current while this app was created:

```text
@react-native-firebase/app@27.2.0
@react-native-firebase/analytics
@react-native-firebase/crashlytics
@react-native-firebase/messaging
@react-native-firebase/remote-config
```

Confirm the peer range against `react-native@0.88.1` again before installing, then replace the bodies of:

- `src/core/firebase/analytics.ts`
- `src/core/firebase/crashlytics.ts`
- `src/core/firebase/messaging.ts`
- `src/core/firebase/remoteConfig.ts`

Keep the exported function names. The rest of the app already calls them.

## Android

1. Apply the Google Services Gradle plugin only after `google-services.json` is present.
2. Create a default notification channel before displaying notifications.
3. `POST_NOTIFICATIONS` is already in the manifest. Request it at runtime from `requestNotificationPermission` when the user opts in.

## iOS

1. Add the Push Notifications capability and Background Modes → Remote notifications only if FCM needs background delivery.
2. Upload the APNs key in the Firebase console.
3. Add a purpose string before requesting notification permission.

## Behavior already in the app

- Remote Config defaults: maintenance off, minimum version `1.0.0`, force update off, registration disabled.
- Analytics event names: `app_opened`, `login_succeeded`, `registration_completed`, `screen_viewed`, `logout`, `notification_opened`.
- Crash reporting strips keys and values that look like tokens, passwords, emails, or phone numbers.
- Notification taps accept only the routes `Home`, `Profile`, `Settings`, and `Login`.

## Manual checks after native setup

- Foreground message while the app is open.
- Background message, then a tap.
- Tap from a terminated app.
- Token refresh and logout deregistration once `devices.registerPushToken` is confirmed.
