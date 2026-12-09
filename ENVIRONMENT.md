# Environment

Public client configuration lives in:

- `.env.development`
- `.env.staging`
- `.env.production`

Do not put private keys in these files. They are compiled into the app.

| Variable            | Purpose                                                                            |
| ------------------- | ---------------------------------------------------------------------------------- |
| `APP_ENV`           | `development`, `staging`, or `production`                                          |
| `API_BASE_URL`      | Node.js API origin                                                                 |
| `API_TIMEOUT_MS`    | Axios timeout                                                                      |
| `SPOTIFY_CLIENT_ID` | Public Spotify client id for the phone SDK. The client secret stays on the server. |

Android Gradle maps the debug build to `.env.development` and the release build to `.env.production` through `react-native-config`.

```powershell
$env:ENVFILE = ".env.staging"
npm run android
```

`parseEnv` rejects:

- production URLs that are not HTTPS
- production hosts that are localhost, `.invalid`, or `.example`
- development HTTP for any host other than localhost or the emulator addresses `10.0.2.2` and `10.0.3.2`

The committed production URL is `https://api.promptify.invalid` on purpose. A release build shows the startup error until that value is replaced with the real HTTPS API. That prevents a store build from calling the development server.

`.env` and `.env.local` are gitignored overrides.
