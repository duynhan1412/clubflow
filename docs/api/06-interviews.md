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

Start from a fresh seed using the [PA#4 replay procedure](README.md#pa4-replay-from-a-fresh-seed). Check Draft visibility, then repair and confirm fall-2026 in this file before reading interviews, opening CVs and assessing.

### Interviewer access while the schedule is a Draft

```http
GET /api/me/interviews HTTP/1.1
Authorization: Bearer {{token:int-content}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "interviews": []
}
```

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

### Prepare a confirmed schedule

Extend the content interviewer’s availability and keep all seeded rooms selected.

```http
PUT /api/executive/campaigns/fall-2026/interview-setup HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "interviewDate": "2026-11-10",
  "interviewWindow": {
    "start": "09:00",
    "end": "11:00"
  },
  "durationMinutes": 20,
  "roomIds": [
    "room-1",
    "room-2",
    "room-3"
  ],
  "interviewers": [
    {
      "id": "interviewer-1",
      "positionIds": [
        "pos-content"
      ],
      "availability": [
        {
          "start": "09:00",
          "end": "10:20"
        }
      ]
    },
    {
      "id": "interviewer-2",
      "positionIds": [
        "pos-communications"
      ],
      "availability": [
        {
          "start": "09:00",
          "end": "11:00"
        }
      ]
    },
    {
      "id": "interviewer-3",
      "positionIds": [
        "pos-design"
      ],
      "availability": [
        {
          "start": "09:00",
          "end": "11:00"
        }
      ]
    }
  ]
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "interviewSetup": {
    "campaignId": "fall-2026",
    "interviewDate": "2026-11-10",
    "interviewWindow": {
      "start": "09:00",
      "end": "11:00"
    },
    "durationMinutes": 20,
    "roomIds": [
      "room-1",
      "room-2",
      "room-3"
    ],
    "interviewers": [
      {
        "id": "interviewer-1",
        "name": "Đặng Thu Hà",
        "positionIds": [
          "pos-content"
        ],
        "availability": [
          {
            "start": "09:00",
            "end": "10:20"
          }
        ]
      },
      {
        "id": "interviewer-2",
        "name": "Võ Quốc Khánh",
        "positionIds": [
          "pos-communications"
        ],
        "availability": [
          {
            "start": "09:00",
            "end": "11:00"
          }
        ]
      },
      {
        "id": "interviewer-3",
        "name": "Bùi Mai Linh",
        "positionIds": [
          "pos-design"
        ],
        "availability": [
          {
            "start": "09:00",
            "end": "11:00"
          }
        ]
      }
    ],
    "rooms": [
      {
        "id": "room-1",
        "name": "Lab 1",
        "availability": [
          {
            "start": "09:00",
            "end": "11:00"
          }
        ]
      },
      {
        "id": "room-2",
        "name": "Lab 2",
        "availability": [
          {
            "start": "09:00",
            "end": "11:00"
          }
        ]
      },
      {
        "id": "room-3",
        "name": "Lab 3",
        "availability": [
          {
            "start": "09:00",
            "end": "11:00"
          }
        ]
      }
    ],
    "positions": [
      {
        "id": "pos-content",
        "title": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng"
      },
      {
        "id": "pos-communications",
        "title": "Điều phối viên Truyền thông"
      },
      {
        "id": "pos-design",
        "title": "Thiết kế Trải nghiệm"
      }
    ]
  }
}
```

Resolve the seeded overlap and assign A04. Save all four assignments as a Draft.

```http
PUT /api/executive/campaigns/fall-2026/schedule HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "rows": [
    {
      "applicationId": "A01",
      "time": {
        "start": "09:00",
        "end": "09:20"
      },
      "interviewerId": "interviewer-1",
      "roomId": "room-1"
    },
    {
      "applicationId": "A02",
      "time": {
        "start": "09:20",
        "end": "09:40"
      },
      "interviewerId": "interviewer-2",
      "roomId": "room-2"
    },
    {
      "applicationId": "A03",
      "time": {
        "start": "09:20",
        "end": "09:40"
      },
      "interviewerId": "interviewer-3",
      "roomId": "room-3"
    },
    {
      "applicationId": "A04",
      "time": {
        "start": "10:00",
        "end": "10:20"
      },
      "interviewerId": "interviewer-1",
      "roomId": "room-1"
    }
  ]
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "schedule": {
    "campaignId": "fall-2026",
    "date": "2026-11-10",
    "window": {
      "start": "09:00",
      "end": "11:00"
    },
    "durationMinutes": 20,
    "status": "Draft",
    "confirmedAt": null,
    "rows": [
      {
        "applicationId": "A01",
        "status": "Proposed",
        "time": {
          "start": "09:00",
          "end": "09:20"
        },
        "interviewerId": "interviewer-1",
        "roomId": "room-1",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-1",
        "applicantName": "Nguyễn Thị Minh Anh",
        "positionId": "pos-content",
        "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
        "availabilitySlotIds": [
          "slot-1",
          "slot-2"
        ],
        "interviewerName": "Đặng Thu Hà",
        "roomName": "Lab 1"
      },
      {
        "applicationId": "A02",
        "status": "Proposed",
        "time": {
          "start": "09:20",
          "end": "09:40"
        },
        "interviewerId": "interviewer-2",
        "roomId": "room-2",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-1",
        "applicantName": "Nguyễn Thị Minh Anh",
        "positionId": "pos-communications",
        "positionTitle": "Điều phối viên Truyền thông",
        "availabilitySlotIds": [
          "slot-1",
          "slot-2"
        ],
        "interviewerName": "Võ Quốc Khánh",
        "roomName": "Lab 2"
      },
      {
        "applicationId": "A03",
        "status": "Proposed",
        "time": {
          "start": "09:20",
          "end": "09:40"
        },
        "interviewerId": "interviewer-3",
        "roomId": "room-3",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-2",
        "applicantName": "Trần Quang Huy",
        "positionId": "pos-design",
        "positionTitle": "Thiết kế Trải nghiệm",
        "availabilitySlotIds": [
          "slot-2",
          "slot-3"
        ],
        "interviewerName": "Bùi Mai Linh",
        "roomName": "Lab 3"
      },
      {
        "applicationId": "A04",
        "status": "Proposed",
        "time": {
          "start": "10:00",
          "end": "10:20"
        },
        "interviewerId": "interviewer-1",
        "roomId": "room-1",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-3",
        "applicantName": "Lê Hoàng Phúc",
        "positionId": "pos-content",
        "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
        "availabilitySlotIds": [
          "slot-4",
          "slot-5",
          "slot-6"
        ],
        "interviewerName": "Đặng Thu Hà",
        "roomName": "Lab 1"
      }
    ]
  },
  "summary": {
    "totalApplications": 5,
    "reviewedApplications": 5,
    "shortlistedApplications": 4,
    "proposed": 4,
    "conflict": 0,
    "unassigned": 0,
    "applicationsClosed": true,
    "allApplicationsReviewed": true,
    "canConfirm": true,
    "blockingApplicationIds": []
  }
}
```

Confirm the saved Draft.

```http
POST /api/executive/campaigns/fall-2026/schedule/confirm HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "schedule": {
    "campaignId": "fall-2026",
    "date": "2026-11-10",
    "window": {
      "start": "09:00",
      "end": "11:00"
    },
    "durationMinutes": 20,
    "status": "Confirmed",
    "confirmedAt": "…",
    "rows": [
      {
        "applicationId": "A01",
        "status": "Proposed",
        "time": {
          "start": "09:00",
          "end": "09:20"
        },
        "interviewerId": "interviewer-1",
        "roomId": "room-1",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-1",
        "applicantName": "Nguyễn Thị Minh Anh",
        "positionId": "pos-content",
        "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
        "availabilitySlotIds": [
          "slot-1",
          "slot-2"
        ],
        "interviewerName": "Đặng Thu Hà",
        "roomName": "Lab 1"
      },
      {
        "applicationId": "A02",
        "status": "Proposed",
        "time": {
          "start": "09:20",
          "end": "09:40"
        },
        "interviewerId": "interviewer-2",
        "roomId": "room-2",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-1",
        "applicantName": "Nguyễn Thị Minh Anh",
        "positionId": "pos-communications",
        "positionTitle": "Điều phối viên Truyền thông",
        "availabilitySlotIds": [
          "slot-1",
          "slot-2"
        ],
        "interviewerName": "Võ Quốc Khánh",
        "roomName": "Lab 2"
      },
      {
        "applicationId": "A03",
        "status": "Proposed",
        "time": {
          "start": "09:20",
          "end": "09:40"
        },
        "interviewerId": "interviewer-3",
        "roomId": "room-3",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-2",
        "applicantName": "Trần Quang Huy",
        "positionId": "pos-design",
        "positionTitle": "Thiết kế Trải nghiệm",
        "availabilitySlotIds": [
          "slot-2",
          "slot-3"
        ],
        "interviewerName": "Bùi Mai Linh",
        "roomName": "Lab 3"
      },
      {
        "applicationId": "A04",
        "status": "Proposed",
        "time": {
          "start": "10:00",
          "end": "10:20"
        },
        "interviewerId": "interviewer-1",
        "roomId": "room-1",
        "conflictingApplicationIds": [],
        "reason": null,
        "applicantId": "applicant-3",
        "applicantName": "Lê Hoàng Phúc",
        "positionId": "pos-content",
        "positionTitle": "Chuyên viên Nội dung Truyền thông và Kể chuyện Cộng đồng",
        "availabilitySlotIds": [
          "slot-4",
          "slot-5",
          "slot-6"
        ],
        "interviewerName": "Đặng Thu Hà",
        "roomName": "Lab 1"
      }
    ]
  },
  "summary": {
    "totalApplications": 5,
    "reviewedApplications": 5,
    "shortlistedApplications": 4,
    "proposed": 4,
    "conflict": 0,
    "unassigned": 0,
    "applicationsClosed": true,
    "allApplicationsReviewed": true,
    "canConfirm": false,
    "blockingApplicationIds": []
  }
}
```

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
    "submittedAt": "…"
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

The applicant sees each confirmed interview on its own seeded application.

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
| 2026-12-04 | Verify Draft visibility and assessment refusal first. Repair and confirm the seeded schedule through the API before testing interview access. Use the two seeded applications owned by studentA.                                                                       |
