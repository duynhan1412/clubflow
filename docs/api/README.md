# ClubFlow API conventions

PA#4 implements the existing routes on Express and PostgreSQL. Use the replay procedure below for PA#4. Each resource file prepares its own state from a fresh seed.

## Shared implementation decisions

Use these defaults when drafting the resource contracts. Nhân maintains the endpoint table and shared fixtures. Dũng owns the mock runner and shared client. Each feature owner writes their resource contract and keeps their handlers in separate modules. When proposing a new route, send Nhân its method, full path, roles and resource filename.

### Mock handler interface

- Each feature module exposes a `registerRoutes(register)` function. The runner calls it at startup and supplies `register(method, path, handler)`. Register the full `/api` path with the same parameter names used in the contract.
- Register C1/C3 through [`mock/routes/campaigns.mjs`](../../mock/routes/campaigns.mjs). Pass `body: undefined` for requests without a body. The runner owns malformed JSON handling and the four mock modes.
- The runner creates one shared store. It matches routes, parses the incoming request, resolves a Bearer token to a user, applies mock mode behavior and logs the response. It passes `{ store, user, params, query, body, mode, headers }` to the handler, where `mode` is the active `MOCK_MODE` and `headers` are Node's lower-cased request headers. Use `user: null` for an unauthenticated request. Handlers enforce the route's required role, record ownership and assignment rules. The runner empties response arrays in `empty` mode; a handler that returns count fields reads `mode` to report zero for the emptied lists.
- A handler can be async and returns `{ status, body, headers }`. Omit `headers` for JSON and omit `body` for a bodyless response such as `204`. For CSV return a string with `Content-Type: text/csv; charset=utf-8`. For PDF return a Node `Buffer` with `Content-Type: application/pdf`. The runner serializes JSON and sends the CSV string or PDF bytes directly. For `multipart/form-data` the runner passes `body` as `{ fields, files }`: `fields` maps each text field name to an array of string values in request order, and `files` maps each file field name to `{ filename, contentType, data: Buffer }`. The applications contract specifies the upload fields.

## Requests and authorization

- React makes same-origin requests to relative `/api` URLs through the Vite proxy. Use Express for PA#4 replay and the PA#3 mock for frontend development as needed.
- Use `Authorization: Bearer <token>` on protected requests. The [session contract](01-session.md) defines signed JWTs for Express, the safe user record, and the unchanged sign-in, session read and sign-out routes. Return 401 for missing or invalid authentication and 403 for authenticated requests outside the permitted role.
- Public reads return only published campaign information. Scope private reads to the caller's role and ownership or assignment. Use 404 for private resource IDs outside the caller's visible set. Never send account passwords or Executive-only notes to other roles.
- Use JSON by default. Document upload, PDF and CSV content types in their feature contracts. Document success and failure exchanges with fenced `http` examples.

## Error shape

Every API error uses one JSON object. `code` is stable for UI decisions. `message` is readable. `fieldErrors` maps form field paths to messages. `applicationIds` identifies blocked or conflicting applications. Use empty collections when these details do not apply.

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields.",
    "fieldErrors": {"departments.0.positions.0.quota": "Enter a positive whole number."},
    "applicationIds": []
  }
}
```

Use 400 for malformed requests and invalid fields, 404 for resources that are missing or outside the caller's visible set, 409 for incompatible state (such as a locked campaign or blocked confirmation), and 500 for simulated service failures. A refused write leaves the store unchanged. The UI keeps entered values and maps field errors back to controls.

## Mock modes

Start the runner with `node mock/server.mjs`. It reads `PORT` (default 3001) and `MOCK_MODE` (default `normal`) from the environment. Restart the runner to change modes. Vite forwards `/api` to `http://localhost:3001` in both development and preview.

| Mode     | Behavior                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `normal` | Return the ordinary response after about 150 ms.                                                                                            |
| `slow`   | Return the ordinary response after about 2 seconds.                                                                                         |
| `error`  | Return 500 with the shared error shape and code `MOCK_UNAVAILABLE` for every request except sign-in. Apply no writes on simulated failures. |
| `empty`  | Return every JSON list as `[]`, including lists inside objects. Keep single objects available and report zero counts for emptied lists.     |

Retry reissues the failed request without reloading the page after the mock is restarted in normal mode. The runner keeps changes in memory, resets them at startup and logs method, path and status for each request.

## Endpoint table and contract status

Each row is one full method and path. The status column distinguishes initial documented contracts from proposed resources. Keep the table and examples in sync as feature owners add them.

| Method | Path                                                       | Access                                               | Contract file           | Feature | Status           |
| ------ | ---------------------------------------------------------- | ---------------------------------------------------- | ----------------------- | ------- | ---------------- |
| GET    | `/api/campaigns`                                           | Public                                               | `02-campaigns.md`       | C1      | Initial contract |
| GET    | `/api/campaigns/:campaignId`                               | Public                                               | `02-campaigns.md`       | C1      | Initial contract |
| POST   | `/api/session`                                             | Public                                               | `01-session.md`         | C2      | Initial contract |
| GET    | `/api/session`                                             | Signed in                                            | `01-session.md`         | C2      | Initial contract |
| DELETE | `/api/session`                                             | Signed in                                            | `01-session.md`         | C2      | Initial contract |
| GET    | `/api/executive/campaigns`                                 | Executive                                            | `02-campaigns.md`       | C3      | Added 2026-12-29 |
| POST   | `/api/executive/campaigns`                                 | Executive                                            | `02-campaigns.md`       | C3      | Initial contract |
| GET    | `/api/executive/campaigns/:campaignId`                     | Executive                                            | `02-campaigns.md`       | C3      | Initial contract |
| PATCH  | `/api/executive/campaigns/:campaignId`                     | Executive                                            | `02-campaigns.md`       | C3      | Initial contract |
| POST   | `/api/executive/campaigns/:campaignId/publish`             | Executive                                            | `02-campaigns.md`       | C3      | Initial contract |
| GET    | `/api/executive/campaigns/:campaignId/interview-setup`     | Executive                                            | `03-interview-setup.md` | C4      | Initial contract |
| PUT    | `/api/executive/campaigns/:campaignId/interview-setup`     | Executive                                            | `03-interview-setup.md` | C4      | Initial contract |
| POST   | `/api/campaigns/:campaignId/applications`                  | Applicant                                            | `04-applications.md`    | C5      | Initial contract |
| GET    | `/api/me/applications`                                     | Applicant, own records                               | `04-applications.md`    | C6      | Initial contract |
| GET    | `/api/me/applications/:applicationId`                      | Applicant, own record                                | `04-applications.md`    | C6      | Initial contract |
| GET    | `/api/executive/campaigns/:campaignId/applications`        | Executive                                            | `04-applications.md`    | C7      | Initial contract |
| GET    | `/api/executive/campaigns/:campaignId/applications/export` | Executive                                            | `04-applications.md`    | C7      | Initial contract |
| GET    | `/api/executive/applications/:applicationId`               | Executive                                            | `04-applications.md`    | C7      | Initial contract |
| PATCH  | `/api/executive/applications/:applicationId`               | Executive                                            | `04-applications.md`    | C7      | Initial contract |
| GET    | `/api/executive/campaigns/:campaignId/schedule`            | Executive                                            | `05-schedules.md`       | C8      | Initial contract |
| PUT    | `/api/executive/campaigns/:campaignId/schedule`            | Executive                                            | `05-schedules.md`       | C8      | Initial contract |
| POST   | `/api/executive/campaigns/:campaignId/schedule/generate`   | Executive                                            | `05-schedules.md`       | C8      | Initial contract |
| GET    | `/api/executive/campaigns/:campaignId/schedule/export`     | Executive                                            | `05-schedules.md`       | C8      | Initial contract |
| POST   | `/api/executive/campaigns/:campaignId/schedule/confirm`    | Executive                                            | `05-schedules.md`       | C9      | Initial contract |
| GET    | `/api/me/interviews`                                       | Interviewer, assigned confirmed interviews           | `06-interviews.md`      | C10     | Initial contract |
| PUT    | `/api/me/interviews/:applicationId/assessment`             | Interviewer, assigned confirmed interview            | `06-interviews.md`      | C10     | Initial contract |
| GET    | `/api/applications/:applicationId/cv`                      | Executive or assigned Interviewer after confirmation | `04-applications.md`    | C7/C10  | Initial contract |
| PUT    | `/api/executive/applications/:applicationId/result`        | Executive                                            | `07-results.md`         | C11     | Initial contract |
| POST   | `/api/executive/campaigns/:campaignId/results/publish`     | Executive                                            | `07-results.md`         | C11     | Initial contract |
| GET    | `/api/me/notifications`                                    | Applicant, own notifications                         | `08-notifications.md`   | C11     | Initial contract |

The C3 UI can preview current form values without a separate endpoint. The C7 contract must cover filters, statistics, pagination and export.

### Campaign, applications and scheduling inputs

- C1 campaign detail returns `availabilitySlots` with `id`, `start` and `end` for C5 to select from. These are applicant input windows. Once a campaign has applications, preserve those windows and IDs. Changing interview duration or the scheduling window recalculates appointments against saved availability. Applicants' original selections still refer to the same time ranges.
- Store each application's `id`, `campaignId`, `positionId`, `applicantId`, `availabilitySlotIds` and `status` alongside its other details. C7 changes screening status by application ID. C8 takes only Shortlisted applications and uses applicant ID to detect overlaps across separate applications.
- Under PA#4 R3, a duplicate C5 submission returns `409` with the existing application ID so the UI can open it. The PA#3 mock still returns `200`. See [04-applications.md](04-applications.md) for the PA#4 error code and envelope. A new valid submission returns `201`. A new submission to a closed campaign returns `409 CAMPAIGN_CLOSED`. Refused submissions preserve entered form values and create no new application.

### Confirmed schedule and result visibility

- Join the schedule and applications by `applicationId`. C6 returns `interview: null` until an assignment is confirmed. For the applicant's own confirmed assignment, return `interview` with `date`, `start`, `end` and `roomName`. C10 returns only the signed-in interviewer's confirmed assignments. Keep CV access scoped to the assignment.
- C9 returns `409` with `SCHEDULE_CONFIRMATION_BLOCKED` when confirmation fails. Confirmation requires a Published campaign. For an unpublished campaign, include `error.fieldErrors.campaignStatus`. Populate `error.applicationIds` with the applications that need attention, without duplicates. For the initial schedule draft these are A01, A02 and A04. Keep each row's specific reason in the C8 schedule response. Use an empty ID list when every blocker applies to the campaign as a whole.
- After confirmation, lock campaign configuration, application and screening writes, and scheduling writes. Assessments and Pass/Fail follow separate operations. Leave assessment completion out of the result publication gate unless the rubric or a recorded product-owner decision requires it.

### C1/C3/C4 contract decisions

- C1/C3 use { campaigns: [...] } and { campaign: {...} }; C4 uses { interviewSetup: {...} }. These are response views, not raw fixture serialization. Public campaign views omit interviewer/room configuration and all private recruitment records.
- Creation accepts a client-supplied unique ID. Multiple campaign records may retain Published status, with at most one application period accepting submissions at a time. A new publication requires no currently open intake and no overlap with any Published campaign's inclusive application dates. A Published edit before confirmation also preserves non-overlapping dates, referenced position IDs and applicant availability. The public collection selects the open campaign, otherwise the next upcoming or most recently closed campaign. Earlier Published campaigns remain accessible by ID. Repeating publication is idempotent unless the campaign is locked.
- C3 owns recruitment content; C4 owns interview date/window, duration, selected rooms and campaign-scoped interviewer configuration. PUT setup is full replacement, permits incomplete empty selections, and rechecks an existing Draft schedule without moving assignments. Before applications exist, input slots follow the configured duration/window; after applications exist, their IDs/time ranges and interview date remain protected. See the resource files for exact schemas and validation.
- Before removing a position or changing its ID in C3, remove that ID from every affected interviewer's `positionIds` and save C4. C3 refuses a department replacement that would leave an interviewer assignment pointing to a removed position. Application references still block removal independently.
- Product-owner decision for C3/C4/C8 (record it in `FRONTEND.md`): the interview date is chosen before applications arrive. The C3 form's interview-date control saves through C4 PUT interview-setup, because C3 PATCH does not accept `interviewDate` while publication requires it. Once the campaign has an application, applicants' availability refers to that date, so C4 refuses date changes; C8 shows the date read-only whenever `summary.totalApplications > 0` and edits only window and duration through C4.
- Each PA#4 example file that needs a separate Draft creates it with `POST /api/executive/campaigns` and configures it through C4 as needed. Use `fall-2026` by ID for checks against the seeded campaign.

### C8/C9 schedule contract decisions

- 05-schedules.md defines the five existing schedule routes. JSON reads/writes return { schedule, summary }; schedule rows include joined applicant/position/interviewer/room labels, original availabilitySlotIds and derived validation details. The summary includes application/review and row counts, closing/review gates, canConfirm and distinct blockingApplicationIds. These response views need not be stored in fixtures.
- C4 remains the configuration write boundary. Save date/window/duration there before generating. Schedule PUT accepts the complete set of Shortlisted assignment rows only; Edit, Resolve and Assign Slot use the same method. Well-formed invalid assignments are saved as Conflict, including a known catalogue room deselected in C4. Malformed/incomplete assignment tuples and unknown room IDs return 400. Save and generate keep Draft.
- Generation processes application IDs, then duration-aligned start times, interviewer IDs and selected room IDs in ascending order, choosing the first valid combination. The seed Conflict snapshot follows a manual edit; fresh generation resolves that overlap and leaves A04 Unassigned until its qualified interviewer's availability is extended.
- Confirmation rechecks all gates against stored data, stamps and locks the schedule atomically, and leaves assessment/result publication separate. Repeat confirmation and all configuration/schedule writes after confirmation return 409 CAMPAIGN_LOCKED; read/export remain available. C6/C10 must use only confirmed rows through their own scoped endpoints. Review this shared shape with the other owner before wiring those consumers.
- The PA#4 schedule examples start with the five seeded applications. Each later file that needs a confirmed schedule must repair and confirm the seeded Draft within that file using C4 and C8/C9 requests.

## Executable examples

- Write one Markdown contract per resource. For each endpoint, document access, path and query parameters, request fields with types, required fields and limits, the success response and every applicable error response. Include at least one executable example per endpoint.
- Pair each fenced `http` request with a fenced `http` response. Include the HTTP status and show all expected JSON fields, including nested fields. A non-JSON response such as PDF or CSV can omit the body in the example. Use a fenced `sh` block with one `curl` command for multipart uploads.
- Use `Authorization: Bearer {{token:<name>}}` with a name from the Demo accounts table. The checker reads [FRONTEND.md](../../FRONTEND.md) first and fills missing names from [BACKEND.md](../../BACKEND.md). Use the columns `Name in examples | Role | E-mail | Password`. The checker finds the sign-in example in [01-session.md](01-session.md) even with `--only`. Request bodies need concrete values.
- Record the date, the change, and how the examples prepare their state in each file's `## Changes` before implementation.

### PA#4 replay from a fresh seed

1. Set up Express and a dedicated demo database as described in [BACKEND.md](../../BACKEND.md#2-how-to-run-it). Use the configured `APP_TODAY` (`YYYY-MM-DD`) in Asia/Ho_Chi_Minh for campaign date decisions. The planned marking date is `2026-11-06`, when the seeded `fall-2026` intake has closed. For a check that needs an open intake, create, configure and publish a separate campaign whose dates include `APP_TODAY`, then send the application request. The closing day is inclusive.
2. Before each contract file or each `BACKEND.md` check, stop Express, run `npm run seed` in `server/`, then start Express again with `npm start`. Each file or check starts from those fixtures and uses its own preceding API requests to create any additional state. For example, confirm the schedule in a file before reading confirmed interviews, and publish results in that file before reading notifications.
3. From the repository root, run `node /path/to/contract-check.mjs --base http://localhost:3001 --only 01-session.md`. Repeat the previous step and use the next filename. Replay each `BACKEND.md` check separately after its own reset. Review the status and response fields, plus value differences such as IDs and counts. The checker reports value differences as notes unless `--strict-values` is enabled.

For PA#3 mock development, `MOCK_DATE` and the application-only `X-ClubFlow-Mock-Date` header remain mock controls. Express and the React client do not use the header. Running the checker without `--only` sends all files to one running instance and does not reseed between them.

## Shared mock data

- The catalogue lives in `mock/data/seed.mjs`. The existing `mock/data.mjs` entry point re-exports `createSeedData()` so callers can keep their documented import. Each call returns independent mutable data. Initialize one shared store across feature handlers at startup.
- Fixtures describe the internal store, not API response schemas. Resource contracts define the response fields; handlers must construct role-scoped responses rather than serialize the store directly. For example, C6 returns `interview: null` before confirmation and the documented interview fields afterward. Account passwords and Executive-only notes must remain outside responses to unauthorized roles. C1/C3, C4 and C8/C9 response schemas are documented in their resource files. End-to-end contract and authorization checks require the shared runner.
- Use the PA#2 timeline and application IDs. Use the campaign date zone (`Asia/Ho_Chi_Minh`) for application dates and local interview times.
- Demo accounts include `executive@clubflow.test`, `applicant-1@clubflow.test` and `interviewer-1@clubflow.test`. The local fixture password is `clubflow-demo`. Seeded CVs are filenames only. The CV handler will need its own demo PDF content.
- Join schedule rows by `applicationId`, `interviewerId` and `roomId`. Use `application.applicantId` to detect overlapping interviews across applications. Candidate availability refers to campaign slot IDs. Merge adjacent availability ranges when checking interview windows. Schedule rows carry their assigned start and end times independently of the input slots. Treat adjacent interviews as non-overlapping.
- Interviewer qualifications and availability are campaign-scoped: they live in `campaign.interviewers` as `{ id, positionIds, availability }`. `store.interviewers` is only the `{ id, name }` catalogue, and `store.rooms` is the room catalogue with its availability. A new campaign starts with `interviewers: []`.
- Stored schedules live in `store.schedules[]` as `{ campaignId, date, window, durationMinutes, status, confirmedAt, rows }`. Each stored row is only `{ applicationId, time: { start, end } | null, interviewerId, roomId }`. Row status, `conflictingApplicationIds` and `reason` are derived from current data on every read and write, never stored. C6 and C10 join `roomName` from `store.rooms` and interviewer names from `store.interviewers`.
- `schedule.status` is `Draft` or `Confirmed`. `confirmedAt` stays null until confirmation succeeds. Row statuses describe draft validity. C6 and C10 read assigned interviews only from a confirmed schedule. C11 keeps results and notifications separate from schedule confirmation. The seed starts in Draft and derives A01/A02 Conflict, A03 Proposed and A04 Unassigned.
- Counts come from the store. The seed has five applications from four people (four Shortlisted, one Rejected) and four schedule rows. Keep the A05 availability slot as demo-only data added for PA#3. It does not affect the schedule.

### Demo account mapping

| Name in examples | Fixture account ID | Role or assignment                                                                |
| ---------------- | ------------------ | --------------------------------------------------------------------------------- |
| `exec`           | `executive-1`      | Executive                                                                         |
| `studentA`       | `applicant-1`      | Applicant, owner of A01 and A02                                                   |
| `studentB`       | `applicant-2`      | Applicant, owner of A03                                                           |
| `int-content`    | `interviewer-1`    | Đặng Thu Hà, qualified for `pos-content`                                          |
| `int-comms`      | `interviewer-2`    | Võ Quốc Khánh, qualified for `pos-communications` and assigned to A02 in the seed |

The PA#3 fixture uses Communications (Điều phối viên Truyền thông) for A02 and A05. A02 keeps its application ID, applicant and seeded interviewer. A05 remains Rejected. This position is called Sự kiện in the PA#2 snapshot. Use the names above in PA#4 checker requests. The fixture account ID still appears in API responses.

## Changes

| Date       | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-26 | Proposed shared authorization, error format, mock mode selection, route map and seed conventions.                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-11-26 | Updated endpoint rows and example rules for the official checker. Aligned validation errors, mock modes and demo token lifetime with the PA#3 rubric.                                                                                                                                                                                                                                                                                                                                             |
| 2026-11-27 | Documented the shared handler boundary, session and duplicate submission responses, scheduling inputs and confirmed views, demo account mapping and checker scenario so both owners can draft compatible resource contracts.                                                                                                                                                                                                                                                                      |
| 2026-11-27 | Specified route registration and JSON, CSV and PDF responses. Updated the PA#3 demo account and position mapping to match the rubric's Communications example.                                                                                                                                                                                                                                                                                                                                    |
| 2026-11-27 | Located fixtures under `mock/data/seed.mjs` while preserving the `mock/data.mjs` import. Distinguished internal store records from resource responses; preserved the seed's business data and intentional draft blockers.                                                                                                                                                                                                                                                                         |
| 2026-11-27 | Added initial C1/C3 and C4 resource contracts and route status. Recorded response views, Draft coexistence, constrained Published edits, full setup replacement and checker ordering before implementation.                                                                                                                                                                                                                                                                                       |
| 2026-11-27 | Added the initial C8/C9 schedule contract and marked its five routes documented. Specified complete Draft saves, response labels/summary, generation order, confirmation gates/locks and the ordered cross-resource checker scenario before implementation.                                                                                                                                                                                                                                       |
| 2026-11-28 | Adopted non-overlapping campaign intakes with continued access to closed campaigns. Allowed Draft saves with a deselected catalogue room so unrelated edits can be preserved. Updated the shared checker scenario for both rules.                                                                                                                                                                                                                                                                 |
| 2026-11-29 | Review by Tạ Đức Dũng, pending Nhân's agreement. Moved interviewer qualifications and availability into `campaign.interviewers` so a C4 write to one campaign cannot change another, and pinned the stored schedule row shape with derived status/reason. Passed `mode` to handlers for empty-mode counts. Recorded the interview-date product-owner decision. Kept contract-draft as a Draft so the public collection stays on fall-2026, and fixed the application count that 04 leaves for 05. |
| 2026-11-29 | Required a Published campaign for schedule confirmation. Documented the campaignStatus error and the cross-resource checker scenario for an unpublished campaign with a saved Draft schedule.                                                                                                                                                                                                                                                                                                     |
| 2026-11-29 | Recorded the C3/C4 decision to remove interviewer assignments in C4 before removing or changing a referenced position ID in C3.                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-11-29 | Marked direct-call C8/C9 handlers complete; the shared HTTP runner remains pending.                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-11-30 | Added the C2, C5–C7, C10 and C11 resource contracts (01, 04, 06, 07, 08) and marked every route as an initial contract. Added request `headers` and the multipart `{ fields, files }` body to the handler context for C5 uploads and the mock-only date header.                                                                                                                                                                                                                                   |
| 2026-12-03 | Documented PA#4 replay with a fresh seed per file or check, API requests for additional state, the `APP_TODAY` convention and `studentB` mapping. Recorded the required R3 status and linked the PA#4 session contract. This README contains no executable exchanges.                                                                                                                                                                                                                             |
| 2026-12-04 | Linked the PA#4 C5 duplicate response and completed separate replay setup in each resource file.                                                                                                                                                                                                                                                                                                                                                                                                  |
