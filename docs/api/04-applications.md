# Applications — C5, C6 and C7

Owner: Tạ Đức Dũng. Status: initial resource contract, written before the mock handlers and React consumers. JSON unless stated. Unknown query parameters return 400 VALIDATION_FAILED with `query.<name>` field paths. Path IDs are non-empty strings; an ID outside the caller's visible set returns 404 APPLICATION_NOT_FOUND or CAMPAIGN_NOT_FOUND.

## Shared models

`Student` is the student information captured with each application: `{ name: string, studentId: string, major: string, year: integer, phone: string }`. `name` comes from the signed-in account; the other fields are submitted with the application and stored on that application only, so editing one application never changes another.

`Interview` is `null` until the campaign schedule is Confirmed, then `{ date: "YYYY-MM-DD", start: "HH:mm", end: "HH:mm", roomName: string }` for that application's assignment (see [05-schedules.md](05-schedules.md)). Draft rows are never exposed here.

`ApplicantApplicationSummary` (C6 list row): `{ id, campaignId, campaignName, positionId, positionTitle, submittedAt, status, interview, result }`. `status` is `Submitted`, `Shortlisted` or `Rejected`. `submittedAt` is ISO 8601 with offset `+07:00`. `result` is `null` until the Executive publishes a result, then `"Pass"` or `"Fail"` ([07-results.md](07-results.md)).

`ApplicantApplication` (C5 response and C6 detail): every summary field plus `student: Student`, `experience: string`, `skills: string`, `statement: string`, `availabilitySlotIds: string[]` and `cvFilename: string`. It never contains `internalNote`, assessments or other applicants' data.

`ExecutiveApplicationRow` (C7 list row): `{ id, applicantId, applicantName, positionId, positionTitle, submittedAt, status, result }` where `result` is `null` or `{ value: "Pass" | "Fail", publishedAt: string | null }`.

`ExecutiveApplication` (C7 detail): `{ id, campaignId, applicantId, student, positionId, positionTitle, submittedAt, status, availabilitySlotIds, cvFilename, experience, skills, statement, internalNote, otherApplicationIds, assessment, result }`. `otherApplicationIds` lists the same applicant's other applications in this campaign, ascending, so the Executive sees that decisions stay separate. `assessment` is `null` or `{ interviewerId, interviewerName, rating, recommendation, comments, submittedAt }` ([06-interviews.md](06-interviews.md)). `result` is as in the row.

## POST /api/campaigns/:campaignId/applications — C5 apply

Applicant only. Request `multipart/form-data`:

| Field               | Rule                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| positionId          | Required; a position of this campaign.                                                         |
| studentId           | Required; exactly 8 digits.                                                                    |
| major               | Required; 1–100 characters after trimming.                                                     |
| year                | Required; integer 1–6.                                                                         |
| phone               | Required; 10 digits starting with 0.                                                           |
| experience          | Optional; at most 1000 characters.                                                             |
| skills              | Optional; at most 500 characters.                                                              |
| statement           | Required; 1–300 words (words are whitespace-separated).                                        |
| availabilitySlotIds | Required, repeated field; at least one unique ID from the campaign's `availabilitySlots` (C1). |
| cv                  | Required file; starts with the `%PDF-` signature and is at most 5 MB (5,242,880 bytes).        |

Processing order: authenticate (401) and require the Applicant role (403); find a Published campaign (404 CAMPAIGN_NOT_FOUND). If `positionId` names a position for which the signed-in applicant already has an application, return **200** with that existing `ApplicantApplication`; nothing is written, even when the campaign has closed. Otherwise the campaign must be accepting applications: campaign-local date within `opensOn`…`closesOn` inclusive and the schedule not Confirmed, else **409 CAMPAIGN_CLOSED**. Then validate every field and return **400 VALIDATION_FAILED** with one message per failing field (`positionId`, `studentId`, `major`, `year`, `phone`, `experience`, `skills`, `statement`, `availabilitySlotIds`, `cv`). A valid submission creates the next sequential ID (`A06`, `A07`, …) with status `Submitted` and returns **201** `{ application: ApplicantApplication }`. A second position in the same campaign creates a separate application. A refused submission writes nothing; the UI keeps every entered value except the file input.

The campaign-local date is `MOCK_DATE` (default 2026-11-06) in Asia/Ho_Chi_Minh. For deterministic examples only, the mock honours the request header `X-ClubFlow-Mock-Date: YYYY-MM-DD` on this endpoint; it affects that request alone and is never sent by the React client or implemented by PA#4. `submittedAt` uses that date with the current local time.

## GET /api/me/applications — C6 list

Applicant only. No body or query. Returns 200 `{ applications: ApplicantApplicationSummary[] }` for the signed-in applicant only, ordered by `submittedAt` ascending.

## GET /api/me/applications/:applicationId — C6 detail

Applicant only. Returns 200 `{ application: ApplicantApplication }` for the caller's own application. Another applicant's or an unknown ID returns 404 APPLICATION_NOT_FOUND.

## GET /api/executive/campaigns/:campaignId/applications — C7 list

Executive only. Query parameters, all optional:

| Parameter  | Rule                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| search     | At most 100 characters. Case- and diacritic-insensitive substring of the applicant name or application ID. |
| status     | `Submitted`, `Shortlisted` or `Rejected`.                                                                  |
| positionId | A position of this campaign.                                                                               |
| sort       | `submittedAt` (default), `-submittedAt`, `applicantName`, `-applicantName`. Ties break by ascending ID.    |
| page       | Integer ≥ 1, default 1. A page past the end returns an empty list.                                         |
| pageSize   | Integer 1–50, default 10.                                                                                  |

Invalid values return 400 with `query.<name>` paths. Returns 200 `{ applications: ExecutiveApplicationRow[], statistics, pagination }`. `statistics` covers the whole campaign, not the filtered page: `{ totalApplications, applicants, submitted, shortlisted, rejected }` where `applicants` counts distinct applicants. `pagination` is `{ page, pageSize, totalItems, totalPages }` for the filtered list. In empty mode the lists are `[]` and every count is 0.

## GET /api/executive/campaigns/:campaignId/applications/export — C7 CSV

Executive only. Accepts the same `search`, `status`, `positionId` and `sort` parameters (not `page`/`pageSize`) and exports every matching application. Returns 200 `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="<campaignId>-applications.csv"`. Columns: `applicationId,applicantName,studentId,positionTitle,submittedAt,status`. Internal notes are not exported. Cells containing commas, quotes or newlines are quoted with doubled quotes. The header row is present even with no matches. Errors use JSON.

## GET /api/executive/applications/:applicationId — C7 detail

Executive only. Returns 200 `{ application: ExecutiveApplication }`; unknown ID 404 APPLICATION_NOT_FOUND.

## PATCH /api/executive/applications/:applicationId — C7 decision and note

Executive only. Request with at least one of `status: "Shortlisted" | "Rejected"` and `internalNote: string` (at most 2000 characters); no other properties. An empty object is a no-op. The change applies to this application only; the same student's other applications keep their status and note. Returns 200 `{ application: ExecutiveApplication }`. After the campaign schedule is Confirmed every screening write returns 409 CAMPAIGN_LOCKED, checked before body validation.

## GET /api/applications/:applicationId/cv — CV file

Executive for any application; Interviewer only for an application assigned to them in a Confirmed schedule. Returns 200 `Content-Type: application/pdf` and `Content-Disposition: inline; filename="<cvFilename>"`. Seeded applications serve a generated demo PDF; uploaded CVs return the uploaded bytes. Applicants and unassigned interviewers get 404 APPLICATION_NOT_FOUND (403 for the Applicant role). Errors use JSON.

## Errors and mock modes

| Status | Code                                       | When                                                                               |
| ------ | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| 400    | VALIDATION_FAILED                          | Invalid JSON/multipart, unknown properties or query parameters, field rules above. |
| 401    | UNAUTHENTICATED                            | Missing or invalid Bearer token.                                                   |
| 403    | FORBIDDEN                                  | Authenticated with the wrong role for the endpoint.                                |
| 404    | CAMPAIGN_NOT_FOUND / APPLICATION_NOT_FOUND | Unknown or not visible to the caller.                                              |
| 409    | CAMPAIGN_CLOSED                            | New submission outside the application period or after confirmation.               |
| 409    | CAMPAIGN_LOCKED                            | Screening write after the schedule is Confirmed.                                   |
| 500    | MOCK_UNAVAILABLE                           | Simulated error mode; nothing is written.                                          |

All errors use the README envelope. Normal/slow return the same schemas after about 150 ms / 2 s. Empty mode replaces every response array with `[]` (including `availabilitySlotIds` and `otherApplicationIds`) and reports zero statistics and pagination counts; writes still use real data.

## Executable examples

Run after 01–03 on the same fresh normal-mode mock. This file adds exactly one application (A06, studentA for Thiết kế Trải nghiệm) and rejects it, so 05 sees six reviewed applications with A01–A04 Shortlisted and A05/A06 Rejected. The multipart examples are `sh` blocks with one `curl` command; the checker supplies a generated PDF for `cv=@cv.pdf`.

### GET /api/me/applications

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
      "interview": null,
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
      "interview": null,
      "result": null
    }
  ]
}
```

### GET /api/me/applications/:applicationId

```http
GET /api/me/applications/A02 HTTP/1.1
Authorization: Bearer {{token:studentA}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "application": {
    "id": "A02",
    "campaignId": "fall-2026",
    "campaignName": "Tuyển thành viên CLB Công nghệ Mùa Thu 2026",
    "positionId": "pos-communications",
    "positionTitle": "Điều phối viên Truyền thông",
    "submittedAt": "2026-10-23T20:30:00+07:00",
    "status": "Shortlisted",
    "interview": null,
    "result": null,
    "student": {
      "name": "Nguyễn Thị Minh Anh",
      "studentId": "24127101",
      "major": "Báo chí và Truyền thông",
      "year": 2,
      "phone": "0901234567"
    },
    "experience": "Phụ trách thông báo, lịch đăng và phối hợp nhóm đưa tin cho ngày hội tân sinh viên 2025.",
    "skills": "Lập kế hoạch truyền thông, phối hợp nhóm, Google Sheets.",
    "statement": "Em muốn học cách lên kế hoạch truyền thông cho một hoạt động, từ thông báo trước sự kiện đến tổng kết sau chương trình.",
    "availabilitySlotIds": [
      "slot-1",
      "slot-2"
    ],
    "cvFilename": "cv-nguyen-thi-minh-anh-truyen-thong.pdf"
  }
}
```

Another applicant's application is outside the caller's visible set:

```http
GET /api/me/applications/A03 HTTP/1.1
Authorization: Bearer {{token:studentA}}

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

### POST /api/campaigns/:campaignId/applications

Applying again for the same position reopens the existing application, even though the campaign has closed:

```sh
curl -X POST "http://localhost:3001/api/campaigns/fall-2026/applications" -H "Authorization: Bearer {{token:studentA}}" -F "positionId=pos-content" -F "studentId=24127101" -F "major=Báo chí và Truyền thông" -F "year=2" -F "phone=0901234567" -F "statement=Em muốn tiếp tục ứng tuyển vị trí nội dung." -F "availabilitySlotIds=slot-1" -F "cv=@cv.pdf;type=application/pdf"
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "application": {
    "id": "A01",
    "campaignId": "fall-2026",
    "campaignName": "Tuyển thành viên CLB Công nghệ Mùa Thu 2026",
    "positionId": "pos-content",
    "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
    "submittedAt": "2026-10-22T19:10:00+07:00",
    "status": "Shortlisted",
    "interview": null,
    "result": null,
    "student": {
      "name": "Nguyễn Thị Minh Anh",
      "studentId": "24127101",
      "major": "Báo chí và Truyền thông",
      "year": 2,
      "phone": "0901234567"
    },
    "experience": "Biên tập viên fanpage khoa trong 1 năm; viết 12 bài giới thiệu dự án sinh viên.",
    "skills": "Viết bài, phỏng vấn nhân vật, Canva, quay dựng video ngắn.",
    "statement": "Em muốn kể lại câu chuyện của các bạn làm dự án công nghệ để nhiều sinh viên năm nhất dám tham gia hơn. Em có thể dành 5 giờ mỗi tuần và quen làm việc theo hạn đăng bài.",
    "availabilitySlotIds": [
      "slot-1",
      "slot-2"
    ],
    "cvFilename": "cv-nguyen-thi-minh-anh.pdf"
  }
}
```

A second position creates a separate application while the campaign is open (mock-only date header):

```sh
curl -X POST "http://localhost:3001/api/campaigns/fall-2026/applications" -H "Authorization: Bearer {{token:studentA}}" -H "X-ClubFlow-Mock-Date: 2026-10-25" -F "positionId=pos-design" -F "studentId=24127101" -F "major=Báo chí và Truyền thông" -F "year=2" -F "phone=0901234567" -F "experience=Thiết kế ảnh bìa cho fanpage khoa." -F "skills=Canva, Figma cơ bản." -F "statement=Em muốn thử sức thiết kế ấn phẩm cho các hoạt động của câu lạc bộ." -F "availabilitySlotIds=slot-3" -F "availabilitySlotIds=slot-4" -F "cv=@cv.pdf;type=application/pdf"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "application": {
    "id": "A06",
    "campaignId": "fall-2026",
    "campaignName": "Tuyển thành viên CLB Công nghệ Mùa Thu 2026",
    "positionId": "pos-design",
    "positionTitle": "Thiết kế Trải nghiệm",
    "submittedAt": "2026-10-25T10:00:00+07:00",
    "status": "Submitted",
    "interview": null,
    "result": null,
    "student": {
      "name": "Nguyễn Thị Minh Anh",
      "studentId": "24127101",
      "major": "Báo chí và Truyền thông",
      "year": 2,
      "phone": "0901234567"
    },
    "experience": "Thiết kế ảnh bìa cho fanpage khoa.",
    "skills": "Canva, Figma cơ bản.",
    "statement": "Em muốn thử sức thiết kế ấn phẩm cho các hoạt động của câu lạc bộ.",
    "availabilitySlotIds": [
      "slot-3",
      "slot-4"
    ],
    "cvFilename": "cv.pdf"
  }
}
```

Invalid fields while the campaign is open create nothing:

```sh
curl -X POST "http://localhost:3001/api/campaigns/fall-2026/applications" -H "Authorization: Bearer {{token:applicant-2}}" -H "X-ClubFlow-Mock-Date: 2026-10-25" -F "positionId=pos-communications" -F "studentId=23127215" -F "major=Thiết kế Đồ họa" -F "year=9" -F "phone=0912345678" -F "statement=" -F "cv=@cv.pdf;type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields.",
    "fieldErrors": {
      "year": "Choose a year from 1 to 6.",
      "statement": "Write a motivation statement of 1 to 300 words.",
      "availabilitySlotIds": "Choose at least one available time slot."
    },
    "applicationIds": []
  }
}
```

A new position after the closing date is refused; the UI keeps the entered values:

```sh
curl -X POST "http://localhost:3001/api/campaigns/fall-2026/applications" -H "Authorization: Bearer {{token:applicant-2}}" -F "positionId=pos-content" -F "studentId=23127215" -F "major=Thiết kế Đồ họa" -F "year=3" -F "phone=0912345678" -F "statement=Mình muốn viết bài giới thiệu các dự án thiết kế của câu lạc bộ." -F "availabilitySlotIds=slot-2" -F "cv=@cv.pdf;type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CAMPAIGN_CLOSED",
    "message": "This campaign is not accepting applications.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

### GET /api/executive/campaigns/:campaignId/applications

Search, sort and pagination; statistics cover the whole campaign:

```http
GET /api/executive/campaigns/fall-2026/applications?search=minh%20anh&sort=-submittedAt&pageSize=2 HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "applications": [
    {
      "id": "A06",
      "applicantId": "applicant-1",
      "applicantName": "Nguyễn Thị Minh Anh",
      "positionId": "pos-design",
      "positionTitle": "Thiết kế Trải nghiệm",
      "submittedAt": "2026-10-25T10:00:00+07:00",
      "status": "Submitted",
      "result": null
    },
    {
      "id": "A02",
      "applicantId": "applicant-1",
      "applicantName": "Nguyễn Thị Minh Anh",
      "positionId": "pos-communications",
      "positionTitle": "Điều phối viên Truyền thông",
      "submittedAt": "2026-10-23T20:30:00+07:00",
      "status": "Shortlisted",
      "result": null
    }
  ],
  "statistics": {
    "totalApplications": 6,
    "applicants": 4,
    "submitted": 1,
    "shortlisted": 4,
    "rejected": 1
  },
  "pagination": {
    "page": 1,
    "pageSize": 2,
    "totalItems": 3,
    "totalPages": 2
  }
}
```

An unsupported sort is refused:

```http
GET /api/executive/campaigns/fall-2026/applications?sort=score HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields.",
    "fieldErrors": {
      "query.sort": "Sort by submittedAt, -submittedAt, applicantName or -applicantName."
    },
    "applicationIds": []
  }
}
```

An Applicant cannot open the review list:

```http
GET /api/executive/campaigns/fall-2026/applications HTTP/1.1
Authorization: Bearer {{token:studentA}}

```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Executive access is required.",
    "fieldErrors": {},
    "applicationIds": []
  }
}
```

### GET /api/executive/applications/:applicationId

```http
GET /api/executive/applications/A06 HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "application": {
    "id": "A06",
    "campaignId": "fall-2026",
    "applicantId": "applicant-1",
    "student": {
      "name": "Nguyễn Thị Minh Anh",
      "studentId": "24127101",
      "major": "Báo chí và Truyền thông",
      "year": 2,
      "phone": "0901234567"
    },
    "positionId": "pos-design",
    "positionTitle": "Thiết kế Trải nghiệm",
    "submittedAt": "2026-10-25T10:00:00+07:00",
    "status": "Submitted",
    "availabilitySlotIds": [
      "slot-3",
      "slot-4"
    ],
    "cvFilename": "cv.pdf",
    "experience": "Thiết kế ảnh bìa cho fanpage khoa.",
    "skills": "Canva, Figma cơ bản.",
    "statement": "Em muốn thử sức thiết kế ấn phẩm cho các hoạt động của câu lạc bộ.",
    "internalNote": "",
    "otherApplicationIds": [
      "A01",
      "A02"
    ],
    "assessment": null,
    "result": null
  }
}
```

### PATCH /api/executive/applications/:applicationId

Reject A06 only; A01 and A02 by the same student stay Shortlisted:

```http
PATCH /api/executive/applications/A06 HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "status": "Rejected",
  "internalNote": "Chưa có sản phẩm thiết kế mẫu; xét độc lập với A01 và A02."
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "application": {
    "id": "A06",
    "campaignId": "fall-2026",
    "applicantId": "applicant-1",
    "student": {
      "name": "Nguyễn Thị Minh Anh",
      "studentId": "24127101",
      "major": "Báo chí và Truyền thông",
      "year": 2,
      "phone": "0901234567"
    },
    "positionId": "pos-design",
    "positionTitle": "Thiết kế Trải nghiệm",
    "submittedAt": "2026-10-25T10:00:00+07:00",
    "status": "Rejected",
    "availabilitySlotIds": [
      "slot-3",
      "slot-4"
    ],
    "cvFilename": "cv.pdf",
    "experience": "Thiết kế ảnh bìa cho fanpage khoa.",
    "skills": "Canva, Figma cơ bản.",
    "statement": "Em muốn thử sức thiết kế ấn phẩm cho các hoạt động của câu lạc bộ.",
    "internalNote": "Chưa có sản phẩm thiết kế mẫu; xét độc lập với A01 và A02.",
    "otherApplicationIds": [
      "A01",
      "A02"
    ],
    "assessment": null,
    "result": null
  }
}
```

An unsupported decision is refused:

```http
PATCH /api/executive/applications/A05 HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "status": "Accepted"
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
      "status": "Choose Shortlisted or Rejected."
    },
    "applicationIds": []
  }
}
```

### GET /api/executive/campaigns/:campaignId/applications/export

The CSV body is omitted; columns and quoting are specified above:

```http
GET /api/executive/campaigns/fall-2026/applications/export?status=Shortlisted HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="fall-2026-applications.csv"

```

### GET /api/applications/:applicationId/cv

The Executive can open any CV. The PDF body is omitted:

```http
GET /api/applications/A01/cv HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: inline; filename="cv-nguyen-thi-minh-anh.pdf"

```

Before confirmation no interviewer is assigned, so the CV is not visible to them:

```http
GET /api/applications/A01/cv HTTP/1.1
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

## Changes

| Date       | Change and reason                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Initial C5/C6/C7 and CV contract before the mock handlers and UI: multipart application with per-application student information, reopen-on-duplicate, closed-campaign refusal, owner-scoped applicant views, Executive list statistics/filters/sort/pagination, CSV export, detail with internal note, per-application decisions, confirmation lock and assignment-scoped CV access. The checker scenario adds one Rejected application (A06) as 05 expects. |
