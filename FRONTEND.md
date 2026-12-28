# FRONTEND.md — ClubFlow PA#3

## Team

| Full name      | Student ID | PA#3 features                                                                                                                                                                                                                                                          |
| -------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trịnh Duy Nhân | 24127094   | C1 published campaign, C3 create/publish, C4 interview setup, C8 draft schedule, C9 confirmation — contracts `02`, `03`, `05`, their mock handlers and `client/features/**`                                                                                            |
| Tạ Đức Dũng    | 24127347   | C2 sign-in and roles, C5 apply, C6 my applications, C7 application review, C10 interviews and assessments, C11 results and notifications — contracts `01`, `04`, `06`–`08`, the mock runner, the React scaffold, router, API client, shared states and `client/src/**` |

## Run it

Requirements: Node.js 20 or later (checked with Node 24). No other service or network access is needed after `npm install`.

```sh
# terminal 1 — mock API on http://localhost:3001
node mock/server.mjs
# optional: MOCK_MODE=slow|error|empty, MOCK_DATE=YYYY-MM-DD, PORT=3001

# terminal 2 — React app on http://localhost:5173
cd client
npm install
npm run dev
```

The committed production build is in `client/dist/`. Serve it with the same `/api` proxy using `npm run preview` in `client/` (http://localhost:4173) while the mock runs. Vite forwards relative `/api` requests to `http://localhost:3001` in both `dev` and `preview`.

Mock modes (restart the mock to change; the browser keeps its token, so **Retry** works after switching back to `normal`):

| `MOCK_MODE` | What you see                                                                           |
| ----------- | -------------------------------------------------------------------------------------- |
| `normal`    | Responses after about 150 ms.                                                          |
| `slow`      | Responses after about 2 s — loading states stay visible.                               |
| `error`     | Every request except sign-in returns 500 `MOCK_UNAVAILABLE` — error states with Retry. |
| `empty`     | Every list is `[]` and counts are 0 — empty states.                                    |

Contract check: start a fresh normal-mode mock, then run `node /path/to/contract-check.mjs --base http://localhost:3001` from the repository root (Classroom script).

## Demo accounts

All accounts are fictional local fixtures (`mock/data/seed.mjs`); every password is `clubflow-demo`. The token is a local demo token, not real authentication.

| Name in examples | Role        | E-mail                        | Password        |
| ---------------- | ----------- | ----------------------------- | --------------- |
| `exec`           | Executive   | `executive@clubflow.test`     | `clubflow-demo` |
| `studentA`       | Applicant   | `applicant-1@clubflow.test`   | `clubflow-demo` |
| `studentB`       | Applicant   | `applicant-2@clubflow.test`   | `clubflow-demo` |
| `applicant-3`    | Applicant   | `applicant-3@clubflow.test`   | `clubflow-demo` |
| `applicant-4`    | Applicant   | `applicant-4@clubflow.test`   | `clubflow-demo` |
| `int-content`    | Interviewer | `interviewer-1@clubflow.test` | `clubflow-demo` |
| `int-comms`      | Interviewer | `interviewer-2@clubflow.test` | `clubflow-demo` |
| `interviewer-3`  | Interviewer | `interviewer-3@clubflow.test` | `clubflow-demo` |

- `exec` — Manages campaign `fall-2026`
- `studentA` — Nguyễn Thị Minh Anh — owns A01 and A02
- `studentB` — Trần Quang Huy — owns A03
- `applicant-3` — Lê Hoàng Phúc — owns A04
- `applicant-4` — Tôn Nữ Hoàng Phương Thảo Nguyên — owns A05
- `int-content` — Đặng Thu Hà — Content position
- `int-comms` — Võ Quốc Khánh — Communications, A02
- `interviewer-3` — Bùi Mai Linh — Design

## Routes and endpoints

| Route                                                          | Role        | Screen                                                                                                | Endpoints                                                                                                                                                                                                          |
| -------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`, `/campaigns/:campaignId`                                  | Public      | C1 published campaign; Apply sends a signed-out visitor to sign-in                                    | `GET /api/campaigns`, `GET /api/campaigns/:campaignId`                                                                                                                                                             |
| `/signin?next=`                                                | Public      | C2 sign-in, then back to `next` or the role home                                                      | `POST /api/session`, `GET /api/session`                                                                                                                                                                            |
| (header) Sign out                                              | Signed in   | C2 sign-out; the client clears its token even if the request fails                                    | `DELETE /api/session`                                                                                                                                                                                              |
| `/applicant`                                                   | Applicant   | C6 my applications: status, confirmed interview, published result                                     | `GET /api/me/applications`                                                                                                                                                                                         |
| `/applicant/applications/:applicationId`                       | Applicant   | C6 application detail                                                                                 | `GET /api/me/applications/:applicationId`                                                                                                                                                                          |
| `/campaigns/:campaignId/apply`                                 | Applicant   | C5 apply: position, student info, CV PDF ≤ 5 MB, statement ≤ 300 words, availability                  | `GET /api/campaigns/:campaignId`, `POST /api/campaigns/:campaignId/applications`                                                                                                                                   |
| `/applicant/notifications`                                     | Applicant   | C11 in-app notifications                                                                              | `GET /api/me/notifications`                                                                                                                                                                                        |
| `/executive`                                                   | Executive   | Executive home with links for the current campaign                                                    | `GET /api/campaigns`                                                                                                                                                                                               |
| `/executive/campaigns/new`, `/executive/campaigns/:campaignId` | Executive   | C3 create, save draft, preview, publish                                                               | `POST/GET/PATCH /api/executive/campaigns…`, `POST …/publish`, `GET …/interview-setup`, `GET …/schedule`                                                                                                            |
| `/executive/campaigns/:campaignId/interview-setup`             | Executive   | C4 interviewers, availability, rooms, duration                                                        | `GET/PUT /api/executive/campaigns/:campaignId/interview-setup`, `GET …/schedule`                                                                                                                                   |
| `/executive/campaigns/:campaignId/applications`                | Executive   | C7 statistics, search/filter/sort, pagination, CSV, detail panel, CV, internal note, Shortlist/Reject | `GET …/applications`, `GET …/applications/export`, `GET/PATCH /api/executive/applications/:applicationId`, `GET /api/applications/:applicationId/cv`, `GET /api/executive/campaigns/:campaignId`, `GET …/schedule` |
| `/executive/campaigns/:campaignId/schedule`                    | Executive   | C8 draft schedule, C9 confirmation                                                                    | `GET/PUT …/schedule`, `POST …/schedule/generate`, `GET …/schedule/export`, `POST …/schedule/confirm`, `GET /api/executive/campaigns/:campaignId`, `GET …/interview-setup`                                          |
| `/executive/campaigns/:campaignId/results`                     | Executive   | C11 record Pass/Fail per application and publish                                                      | `GET …/schedule`, `GET …/applications?status=Shortlisted`, `GET /api/executive/applications/:applicationId`, `PUT …/result`, `POST …/results/publish`                                                              |
| `/interviewer`                                                 | Interviewer | C10 assigned confirmed interviews, CV, one assessment each                                            | `GET /api/me/interviews`, `GET /api/applications/:applicationId/cv`, `PUT /api/me/interviews/:applicationId/assessment`                                                                                            |

Every API-backed screen has loading, error with Retry, empty and success states. Signed-out visits to a protected route go to `/signin?next=…`; a signed-in user on another role's route sees a "not allowed" page with a link home. The API enforces the same role and ownership rules with 401/403/404.

## Product-owner decisions

| Decision                                                                                                                                                                                                  | Source                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| The interview date is chosen in C4 before applications arrive; the C3 form saves it through C4, and C8 shows it read-only once applications exist because applicants' availability refers to that date.   | `docs/api/README.md` (C1/C3/C4 decisions), `docs/api/03-interview-setup.md`                                      |
| Several campaigns may stay Published, but application periods may not overlap and only one intake accepts applications at a time.                                                                         | `docs/api/02-campaigns.md`                                                                                       |
| A room deselected in C4 stays on its Draft row as a Conflict until the Executive repairs it.                                                                                                              | `docs/api/03-interview-setup.md`, `05-schedules.md`                                                              |
| Student information (student ID, major, year, phone) is stored on each application, so editing one application never changes another.                                                                     | `docs/api/04-applications.md`                                                                                    |
| Applying again for the same position reopens the existing application instead of creating a duplicate, even after closing.                                                                                | `REQUIREMENTS.md` C5, `docs/api/04-applications.md`                                                              |
| Interviewers see only confirmed assignments and those CVs; one assessment per interview, not editable after submission.                                                                                   | `REQUIREMENTS.md` C10, `docs/api/06-interviews.md`                                                               |
| Results are recorded per Shortlisted application after confirmation and published together; assessment completion is not a publication gate; publication creates one in-app notification per application. | `docs/api/README.md` (confirmed schedule and result visibility), `docs/api/07-results.md`, `08-notifications.md` |
| The client keeps the demo token in `localStorage` so a reload keeps the user signed in; PA#4 revisits sign-in storage with real JWTs.                                                                     | `docs/api/01-session.md`                                                                                         |

## Libraries

| Library                        | Why                                                                      |
| ------------------------------ | ------------------------------------------------------------------------ |
| `react`, `react-dom`           | UI                                                                       |
| `@fontsource/be-vietnam-pro`   | Typeface drawn for Vietnamese, bundled so the build works offline        |
| `react-router-dom`             | Data router, protected routes, `useBlocker` for unsaved changes in C3/C4 |
| `vite`, `@vitejs/plugin-react` | Dev server with the `/api` proxy, production build                       |

The mock uses Node.js built-ins only. No UI kit, CSS framework or HTTP client library is used.

## Not done

- The official Classroom contract checker was not available on Dũng's machine. A local replay of all 85 documented exchanges against a fresh normal-mode mock matched every status, content type and JSON field name; it does not replace the official run.
- Uploaded CVs and all changes live in mock memory and disappear when the mock restarts (by design for PA#3; PA#4 adds the database and upload storage).
- Sign-in uses a local demo token with plain fixture passwords and no expiry; PA#4 replaces it with hashed passwords and signed JWTs.
