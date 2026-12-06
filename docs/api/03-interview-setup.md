# Interview setup — C4

Owner: Trịnh Duy Nhân. Status: PA#4 contract before Express implementation. The PA#3 mock handles the same routes. Executive only. JSON requests/responses. Path campaignId is a non-empty ID of a Draft or Published campaign. No query parameters are supported; unknown ones return 400 VALIDATION_FAILED with query.<name> field paths.

## Response schema

Both endpoints return `{ interviewSetup: InterviewSetup }`. All listed properties are present. This is an Executive configuration response, never a public campaign response.

| InterviewSetup field | Type and meaning                                                                                                                                                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| campaignId           | Non-empty campaign ID.                                                                                                                                                                                                                  |
| interviewDate        | YYYY-MM-DD or null before configuration.                                                                                                                                                                                                |
| interviewWindow      | { start: HH:mm, end: HH:mm } or null before configuration.                                                                                                                                                                              |
| durationMinutes      | 15, 20 or 30; default 20.                                                                                                                                                                                                               |
| roomIds              | Selected existing room IDs, string[].                                                                                                                                                                                                   |
| interviewers         | All existing interviewers, ordered by ID: { id, name, positionIds: string[], availability: { start, end }[] }. Assignments and availability are campaign-scoped. Omitted interviewers in a PUT have empty assignments and availability. |
| rooms                | Read-only existing-room catalogue ordered by ID: { id, name, availability: { start, end }[] }.                                                                                                                                          |
| positions            | Read-only campaign position catalogue ordered by department/position array order: { id, title }[].                                                                                                                                      |

Never include account credentials, applicant records, screening notes, draft schedule assignments or results. Names come from the catalogue, not from PUT. Return all catalogue records even when no room/interviewer is selected; in empty mock mode every array is recursively emptied.

## PUT request fields

PUT replaces the complete campaign setup atomically. All five properties below are required; unknown properties, nulls and incomplete objects return 400. GET has no body. GET remains available after confirmation.

| Field           | Type and validation                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| interviewDate   | Real YYYY-MM-DD; after closesOn when closesOn is set.                                                      |
| interviewWindow | Exactly { start: HH:mm, end: HH:mm }; local same-day times, start < end, window length >= durationMinutes. |
| durationMinutes | Integer enum 15, 20, 30.                                                                                   |
| roomIds         | Array of unique existing room IDs; [] is allowed.                                                          |
| interviewers    | Array of unique existing interviewer entries with exactly { id, positionIds, availability }. May be [].    |

Each interviewer positionIds is an array of unique IDs from this campaign. Each availability is an array of { start, end }; start < end, duplicate/overlapping ranges for one interviewer are invalid. Ranges may extend outside interviewWindow, so narrowing the window never invalidates saved availability; scheduling uses only the part inside the window. Adjacent ranges are allowed and merged when checking appointment coverage. Empty positionIds/availability are allowed for incomplete setup. Availability length need not be a multiple of duration. Selected rooms need not cover the entire window; scheduling must check their catalogue availability for each assignment. PUT cannot create/remove catalogue people or rooms, edit names, or create positions.

Times use 24-hour HH:mm with hours 00–23 and minutes 00–59. Dates/times are interpreted in Asia/Ho_Chi_Minh. No overnight window is supported. Blank IDs and unknown references produce 400 VALIDATION_FAILED with zero-based field paths such as interviewers.0.positionIds.0 or roomIds.0.

Before removing a position or changing its ID in C3, remove that ID from `positionIds` for every affected interviewer and save the complete setup with C4 PUT. Keep the desired assignments and availability in that request. The C3 edit can then proceed if no applications reference the position and the remaining campaign fields are valid.

When the campaign has no applications, generate availabilitySlots from the configured window in duration-sized consecutive ranges (slot-1, slot-2, ...), omitting a trailing interval shorter than the duration. Their IDs are unique within the campaign. When applications exist, preserve all existing slot IDs and time ranges even if duration/window changes; these are saved applicant input windows, not appointment IDs, and no new slots are added. Changing interviewDate after applications exist returns 409 REFERENCED_DATA_LOCKED with fieldErrors.interviewDate and every application ID of the campaign in ascending order, because saved availability refers to that date. This is a product-owner decision recorded in the README: the C3 form sets the interview date through this PUT before applications arrive, and C8 shows it read-only afterwards.

A Published campaign must still meet C3's field requirements after setup edits. The rule that blocks first publication during another open intake does not affect edits to a previously Published campaign. Changes are allowed only before schedule confirmation. PUT stores configuration and, if a Draft schedule exists, synchronizes its date/window/duration and rechecks all existing rows using the new configuration. Do not silently move/delete assigned rows, generate a replacement schedule, or confirm it. A room deselected in C4 remains on any existing assignment that references it. Mark that row Conflict with the room name and reason, and allow it to be saved again through C8 while the room exists in the catalogue. Return rechecked rows through the schedule endpoint. Preserve applicant availability selections. Save Changes remains a draft operation.

## Errors and mock modes

| Status | Code                   | Applies to / condition                                                          |
| ------ | ---------------------- | ------------------------------------------------------------------------------- |
| 400    | VALIDATION_FAILED      | GET/PUT unknown query; PUT malformed JSON, invalid fields, types or references. |
| 401    | UNAUTHENTICATED        | GET/PUT missing or invalid token.                                               |
| 403    | FORBIDDEN              | GET/PUT authenticated non-Executive.                                            |
| 404    | CAMPAIGN_NOT_FOUND     | GET/PUT unknown campaign after role checks.                                     |
| 409    | CAMPAIGN_LOCKED        | PUT campaign schedule already Confirmed.                                        |
| 409    | REFERENCED_DATA_LOCKED | PUT attempts to change interview date with applications.                        |
| 500    | MOCK_UNAVAILABLE       | GET/PUT simulated error mode.                                                   |

Use the README error envelope with fieldErrors and applicationIds always present; empty collections when not applicable. Invalid JSON has empty fieldErrors. Auth/role checks precede resource lookup; confirmation lock precedes PUT validation. Every refusal leaves configuration and schedule unchanged. Normal/slow schemas are identical (about 150 ms / 2 s); error mode returns 500 and writes nothing; empty mode recursively empties response arrays and has no count fields. The runner applies simulated failure before route checks.

## PA#4 regression coverage

The [campaign audit](../../checks/pa4/campaign-edge-cases.md) tracks the proposed C1/C4/C5 check for stale availability selections and the existing rule that protects saved slots. The [C4-to-C8 check](../../checks/pa4/campaign-edge-cases.md#c4-setup-edits-are-visible-on-the-next-schedule-read) reads the Draft immediately after a setup edit to verify that changing and restoring a room selection updates row validity while preserving the assignment. The [C9 lock check](../../checks/pa4/campaign-edge-cases.md#c9-confirmation-locks-c3-and-c4-writes) verifies C4 PUT refusal after confirmation through the API.

## Executable examples

Start from a fresh seed using the [PA#4 replay procedure](README.md#pa4-replay-from-a-fresh-seed). The checker signs in as exec using the session example. Run these requests in order within this file. Use fall-2026 for the seeded setup checks, then create and configure an independent contract-draft for the overlap check. The publication check uses APP_TODAY as described in the C3 contract.

### GET /api/executive/campaigns/:campaignId/interview-setup

Returns 200 with the current setup and catalogues. Applicable errors: 400, 401, 403, 404, 500.

```http
GET /api/executive/campaigns/fall-2026/interview-setup HTTP/1.1
Authorization: Bearer {{token:exec}}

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
            "end": "10:00"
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

### PUT /api/executive/campaigns/:campaignId/interview-setup

Returns 200 with the saved setup and catalogues. The seed example is a configuration no-op. Applicable errors: 400, 401, 403, 404, 409 CAMPAIGN_LOCKED / REFERENCED_DATA_LOCKED, 500.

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
          "end": "10:00"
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
            "end": "10:00"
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

Invalid duration refuses the whole write:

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
  "durationMinutes": 25,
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
          "end": "10:00"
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
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields.",
    "fieldErrors": {
      "durationMinutes": "Choose 15, 20 or 30 minutes."
    },
    "applicationIds": []
  }
}
```

The interview date is fixed once the campaign has applications. 04-applications.md runs later, so fall-2026 still has exactly A01–A05 here:

```http
PUT /api/executive/campaigns/fall-2026/interview-setup HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "interviewDate": "2026-11-11",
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
          "end": "10:00"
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
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "REFERENCED_DATA_LOCKED",
    "message": "Applicants chose their availability for the current interview date.",
    "fieldErrors": {
      "interviewDate": "The interview date cannot change after applications are submitted."
    },
    "applicationIds": [
      "A01",
      "A02",
      "A03",
      "A04",
      "A05"
    ]
  }
}
```

### Create the Draft used in the overlap check

Create a complete recruitment Draft with the same application dates as the seeded fall-2026 campaign. The C4 request below supplies the interview date before the publication check.

```http
POST /api/executive/campaigns HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "id": "contract-draft",
  "name": "Contract example campaign",
  "hostClub": "CLB Công nghệ và Sáng tạo",
  "description": "Recruitment example for contract verification.",
  "instructions": "Select a position and submit a PDF CV.",
  "opensOn": "2026-10-20",
  "closesOn": "2026-11-05",
  "departments": [
    {
      "id": "contract-content",
      "name": "Content",
      "positions": [
        {
          "id": "contract-writer",
          "title": "Writer",
          "quota": 1,
          "description": "Write club news.",
          "requirements": "Clear writing and teamwork."
        }
      ]
    }
  ]
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "campaign": {
    "id": "contract-draft",
    "name": "Contract example campaign",
    "hostClub": "CLB Công nghệ và Sáng tạo",
    "description": "Recruitment example for contract verification.",
    "instructions": "Select a position and submit a PDF CV.",
    "status": "Draft",
    "opensOn": "2026-10-20",
    "closesOn": "2026-11-05",
    "interviewDate": null,
    "timeZone": "Asia/Ho_Chi_Minh",
    "interviewWindow": null,
    "durationMinutes": 20,
    "availabilitySlots": [],
    "roomIds": [],
    "departments": [
      {
        "id": "contract-content",
        "name": "Content",
        "positions": [
          {
            "id": "contract-writer",
            "title": "Writer",
            "quota": 1,
            "description": "Write club news.",
            "requirements": "Clear writing and teamwork."
          }
        ]
      }
    ]
  }
}
```

Set the isolated Draft’s interview configuration. Empty room and interviewer selections are allowed.

```http
PUT /api/executive/campaigns/contract-draft/interview-setup HTTP/1.1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
  "interviewDate": "2026-11-10",
  "interviewWindow": {
    "start": "09:00",
    "end": "11:00"
  },
  "durationMinutes": 20,
  "roomIds": [],
  "interviewers": []
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "interviewSetup": {
    "campaignId": "contract-draft",
    "interviewDate": "2026-11-10",
    "interviewWindow": {
      "start": "09:00",
      "end": "11:00"
    },
    "durationMinutes": 20,
    "roomIds": [],
    "interviewers": [
      {
        "id": "interviewer-1",
        "name": "Đặng Thu Hà",
        "positionIds": [],
        "availability": []
      },
      {
        "id": "interviewer-2",
        "name": "Võ Quốc Khánh",
        "positionIds": [],
        "availability": []
      },
      {
        "id": "interviewer-3",
        "name": "Bùi Mai Linh",
        "positionIds": [],
        "availability": []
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
        "id": "contract-writer",
        "title": "Writer"
      }
    ]
  }
}
```

### Cross-resource publication — overlapping dates are refused

The Draft now has all required fields, but its application dates still overlap fall-2026. The refusal changes neither campaign, and contract-draft remains a Draft that the public collection never returns:

```http
POST /api/executive/campaigns/contract-draft/publish HTTP/1.1
Authorization: Bearer {{token:exec}}

```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "ACTIVE_CAMPAIGN_EXISTS",
    "message": "The application period overlaps another published campaign.",
    "fieldErrors": {
      "opensOn": "Choose a period that does not overlap fall-2026.",
      "closesOn": "Choose a period that does not overlap fall-2026."
    },
    "applicationIds": []
  }
}
```

## Changes

| Date       | Change and reason                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-27 | Defined Executive setup read/full replacement, catalogues, validation, campaign-scoped assignments, stable applicant availability after submissions, Draft rechecks and confirmed locks before implementation. Added ordered examples preserving the seed's draft blockers.                                                                                                                                                                                                                                                                                                                                                     |
| 2026-11-28 | Clarified that a deselected room remains on its conflicting Draft row for C8 to save and repair. Added the cross-resource example for overlapping dates and first publication after the preceding intake closes.                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-11-29 | Removed the rule that interviewer availability must lie inside interviewWindow, so narrowing the window in C8 no longer refuses saved availability; scheduling already checks the window per assignment. Stated that no slots are added after applications exist and added an example of the interview-date lock with its field error and application IDs. Removed the second-campaign PATCH, publication and public reads: they made the public collection return the test campaign for the rest of the checker run, and simultaneous campaigns are out of scope. Proposed by Tạ Đức Dũng in review; pending Nhân's agreement. |
| 2026-11-29 | Documented the C4 save required before removing or changing the ID of a position still assigned to interviewers in C3.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2026-12-04 | Made replay independent of 02-campaigns.md. From a fresh seed, this file creates its own contract-draft with overlapping intake dates, configures its interview date through C4, and verifies the publication conflict.                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-12-05 | Linked the PA#4 regression coverage for stale selections, Draft rechecks after a setup save and locks after confirmation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
