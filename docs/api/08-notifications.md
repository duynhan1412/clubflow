# Notifications — C11

Owner: Tạ Đức Dũng. Status: initial resource contract, written before the mock handler and React consumer. JSON only. Unknown query parameters return 400 VALIDATION_FAILED with `query.<name>` field paths.

## Model

`Notification`: `{ id, applicationId, positionTitle, message, createdAt }`. One notification is created per application when its result is published ([07-results.md](07-results.md)); it names that application and position so results for different positions by the same student stay separate. `createdAt` is ISO 8601 with `+07:00`. Notifications are in-app only; no email or push message is sent.

## GET /api/me/notifications

Applicant only. Returns 200 `{ notifications: Notification[] }` for the signed-in applicant, newest first, then by ascending `applicationId`. Another applicant's notifications are never returned. Errors: 401, 403 for other roles, 500. Empty mode returns `[]`.

## Executable examples

Run after 07-results.md published A01 (Pass) and A02 (Fail).

```http
GET /api/me/notifications HTTP/1.1
Authorization: Bearer {{token:studentA}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "notifications": [
    {
      "id": "N1",
      "applicationId": "A01",
      "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
      "message": "Kết quả đơn A01 (Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng) đã được công bố: Pass.",
      "createdAt": "2026-11-06T15:05:00+07:00"
    },
    {
      "id": "N2",
      "applicationId": "A02",
      "positionTitle": "Điều phối viên Truyền thông",
      "message": "Kết quả đơn A02 (Điều phối viên Truyền thông) đã được công bố: Fail.",
      "createdAt": "2026-11-06T15:05:00+07:00"
    }
  ]
}
```

An applicant without a published result has none:

```http
GET /api/me/notifications HTTP/1.1
Authorization: Bearer {{token:applicant-2}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "notifications": []
}
```

Other roles cannot read applicant notifications:

```http
GET /api/me/notifications HTTP/1.1
Authorization: Bearer {{token:int-comms}}

```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Applicant access is required.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

## Changes

| Date       | Change and reason                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Initial C11 notification contract before the mock handler and UI: one in-app notification per published application, owner-scoped list. |
