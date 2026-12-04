# Session — C2

Owner: Tạ Đức Dũng. Status: PA#4 contract before Express implementation. All request and response bodies use JSON where present. These endpoints accept no query parameters. Unknown parameters return `400 VALIDATION_FAILED` with `query.<name>` field paths.

## Model

`SessionUser` is the safe user record returned to every role: `{ id: string, name: string, role: "Executive" | "Applicant" | "Interviewer" }`. `id` is the fixture account ID (`executive-1`, `applicant-1`, `interviewer-1`, ...). Passwords, emails and other account fields are never returned.

Express issues a JWT signed with `JWT_SECRET`. The token expires at most 24 hours after issuance. Express refuses to start without `JWT_SECRET`. For protected requests, verify the signature and expiry before using the account identity and role from the verified claims. Return `401 UNAUTHENTICATED` for a missing, malformed, expired or invalidly signed token, including one signed before the secret was changed. Clients treat the token as opaque.

Use the seeded demo credentials in [BACKEND.md](../../BACKEND.md#3-demo-accounts).

## POST /api/session — sign in

Public. Request `{ email: string, password: string }`, both required non-empty strings. Additional properties return `400 VALIDATION_FAILED`. Email matching is case-insensitive after trimming. Express verifies the password against the stored hash. Returns `200` with `{ token: string, user: SessionUser }`.

| Status | Code                | When                                                                                                                        |
| ------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 400    | VALIDATION_FAILED   | Invalid JSON, missing/blank/non-string `email` or `password`, or unknown properties. Field paths `email`, `password`.       |
| 401    | INVALID_CREDENTIALS | An unknown email and a wrong password return the same status and error body, with empty `fieldErrors` and `applicationIds`. |

## GET /api/session — current user

Any signed-in role with a verified token. No body. Returns `200` with `{ user: SessionUser }`. The client calls it on startup to restore the session. Returns `401 UNAUTHENTICATED` for a missing or invalid token.

## DELETE /api/session — sign out

Any signed-in role with a verified token. No body. Returns `204` with no body, or `401 UNAUTHENTICATED` for a missing or invalid token. The client clears its stored token and user even if the request fails.

## Route protection in the client

Protected routes call `GET /api/session` (or use the user returned by sign-in). A signed-out visit to a protected route redirects to `/signin?next=<original path>`. A `401` from a protected API request clears the session and sends the user to sign-in with a message. After successful sign-in, the client returns to `next` when the role may open it, otherwise to the role home (`/executive`, `/applicant`, `/interviewer`). A signed-in user opening another role's route sees a "not allowed" message with a link to their own home. The API enforces the same role checks with `401` or `403` on every protected endpoint.

## Errors and mock modes

All errors use the README envelope with `fieldErrors` and `applicationIds` always present. The PA#3 mock uses restart-safe demo tokens and acknowledges sign-out without revoking them. In the mock, sign-in is exempt from `error` mode and session reads and sign-out return `500 MOCK_UNAVAILABLE` in that mode. Normal and slow modes return the same schemas after about 150 ms and 2 seconds. Empty mode leaves these responses as written.

## Executable examples

Start from a fresh PA#4 seed using the [replay procedure](README.md#pa4-replay-from-a-fresh-seed). The demo accounts are the only prerequisite. These exchanges need no state created in another file.

### POST /api/session

```http
POST /api/session HTTP/1.1
Content-Type: application/json

{
  "email": "executive@clubflow.test",
  "password": "clubflow-demo"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "token": "…",
  "user": {
    "id": "executive-1",
    "name": "ClubFlow Demo Executive",
    "role": "Executive"
  }
}
```

A wrong password is refused without saying which field was wrong:

```http
POST /api/session HTTP/1.1
Content-Type: application/json

{
  "email": "applicant-1@clubflow.test",
  "password": "wrong-password"
}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "The email or password is incorrect.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

An unknown email returns the same response:

```http
POST /api/session HTTP/1.1
Content-Type: application/json

{
  "email": "unknown-account@clubflow.test",
  "password": "clubflow-demo"
}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "The email or password is incorrect.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

A blank field is a validation error:

```http
POST /api/session HTTP/1.1
Content-Type: application/json

{
  "email": "applicant-1@clubflow.test",
  "password": ""
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields.",
    "fieldErrors": {
      "password": "Enter your password."
    },
    "applicationIds": []
  }
}
```

### GET /api/session

```http
GET /api/session HTTP/1.1
Authorization: Bearer {{token:studentA}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "user": {
    "id": "applicant-1",
    "name": "Nguyễn Thị Minh Anh",
    "role": "Applicant"
  }
}
```

Without a token:

```http
GET /api/session HTTP/1.1

```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Sign in to continue.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

A malformed token returns the same authentication error:

```http
GET /api/session HTTP/1.1
Authorization: Bearer invalid-token
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Sign in to continue.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

### DELETE /api/session

```http
DELETE /api/session HTTP/1.1
Authorization: Bearer {{token:int-content}}

```

```http
HTTP/1.1 204 No Content

```

## Changes

| Date       | Change and reason                                                                                                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Initial C2 contract before the mock handler and UI: email/password sign-in, safe user record, stateless restart-safe demo token, sign-out acknowledgement, client-side return path and role homes.                                                       |
| 2026-12-03 | Specified PA#4 JWT verification, expiry, startup and client redirect behavior. Added unknown-email and malformed-token examples and used a checker placeholder for the issued token. The examples run from a fresh seed using only seeded demo accounts. |
