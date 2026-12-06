# Notifications — C11

Owner: Tạ Đức Dũng. Status: initial resource contract, written before the mock handler and React consumer. JSON only. Unknown query parameters return 400 VALIDATION_FAILED with `query.<name>` field paths.

## Model

`Notification`: `{ id, applicationId, positionTitle, message, createdAt }`. One notification is created per application when its result is published ([07-results.md](07-results.md)); it names that application and position so results for different positions by the same student stay separate. `createdAt` is ISO 8601 with `+07:00`. Notifications are in-app only; no email or push message is sent.

## GET /api/me/notifications

Applicant only. Returns 200 `{ notifications: Notification[] }` for the signed-in applicant, newest first, then by ascending `applicationId`. Another applicant's notifications are never returned. Errors: 401, 403 for other roles, 500. Empty mode returns `[]`.

## Executable examples

Start from a fresh seed using the [PA#4 replay procedure](README.md#pa4-replay-from-a-fresh-seed). Confirm the seeded fall-2026 schedule and publish results in this file before reading notifications.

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

### Record and publish results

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

### Read the published notifications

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
      "createdAt": "…"
    },
    {
      "id": "N2",
      "applicationId": "A02",
      "positionTitle": "Điều phối viên Truyền thông",
      "message": "Kết quả đơn A02 (Điều phối viên Truyền thông) đã được công bố: Fail.",
      "createdAt": "…"
    }
  ]
}
```

An applicant without a published result has none:

```http
GET /api/me/notifications HTTP/1.1
Authorization: Bearer {{token:studentB}}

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
| 2026-12-04 | Confirm the seeded schedule and publish results for A01 and A02 through the API. Use studentB to check applicant ownership.             |
