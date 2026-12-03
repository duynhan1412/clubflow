# Session — C2

Owner: Tạ Đức Dũng. Status: initial resource contract, written before the mock handler and React consumer. All bodies are JSON. No endpoint here accepts query parameters; unknown ones return 400 VALIDATION_FAILED with `query.<name>` field paths.

## Model

`SessionUser` is the safe user record returned to every role: `{ id: string, name: string, role: "Executive" | "Applicant" | "Interviewer" }`. `id` is the fixture account ID (`executive-1`, `applicant-1`, `interviewer-1`, ...). Passwords, emails and other account fields are never returned.

The PA#3 mock issues a stateless demo token derived from the account ID (`clubflow-demo.<accountId>`), so a token keeps working after the mock restarts and Retry works after a mode change. This is a local demo convention, not real authentication; PA#4 replaces it with signed JWTs. Clients treat the token as opaque.

Demo credentials are listed in the `Demo accounts` table of [`FRONTEND.md`](../../FRONTEND.md). Every fixture account uses the password `clubflow-demo`.

## POST /api/session — sign in

Public. Request `{ email: string, password: string }`, both required non-empty strings; no other properties. Email matching is case-insensitive after trimming. Returns 200 `{ token: string, user: SessionUser }`.

| Status | Code                | When                                                                                                                  |
| ------ | ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 400    | VALIDATION_FAILED   | Invalid JSON, missing/blank/non-string `email` or `password`, or unknown properties. Field paths `email`, `password`. |
| 401    | INVALID_CREDENTIALS | No account matches the email and password. `fieldErrors` is empty so the UI does not reveal which value was wrong.    |

Sign-in is exempt from simulated `error` mode so a signed-in user can reach the Retry states of other screens. In `slow` mode it is delayed like every other request.

## GET /api/session — current user

Any signed-in role. No body. Returns 200 `{ user: SessionUser }`. The client calls it on start-up to restore a stored token. Errors: 401 UNAUTHENTICATED for a missing or invalid token, 500 MOCK_UNAVAILABLE in error mode.

## DELETE /api/session — sign out

Any signed-in role. No body. Returns 204 with no body. The mock only acknowledges the request; it does not revoke the stateless demo token. The client always discards its stored token and user, even when this request fails. Errors: 401 UNAUTHENTICATED, 500 MOCK_UNAVAILABLE.

## Route protection in the client

Protected routes call `GET /api/session` (or use the user returned by sign-in). A signed-out visit to a protected route redirects to `/signin?next=<original path>`; after a successful sign-in the client returns to `next` when the role may open it, otherwise to the role home (`/executive`, `/applicant`, `/interviewer`). A signed-in user opening another role's route sees a "not allowed" message with a link to their own home. The API enforces the same role checks with 401/403 on every protected endpoint.

## Errors and mock modes

All errors use the README envelope with `fieldErrors` and `applicationIds` always present. Normal and slow modes return the same schemas after about 150 ms and 2 seconds. Empty mode has no list in these responses, so they are unchanged.

## Executable examples

Run first, on a fresh normal-mode mock. These exchanges change no stored data.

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
  "token": "clubflow-demo.executive-1",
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

### DELETE /api/session

```http
DELETE /api/session HTTP/1.1
Authorization: Bearer {{token:int-content}}

```

```http
HTTP/1.1 204 No Content

```

## Changes

| Date       | Change and reason                                                                                                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Initial C2 contract before the mock handler and UI: email/password sign-in, safe user record, stateless restart-safe demo token, sign-out acknowledgement, client-side return path and role homes. |
