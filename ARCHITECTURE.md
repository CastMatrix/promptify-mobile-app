# Architecture

Promptify keeps UI, navigation, server state, and device infrastructure apart.

## Layout

- `src/app` starts the app, restores the session, and owns navigation.
- `src/design-system` owns brand tokens, light and dark themes, and reusable controls.
- `src/shared` owns responsive helpers and re-exports the design system.
- `src/core` owns the API client, secure storage, logging, network status, and Firebase facades.
- `src/features` owns auth, home, profile, and settings.

Screens call feature and core functions. They do not build request URLs themselves.

## State

Zustand stores authentication status and the theme preference. TanStack Query is configured for server data. Server responses are not copied into Zustand.

Theme preference is stored in MMKV. Access and refresh tokens are stored only in the platform keychain.

## API

`src/core/api/apiClient.ts` attaches the access token, refreshes it once after a 401, and shares one refresh across concurrent failures. The refresh call uses a separate Axios instance so a failed refresh cannot loop.

`src/core/api/contracts/endpoints.ts` lists the Promptify Backend API routes from the local OpenAPI document. Auth, users, roles, and permissions are confirmed. Push-token routes stay unconfirmed and are not called. Auth methods still refuse to send credentials when a route is unconfirmed.

## Startup

`initializeApp` validates environment variables, restores the keychain session, starts network monitoring, loads Remote Config defaults, and records an app-open analytics call. The main navigator is not mounted until that sequence finishes or fails into an error screen.

## Theming

Change `src/design-system/tokens/colors.ts` to change the brand. Light and dark themes read those tokens. Components read the active theme through `useTheme`.

## Firebase

The Firebase modules in `src/core/firebase` are the integration point. They currently keep safe defaults because the native SDK is not configured. See `FIREBASE_SETUP.md`.
