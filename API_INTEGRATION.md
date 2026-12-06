# API integration

The app talks to the Promptify Backend API through Axios. The contract comes from the local OpenAPI document at `http://localhost:3000/api-docs`.

Development builds use `API_BASE_URL=http://10.0.2.2:3000` so the Android emulator can reach that server on the host machine. The base URL is the origin only. Paths below already include `/api/v1`.

Successful responses use this envelope:

```json
{
  "success": true,
  "message": "string",
  "data": {},
  "meta": { "requestId": "uuid", "pagination": null }
}
```

Errors use `success: false`, a `message`, and `error.code`. Validation failures put field messages in `error.details` as `{ "path": "body.email", "message": "..." }`. The app maps the last path segment onto the form field.

## Confirmed routes

| Name               | Method | Path                                |
| ------------------ | ------ | ----------------------------------- |
| `auth.register`    | POST   | `/api/v1/auth/register`             |
| `auth.login`       | POST   | `/api/v1/auth/login`                |
| `auth.refresh`     | POST   | `/api/v1/auth/refresh`              |
| `auth.logout`      | POST   | `/api/v1/auth/logout`               |
| `auth.logoutAll`   | POST   | `/api/v1/auth/logout-all`           |
| `auth.session`     | GET    | `/api/v1/auth/me`                   |
| `users.list`       | GET    | `/api/v1/users`                     |
| `users.get`        | GET    | `/api/v1/users/{id}`                |
| `users.update`     | PATCH  | `/api/v1/users/{id}`                |
| `users.remove`     | DELETE | `/api/v1/users/{id}`                |
| `users.assignRole` | POST   | `/api/v1/users/{id}/roles`          |
| `users.removeRole` | DELETE | `/api/v1/users/{id}/roles/{roleId}` |
| `roles.list`       | GET    | `/api/v1/roles`                     |
| `permissions.list` | GET    | `/api/v1/permissions`               |

Register body: `{ name, email, password }`. Login body: `{ email, password }`. Refresh body: `{ refreshToken }`. Update user body: `{ name }`. Assign role body: `{ role }`.

Auth `data` contains `user`, `accessToken`, `refreshToken`, `expiresIn` (for example `"15m"`), and `tokenType`. The app stores only the tokens in the keychain and turns `expiresIn` into `accessTokenExpiresAt`. Profile loads `GET /api/v1/auth/me`.

User list query parameters are `page`, `limit`, `sortBy`, `sortOrder`, `search`, and `status`. Pagination is `meta.pagination` with `page`, `limit`, `totalItems`, and `totalPages`.

`GET /api/v1/auth/google` is a browser redirect. It is listed in the contract and is not started from the mobile screens.

Push-token routes are still unconfirmed. `devices.registerPushToken` and `devices.unregisterPushToken` stay empty and are not called.

## Refresh

- a 401 retries the original request once
- concurrent 401s share one refresh promise
- a failed refresh clears the keychain session and returns the user to sign-in
- the refresh request does not go through the retry interceptor
- refresh tokens are rotated and sent in the JSON body for this non-browser client

## Uploads and downloads

`uploadMultipart` sends a React Native file object. `downloadBinary` returns an `ArrayBuffer`. Saving that buffer to the photo library or the downloads folder is a feature-level step and is not wired to a filesystem library yet. The confirmed API does not currently document an upload route.
