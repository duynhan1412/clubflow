# Results — C11

Owner: Tạ Đức Dũng. Status: initial resource contract, written before the mock handlers and React consumer. JSON only. No endpoint here accepts query parameters; unknown ones return 400 VALIDATION_FAILED with `query.<name>` field paths.

## Model

`Result`: `{ applicationId, value, recordedAt, publishedAt }`. `value` is `Pass` or `Fail`; `recordedAt` and `publishedAt` are ISO 8601 with `+07:00`; `publishedAt` is `null` until publication. Each result belongs to one application, so A01 and A02 by the same student receive independent results.

Results are recorded only for Shortlisted applications of a campaign whose schedule is Confirmed. Schedule confirmation does not record or publish any result. Assessment completion is not a publication gate (README product decision); the Executive reads assessments in the C7 detail before deciding.

The Executive chooses results from the C7 list (`status=Shortlisted`) and detail ([04-applications.md](04-applications.md)), whose `result` field shows the recorded value and publication time. Applicants see `result` only after publication, through C6. Publication also creates one in-app notification per published application ([08-notifications.md](08-notifications.md)).

## PUT /api/executive/applications/:applicationId/result

Executive only. Request exactly `{ result: "Pass" | "Fail" }`. Records or replaces the unpublished result for this application and returns 200 `{ result: Result }`.

Processing order: authenticate, require Executive, find the application (404 APPLICATION_NOT_FOUND), require a Confirmed schedule for its campaign (409 SCHEDULE_NOT_CONFIRMED), require status Shortlisted (409 APPLICATION_NOT_SHORTLISTED, with the ID in `applicationIds`), refuse a change after publication (409 RESULT_ALREADY_PUBLISHED), then validate the body (400).

## POST /api/executive/campaigns/:campaignId/results/publish

Executive only. No request body. Publishes every recorded, unpublished result in the campaign at once, stamps `publishedAt`, creates the notifications and returns 200 `{ publishedApplicationIds: string[], notificationsCreated: integer }` with IDs ascending. When nothing is waiting, it returns 200 with `[]` and 0 and changes nothing. A campaign without a Confirmed schedule returns 409 SCHEDULE_NOT_CONFIRMED.

## Errors and mock modes

| Status | Code                                       | When                                                                            |
| ------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| 400    | VALIDATION_FAILED                          | Invalid JSON, unknown properties, a body on publish, or `result` not Pass/Fail. |
| 401    | UNAUTHENTICATED                            | Missing or invalid token.                                                       |
| 403    | FORBIDDEN                                  | Not an Executive.                                                               |
| 404    | APPLICATION_NOT_FOUND / CAMPAIGN_NOT_FOUND | Unknown ID.                                                                     |
| 409    | SCHEDULE_NOT_CONFIRMED                     | The campaign schedule is not Confirmed.                                         |
| 409    | APPLICATION_NOT_SHORTLISTED                | The application was not Shortlisted.                                            |
| 409    | RESULT_ALREADY_PUBLISHED                   | The result was already published.                                               |
| 500    | MOCK_UNAVAILABLE                           | Simulated error mode; nothing is written.                                       |

All errors use the README envelope. Empty mode returns `publishedApplicationIds: []` and `notificationsCreated: 0` in the response only; the write still uses real data.

## Executable examples

Start from a fresh seed using the [PA#4 replay procedure](README.md#pa4-replay-from-a-fresh-seed). Check the publication gate on fall-2026, then confirm the schedule in this file before recording results.

### Publication before schedule confirmation

```http
POST /api/executive/campaigns/fall-2026/results/publish HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "SCHEDULE_NOT_CONFIRMED",
    "message": "Confirm the interview schedule before publishing results.",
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

### PUT /api/executive/applications/:applicationId/result

A rejected application has no interview result:

```http
PUT /api/executive/applications/A05/result HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "result": "Pass"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "APPLICATION_NOT_SHORTLISTED",
    "message": "Only Shortlisted applications receive a result.",
    "fieldErrors": {},
    "applicationIds": [
      "A05"
    ]
  }
}
```

Record independent results for the two applications by the same student:

```http
PUT /api/executive/applications/A01/result HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "result": "Pass"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "result": {
    "applicationId": "A01",
    "value": "Pass",
    "recordedAt": "…",
    "publishedAt": null
  }
}
```

```http
PUT /api/executive/applications/A02/result HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "result": "Fail"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "result": {
    "applicationId": "A02",
    "value": "Fail",
    "recordedAt": "…",
    "publishedAt": null
  }
}
```

Only Pass and Fail are accepted:

```http
PUT /api/executive/applications/A03/result HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "result": "Waitlist"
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
      "result": "Choose Pass or Fail."
    },
    "applicationIds": []
  }
}
```

The applicant cannot see an unpublished result:

```http
GET /api/me/applications/A01 HTTP/1.1
Authorization: Bearer {{token:studentA}}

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
    "interview": {
      "date": "2026-11-10",
      "start": "09:00",
      "end": "09:20",
      "roomName": "Lab 1"
    },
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

### POST /api/executive/campaigns/:campaignId/results/publish

```http
POST /api/executive/campaigns/fall-2026/results/publish HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "publishedApplicationIds": [
    "A01",
    "A02"
  ],
  "notificationsCreated": 2
}
```

A published result cannot be changed:

```http
PUT /api/executive/applications/A02/result HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "result": "Pass"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "RESULT_ALREADY_PUBLISHED",
    "message": "This result has already been published.",
    "fieldErrors": {},
    "applicationIds": [
      "A02"
    ]
  }
}
```

Each application shows its own published result:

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
      "result": "Pass"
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
      "result": "Fail"
    }
  ]
}
```

## Changes

| Date       | Change and reason                                                                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-30 | Initial C11 result contract before the mock handlers and UI: per-application Pass/Fail for Shortlisted applications after confirmation, one-shot publication that creates notifications, and refusal to change published results. |
| 2026-12-04 | Check refusal to publish on the seeded Draft. Then repair and confirm its schedule before recording and publishing A01 and A02 results.                                                                                           |
