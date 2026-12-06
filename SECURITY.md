# Security

## Secrets

- Tokens live in the iOS Keychain and Android Keystore through `react-native-keychain`, with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
- MMKV stores the theme preference only.
- `.env` files hold public API URLs. Production startup rejects placeholder and cleartext URLs.
- Release signing values are Gradle properties, not source files.
- Firebase Admin credentials must never be added to the app.

## Network

- Release Android builds set `usesCleartextTraffic` to false.
- The network security config trusts system certificates and does not permit user-installed CAs.
- Certificate pinning is not enabled. Add it only with a rotation and recovery plan.

## Session

- Refresh is single-flight and cannot retry itself.
- Logout clears the keychain even when the server cannot be reached.
- Logout does not call the server until that route is confirmed, so it cannot send a token to a guessed path.
- Logs redact keys that look like tokens, passwords, emails, or phone numbers. Development logs are the only logs that print request metadata.

## Client limits

The app cannot hide bundled configuration. Authorization is enforced by the Node.js API, not by this client. Validation in Zod is a usability check. The server must validate again.

Screenshot blocking for the password screen is not enabled. It needs a native flag per screen and should be added with the login feature once the API is connected.

Deep links accept the `promptify` scheme only. Notification routes are an allow-list.
