# Interviews and assessments — C10

Owner: Tạ Đức Dũng. Status: initial resource contract, written before the mock handlers and React consumer. JSON only. No endpoint here accepts query parameters; unknown ones return 400 VALIDATION_FAILED with `query.<name>` field paths.

## Model

`AssignedInterview`: `{ applicationId, campaignId, applicantName, positionId, positionTitle, date, start, end, roomName, cvFilename, assessment }`. Rows come only from a Confirmed schedule ([05-schedules.md](05-schedules.md)) and only where the signed-in interviewer is the assigned `interviewerId`. Draft assignments, screening notes and other interviewers' rows are never returned. `assessment` is `null` until submitted, then an `Assessment`.

`Assessment`: `{ applicationId, interviewerId, interviewerName, rating, recommendation, comments, submittedAt }`. `rating` is an integer 1–5; `recommendation` is `Recommend`, `Consider` or `Do not recommend`; `comments` is 1–1000 characters after trimming. `submittedAt` is ISO 8601 with `+07:00`.

The interviewer opens the applicant's CV through `GET /api/applications/:applicationId/cv` ([04-applications.md](04-applications.md)), which allows exactly these assigned confirmed applications.

## GET /api/me/interviews

Interviewer only. Returns 200 `{ interviews: AssignedInterview[] }` ordered by `start`, then `applicationId`. Before confirmation the list is empty. Errors: 401, 403 for other roles, 500.

## PUT /api/me/interviews/:applicationId/assessment

Interviewer only, for one of their assigned confirmed interviews. Request exactly `{ rating, recommendation, comments }`. Each interview receives one assessment: the first valid PUT stores it and returns 200 `{ assessment: Assessment }`; any later PUT for the same application returns 409 ASSESSMENT_ALREADY_SUBMITTED and leaves it unchanged. An application that is unknown, unassigned to the caller or not yet in a Confirmed schedule returns 404 APPLICATION_NOT_FOUND. Assessments are not locked by schedule confirmation; they require it.

Processing order: authenticate, require Interviewer, find the assigned confirmed interview (404), check for an existing assessment (409), then validate the body (400).

## Errors and mock modes

| Status | Code                         | When                                                                    |
| ------ | ---------------------------- | ----------------------------------------------------------------------- |
| 400    | VALIDATION_FAILED            | Invalid JSON, unknown properties, rating/recommendation/comments rules. |
| 401    | UNAUTHENTICATED              | Missing or invalid token.                                               |
| 403    | FORBIDDEN                    | Not an Interviewer.                                                     |
| 404    | APPLICATION_NOT_FOUND        | Not an assigned interview in a Confirmed schedule.                      |
| 409    | ASSESSMENT_ALREADY_SUBMITTED | A second assessment for the same interview.                             |
| 500    | MOCK_UNAVAILABLE             | Simulated error mode; nothing is written.                               |

All errors use the README envelope. Empty mode returns `interviews: []`; writes still use real data.

## Executable examples

Run after 05-schedules.md has confirmed fall-2026: A01 09:00–09:20 Lab 1 and A04 10:00–10:20 Lab 1 with Đặng Thu Hà (`int-content`), A02 09:20–09:40 Lab 2 with Võ Quốc Khánh (`int-comms`), A03 09:20–09:40 Lab 3 with Bùi Mai Linh.

### GET /api/me/interviews

```http
GET /api/me/interviews HTTP/1.1
Authorization: Bearer {{token:int-content}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "interviews": [
    {
      "applicationId": "A01",
      "campaignId": "fall-2026",
      "applicantName": "Nguyễn Thị Minh Anh",
      "positionId": "pos-content",
      "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
      "date": "2026-11-10",
      "start": "09:00",
      "end": "09:20",
      "roomName": "Lab 1",
      "cvFilename": "cv-nguyen-thi-minh-anh.pdf",
      "assessment": null
    },
    {
      "applicationId": "A04",
      "campaignId": "fall-2026",
      "applicantName": "Lê Hoàng Phúc",
      "positionId": "pos-content",
      "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
      "date": "2026-11-10",
      "start": "10:00",
      "end": "10:20",
      "roomName": "Lab 1",
      "cvFilename": "cv-le-hoang-phuc.pdf",
      "assessment": null
    }
  ]
}
```

The Communications interviewer sees only A02, the other application by the same student:

```http
GET /api/me/interviews HTTP/1.1
Authorization: Bearer {{token:int-comms}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "interviews": [
    {
      "applicationId": "A02",
      "campaignId": "fall-2026",
      "applicantName": "Nguyễn Thị Minh Anh",
      "positionId": "pos-communications",
      "positionTitle": "Điều phối viên Truyền thông",
      "date": "2026-11-10",
      "start": "09:20",
      "end": "09:40",
      "roomName": "Lab 2",
      "cvFilename": "cv-nguyen-thi-minh-anh-truyen-thong.pdf",
      "assessment": null
    }
  ]
}
```

An Executive is not an interviewer:

```http
GET /api/me/interviews HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Interviewer access is required.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

### Assigned CV access after confirmation

The assigned interviewer can now open A01's CV (PDF body omitted):

```http
GET /api/applications/A01/cv HTTP/1.1
Authorization: Bearer {{token:int-content}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: inline; filename="cv-nguyen-thi-minh-anh.pdf"

```

A02 is assigned to another interviewer:

```http
GET /api/applications/A02/cv HTTP/1.1
Authorization: Bearer {{token:int-content}}

```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "APPLICATION_NOT_FOUND",
    "message": "Application not found.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

### PUT /api/me/interviews/:applicationId/assessment

```http
PUT /api/me/interviews/A01/assessment HTTP/1.1
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{
  "rating": 4,
  "recommendation": "Recommend",
  "comments": "Trình bày rõ ràng, có bài mẫu tốt và hiểu cách kể chuyện về dự án sinh viên."
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "assessment": {
    "applicationId": "A01",
    "interviewerId": "interviewer-1",
    "interviewerName": "Đặng Thu Hà",
    "rating": 4,
    "recommendation": "Recommend",
    "comments": "Trình bày rõ ràng, có bài mẫu tốt và hiểu cách kể chuyện về dự án sinh viên.",
    "submittedAt": "2026-11-10T09:25:00+07:00"
  }
}
```

The same interview cannot be assessed twice:

```http
PUT /api/me/interviews/A01/assessment HTTP/1.1
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{
  "rating": 5,
  "recommendation": "Recommend",
  "comments": "Sửa lại đánh giá."
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "ASSESSMENT_ALREADY_SUBMITTED",
    "message": "This interview already has an assessment.",
    "fieldErrors": {},
    "applicationIds": [
      "A01"
    ]
  }
}
```

Invalid values are refused:

```http
PUT /api/me/interviews/A02/assessment HTTP/1.1
Authorization: Bearer {{token:int-comms}}
Content-Type: application/json

{
  "rating": 7,
  "recommendation": "Recommend",
  "comments": ""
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
      "rating": "Choose a whole number from 1 to 5.",
      "comments": "Write comments of 1 to 1000 characters."
    },
    "applicationIds": []
  }
}
```

An interviewer cannot assess another interviewer's interview:

```http
PUT /api/me/interviews/A02/assessment HTTP/1.1
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{
  "rating": 3,
  "recommendation": "Consider",
  "comments": "Không thuộc lịch được phân công."
}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "APPLICATION_NOT_FOUND",
    "message": "Application not found.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

### Applicant view after confirmation (C6)

The applicant now sees each confirmed interview on its own application; the rejected A06 has none:

```http
GET /api/me/applications HTTP/1.1
Authorization: Bearer {{token:studentA}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "applications": [
    {
      "id": "A01",
      "campaignId": "fall-2026",
      "campaignName": "Tuyển thành viên CLB Công nghệ Mùa Thu 2026",
      "positionId": "pos-content",
      "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
      "submittedAt": "2026-10-22T19:10:00+07:00",
      "status": "Shortlisted",
      "interview": {
        "date": "2026-11-10",
        "start": "09:00",
        "end": "09:20",
        "roomName": "Lab 1"
      },
      "result": null
    },
    {
      "id": "A02",
      "campaignId": "fall-2026",
      "campaignName": "Tuyển thành viên CLB Công nghệ Mùa Thu 2026",
      "positionId": "pos-communications",
      "positionTitle": "Điều phối viên Truyền thông",
      "submittedAt": "2026-10-23T20:30:00+07:00",
      "status": "Shortlisted",
      "interview": {
        "date": "2026-11-10",
        "start": "09:20",
        "end": "09:40",
        "roomName": "Lab 2"
      },
      "result": null
    },
    {
      "id": "A06",
      "campaignId": "fall-2026",
      "campaignName": "Tuyển thành viên CLB Công nghệ Mùa Thu 2026",
      "positionId": "pos-design",
      "positionTitle": "Thiết kế Trải nghiệm",
      "submittedAt": "2026-10-25T10:00:00+07:00",
      "status": "Rejected",
      "interview": null,
      "result": null
    }
  ]
}
```

### Screening is locked after confirmation (C7)

```http
PATCH /api/executive/applications/A01 HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "internalNote": "Ghi chú sau khi đã xác nhận lịch."
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CAMPAIGN_LOCKED",
    "message": "The confirmed campaign is read-only.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

## Changes

| Date       | Change and reason                                                                                                                                                                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Initial C10 contract before the mock handlers and UI: confirmed, assignment-scoped interview list, one assessment per interview after confirmation, assignment-scoped CV access, and the post-confirmation C6 and C7 lock reads that cannot run earlier in file order. |
