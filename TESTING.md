# Testing

## Unit and component tests

```powershell
npm test
```

Jest uses the React Native preset. Native modules used at import time are mocked in `src/tests/mocks/native.ts`.

Covered now:

- responsive breakpoints, font cap, and content width
- environment rules for development and production
- login schema
- API error and field-error mapping
- single-flight token refresh
- version comparison, notification route allow-list, and log redaction
- `AppButton` press and loading behavior

## End to end

`.maestro/login.yaml` launches the app and checks that the sign-in screen is visible. Maestro was not installed or executed in this workspace. Run it against an Android emulator after a debug build:

```powershell
maestro test .maestro/login.yaml
```

iOS Maestro runs need a Mac and a booted simulator.

## Not automated yet

- a confirmed login against the Node.js API
- refresh failure and logout against a real server
- FCM foreground, background, and terminated states
- a release build signed with the upload key
