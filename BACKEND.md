# ClubFlow PA#4 back end

Verification snapshot from 2026-12-06 at `ad6c9a5` on `pa4/nhan-campaigns`. Express serves C1–C11. The Classroom checker passed 112/112 examples across 29/29 endpoints in default mode, and the rebuilt client completed the main flow in Chromium with external requests blocked. [Integration PR #7](https://github.com/duynhan1412/clubflow/pull/7)

## 1. Team

| Name           | Student ID | PA#4 responsibility                                                                          |
| -------------- | ---------- | -------------------------------------------------------------------------------------------- |
| Trịnh Duy Nhân | 24127094   | C1, C3, C4, C8, C9, R1, R5–R7, S3, schema, migrations and seed                               |
| Tạ Đức Dũng    | 24127347   | C2, C5–C7, C10–C11, R2–R4, R8, S1, S2, S4, S5, server scaffold, tests and client integration |

## 2. How to run it

The target runtime is Node.js 22 and PostgreSQL 17. In `server/`, run `npm ci --ignore-scripts` and copy `.env.example` to `.env`. Set `DATABASE_URL` to an empty test database and `JWT_SECRET` to a random local key, then run `npm test`. The test harness applies migrations and resets its own demo fixtures. Keep the test database separate from the demo database.

For the demo, point `DATABASE_URL` at a dedicated database, keep `JWT_SECRET` set, and run `npm run seed` followed by `npm start`. Set `UPLOAD_DIR` to a directory dedicated to that database or use `server/uploads/`. **Stop Express before seeding. The seed replaces all ClubFlow records in that database.** With Express on port 3001, run `npm ci --ignore-scripts`, `npm run build`, and `npm run preview` in `client/`. Open the built app at `http://localhost:4173`. Vite forwards its relative `/api` requests to the local Express server.

For the Classroom checker, run `node /path/to/contract-check.mjs --base http://localhost:3001 --only <file.md>` from the repository root. Seed and restart before each contract file and each manual rule or security check. For the persistence check, restart Express against the same database and upload directory without reseeding.

Run `npm run check:seed` from `server/` with `DATABASE_URL` set to a disposable PostgreSQL database and `pdfinfo` and `pdftotext` available on `PATH`. The database account needs permission to create a schema. The check creates and removes a temporary schema and upload directory. It verifies the application fields, ordered slots, readable PDF fixtures, rollback after a CV write failure and successful reseeding.

| Variable       | Use                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------ |
| `PORT`         | Express listens on all interfaces and serves the API under `/api`. The marker uses `3001`. |
| `DATABASE_URL` | PostgreSQL connection URI supplied by the runner.                                          |
| `JWT_SECRET`   | Required signing and verification key. Startup fails if it is missing.                     |
| `UPLOAD_DIR`   | Filesystem directory for CVs outside `server/src/`.                                        |
| `APP_TODAY`    | Campaign-local date used for deterministic checks. The example value is `2026-11-06`.      |
| `CORS_ORIGIN`  | Leave blank for the same-origin proxy. Express currently emits no CORS headers.            |

## 3. Demo accounts

The PA#4 seed installs these fictional credentials. `studentB` maps to the existing A03 owner.

| Name in examples | Role        | E-mail                      | Password      |
| ---------------- | ----------- | --------------------------- | ------------- |
| exec             | Executive   | executive@clubflow.test     | clubflow-demo |
| studentA         | Applicant   | applicant-1@clubflow.test   | clubflow-demo |
| studentB         | Applicant   | applicant-2@clubflow.test   | clubflow-demo |
| int-content      | Interviewer | interviewer-1@clubflow.test | clubflow-demo |
| int-comms        | Interviewer | interviewer-2@clubflow.test | clubflow-demo |

A01's Executive-only screening note from the [mock fixture](mock/data/seed.mjs) is “Bài mẫu viết tốt, có kinh nghiệm thực tế. Cùng ứng tuyển A02 – lưu ý khi xếp lịch để hai buổi không trùng giờ.”

## 4. Data model

An account can submit multiple applications, one per position in each campaign. Each application owns its student details, selected availability slots, CV and screening decision. A campaign has at most one schedule. Each shortlisted application can have one assignment, and its assessment must come from that assignment's interviewer. Results and notifications are keyed by application.

See the [table overview](docs/DATABASE.md#table-overview) for the purpose of each table and the [database design](docs/DATABASE.md) for the ER diagrams, keys, indexes, migrations and seed. See the [architecture](docs/ARCHITECTURE.md) for service boundaries, authorization and transaction handling.

## 5. Rules and checks

The HTTP suite in `server/test/` covers every rule and security check below. Run it with `npm test` in `server/` with the environment from section 2. The suite uses a disposable database and seeded fixtures. S2 also exercises the startup process with and without the signing key.

| ID  | Check                                                                                                                                            | Test file and names                                                                                                                                                                                                                                                                 | Code                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Refuse a missing interview date, reversed intake dates or an unset quota. Report field errors, keep Draft, then correct and publish.             | [R1 publication tests](server/test/r1-campaign-publication.test.mjs). All three verify C1 can read the campaign after correction.                                                                                                                                                   | [C3 route](server/src/routes/campaigns.mjs)                                                                                                                            |
| R2  | Submit a valid multipart application. Refuse invalid input or a closed campaign without leaving a record or CV.                                  | `r2-application-checked.test.mjs`: “R2 a valid application is stored with its CV”, “R2 a statement over 300 words is refused …”, “R2 a missing CV, a non-PDF CV and missing fields are each explained”, “R2 a closed campaign refuses …”                                            | `src/routes/applications.mjs` (`readApplication`, `apply`)                                                                                                             |
| R3  | Refuse a duplicate position submission with `409` and the existing ID. Allow another position in an open campaign.                               | `r3-one-application-per-position.test.mjs`: “R3 second application for the same position returns 409 with the id of A01”, “R3 another position of the same campaign is allowed …”                                                                                                   | `src/routes/applications.mjs` (`existingApplicationId` before any write)                                                                                               |
| R4  | Change A01's decision or note and verify A02 is unchanged.                                                                                       | `r4-decision-one-application.test.mjs`: “R4 rejecting A01 and changing its note leaves A02 as it was”, “R4 shortlisting A02 again does not change A01”, “R4 a decision other than Shortlisted or Rejected is refused …”                                                             | `src/routes/review.mjs` (`decide`), `src/db/applications.mjs`                                                                                                          |
| R5  | Generate deterministically for shortlisted applications and explain Unassigned rows.                                                             | [R5 generation follows the seeded placement order and explains A04 being Unassigned](server/test/r5-r6-schedules.test.mjs)                                                                                                                                                          | [Scheduling algorithm](server/src/scheduling.mjs) · [Generate request and response](docs/api/05-schedules.md#L558)                                                     |
| R6  | Recheck applicant, room and interviewer overlaps on saved edits and clear the conflict when repaired.                                            | [R6 an applicant-only overlap names both applications and clears after moving one](server/test/r5-r6-schedules.test.mjs)                                                                                                                                                            | [Scheduling algorithm](server/src/scheduling.mjs) · [Schedule edit examples](docs/api/05-schedules.md#L305)                                                            |
| R7  | Refuse confirmation with blockers, confirm a repaired Draft and enforce write locks.                                                             | [R7 names Shortlisted applications without valid assignments, then confirms and locks the repaired Draft](server/test/r7-schedule-confirmation.test.mjs)                                                                                                                            | [Schedule routes](server/src/routes/schedules.mjs) · [Initial refusal](docs/api/05-schedules.md#L277) · [Confirmation and write locks](docs/api/05-schedules.md#L1460) |
| R8  | Allow one assessment by the assigned interviewer after confirmation. Publish results per application and verify that only their owner sees them. | `r8-assessments-and-results.test.mjs`: “R8 only the assigned interviewer submits one assessment, after confirmation”, “R8 results wait for confirmation …”, “R8 Pass and Fail are per application; the applicant sees each after publication …”                                     | `src/routes/interviews.mjs`, `src/routes/results.mjs`, `src/db/outcomes.mjs`                                                                                           |
| S1  | Exercise sign-in and all search, filter and sort inputs using the rubric cases. Check a valid sign-in and list request in the same test.         | `s1-injection.test.mjs`: “S1 sign-in with SQL in the e-mail or password fails without a 500”; `s1-list-parameters.test.mjs`: “S1 a real search, filter and sort still work”, “S1 SQL in search returns no extra rows …”, “S1 SQL in a filter or sort parameter is refused with 400” | Parameterized queries in `src/db/`; allow-lists in `src/routes/review.mjs`                                                                                             |
| S2  | Check Git history for secrets and verify startup fails without `JWT_SECRET`. Verify successful startup with a configured test key.               | `s2-jwt-secret.test.mjs`: “S2 the server stops with a message when JWT_SECRET is missing”, “S2 the server starts and answers with JWT_SECRET set”                                                                                                                                   | `src/config/env.mjs`, `src/server.mjs`                                                                                                                                 |
| S3  | Read the seeded schedule with a foreign Origin. The request succeeds without a wildcard or reflected origin header.                              | [S3 C8 schedule read succeeds without allowing any origin or reflecting the attacker origin](server/test/s3-schedule-cors.test.mjs)                                                                                                                                                 | [Express app](server/src/app.mjs) · [HTTP check below](#s3-cross-origin-schedule-read)                                                                                 |
| S4  | Verify allowed and refused application, interview and CV reads. Check the A01 note across Applicant and Interviewer responses.                   | `s4-applicant-ownership.test.mjs` and `s4-interviewer-scope.test.mjs`: “S4 studentB reads only their own application and list”, “S4 int-comms cannot read A01 or its CV …”, “S4 the A01 note appears in no interviewer or applicant answer …”                                       | `src/middleware/auth.mjs`, owner and assignment checks in `src/routes/`                                                                                                |
| S5  | Refuse an oversized CV and a non-PDF payload. Store a valid PDF with a server-generated name and serve it as `application/pdf`.                  | `s5-upload-limits.test.mjs`: “S5 a CV of 5 MB plus one byte is refused …”, “S5 an HTML file named cv.pdf …”, “S5 a PDF named ../../index.js is stored under a server-made name …”                                                                                                   | `src/routes/applications.mjs` (Multer), `src/storage/cvs.mjs`                                                                                                          |

For manual replay on Express, take the paired requests and expected responses from the following contract files. Start from a fresh seed and include that file's setup examples when it creates extra state.

- **R1** uses the draft creation, refused publication and successful publication sequence in [Campaigns](docs/api/02-campaigns.md#L76).
- **R2 and R3** use the open-campaign setup and multipart examples in [Applications](docs/api/04-applications.md#L226). Match the field errors and the duplicate 409 with the existing application ID.
- **R4** uses the independent decision and note examples in [Applications](docs/api/04-applications.md#L737).
- **R8** uses the confirmed schedule setup and assessment requests in [Interviews](docs/api/06-interviews.md#L83), then the independent result and notification flow in [Notifications](docs/api/08-notifications.md#L17).
- **S1** uses the invalid and valid sign-in and list requests in the named HTTP tests. [Sign-in test](server/test/s1-injection.test.mjs) · [List tests](server/test/s1-list-parameters.test.mjs)
- **S4** uses the applicant detail and role cases in [Applications](docs/api/04-applications.md#L138), and the confirmed-assignment CV checks in [Interviews](docs/api/06-interviews.md#L652).
- **S5** uses the multipart and download cases in the named HTTP test. For valid upload/download pairs, see [Applications](docs/api/04-applications.md#L226).

### S2 startup and Git history

Run the history search from the repository root. Review matching commit IDs and paths for real credentials. The search covers common assignments and tracked environment files and needs review for false positives and other secret formats.

```sh
git log --all --name-only --format='%h' -- ':(glob)**/.env' ':(glob)**/.env.*'
git log --all -G 'JWT_SECRET[[:space:]]*=|DATABASE_URL[[:space:]]*=' --name-only --format='%h'
```

With the demo database configured and seeded, run the startup commands from `server/` in a POSIX shell. A blank environment override keeps the missing-secret check independent of the contents of `.env`.

```sh
JWT_SECRET= npm start
JWT_SECRET="$(openssl rand -hex 32)" npm start
```

The first command exits with status 1 and names the missing `JWT_SECRET`. The second starts Express and a public `GET /api/campaigns` returns HTTP 200.

### S3 cross-origin schedule read

After signing in as `exec` through [the session example](docs/api/01-session.md), send the following request against the freshly seeded API.

```http
GET /api/executive/campaigns/fall-2026/schedule HTTP/1.1
Authorization: Bearer {{token:exec}}
Origin: http://attacker.example
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule":{"campaignId":"fall-2026", …},"summary":{…}}
```

The response has no `Access-Control-Allow-Origin` header.

Additional replay details for the HTTP tests:

- **R6** uses the seeded A01/A02 overlap for an applicant conflict. After moving A02 to 09:20, put A02 and A03 in the same room to isolate a room conflict. For an interviewer conflict, create a separate campaign with intake open on `APP_TODAY`, submit and shortlist two applications from distinct students with the same two available slots, and assign both to the same qualified interviewer at the same time in different rooms. Each test also saves a valid assignment and checks that the corresponding conflict clears.
- **R7** first checks blockers A01, A02 and A04. Move A02 to 09:20, extend the content interviewer's availability and assign A04 at 10:00. Confirm the repaired draft and verify the write locks.
- **R4 and S4** change A01's note as Executive and read A02 to verify its own note and decision. Sign in as `studentB`, read A03, then request A01 through the applicant route. Check allowed and refused CV downloads with the roles and schedule state defined by the contract.

## 6. Uploads

The CV endpoint uses Multer and accepts PDF files up to 5,242,880 bytes with a `%PDF-` signature. The server validates the application before writing a generated filename under `UPLOAD_DIR`, records the metadata in PostgreSQL and removes the file if persistence fails. Authorized downloads are served as `application/pdf` to Executives and, after schedule confirmation, to the assigned interviewer. [CV contract](docs/api/04-applications.md#get-apiapplicationsapplicationidcv--cv-file)

## 7. Sign-in

`POST /api/session` compares the password with `bcryptjs` (also for unknown e-mails, against a fixed hash, so both answer alike) and returns a JWT signed with `JWT_SECRET` using HS256 that expires after 24 hours. Every protected route verifies the signature with HS256 only, then reads the account again, so a deleted account or a changed role is refused with `401`. The server does not start without `JWT_SECRET`. See [`src/middleware/auth.mjs`](server/src/middleware/auth.mjs).

The React client keeps the token in `localStorage` so a reload can restore the session through `GET /api/session`. Scripts on the same origin can read it. Signing out or a `401` on an authenticated request clears the token. A protected page redirects to `/signin` with `reason=expired` and preserves the requested path in `next`. [Client session handling](client/src/auth/AuthContext.jsx)

## 8. Product owner decisions

| Decision                                                                                      | Recorded reference                                                                        |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Set the interview date before applications arrive and preserve it once a student has applied. | [C3/C4 contract decisions](docs/api/README.md#c1c3c4-contract-decisions)                  |
| Assessment completion is independent of Pass/Fail publication.                                | [Result visibility decision](docs/api/README.md#confirmed-schedule-and-result-visibility) |

The links point to the decisions recorded in the repository. Original product-owner post links are pending.

## 9. Not done

- The strict Classroom run reported four differences for CSV/PDF response bodies omitted from the examples and two wording differences for `roomId` validation on schedule edits. Both schedule edits returned the documented HTTP 400 and field paths. [Missing room](docs/api/05-schedules.md#L309) · [Unknown room](docs/api/05-schedules.md#L1033)
- The earlier cross-resource audit includes stale availability selections, submissions concurrent with intake edits, and position references. The current suite proves the oversized-ID refusal and C9 write locks. The remaining targeted C1/C3/C4/C5 audit scenarios need a dedicated rerun against `ad6c9a5`. [Audit scenarios](checks/pa4/campaign-edge-cases.md)
- The C5 stale-slot and in-flight intake scenarios above were not rerun; C5 now reads the campaign under the same lock as C3/C4/C9 writes, and slot identity across C4 edits is unchanged.
- Original product-owner post links, teammate review of PR #7, integration into `main`, and the submission ZIP are still open.

## 10. Verification on 2026-12-06

| Check                                        | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marker commands on Node 22 and PostgreSQL 17 | `npm ci --ignore-scripts` and `npm run seed` succeeded on separate empty databases for testing and demo data. With a random `JWT_SECRET`, `npm test` passed 65/65 in about 68 seconds. After `npm start`, `GET /api/campaigns` returned 200 in 844 ms. [CI for ad6c9a5](https://github.com/duynhan1412/clubflow/actions/runs/47605821983)                                                                                                                                              |
| Classroom replay on Express                  | Fresh seed and restart for each file. Default mode passed 112/112 examples with 29/29 endpoints exercised. Files 01–08 passed 8/8, 13/13, 7/7, 21/21, 26/26, 16/16, 12/12 and 9/9. Strict values passed 106/112.                                                                                                                                                                                                                                                                       |
| Built client offline                         | Rebuilding `client/dist/` reproduced the tracked output. The Chromium walk covered public campaigns, role sign-in and sign-out, draft and publication, interview setup, PDF application A06, applicant detail, screening, schedule generation/edit/CSV/confirmation, assigned CV and assessment, and published Pass/Fail with two notifications. The browser allowed only requests to the local preview.                                                                               |
| Restart without reseeding                    | The original session still returned 200. A06 remained Shortlisted, the schedule was still confirmed, the A01 note and assessment remained, and the applicant still saw the A01/A02 results and both notifications.                                                                                                                                                                                                                                                                     |
| Restart with a different JWT secret          | `GET /api/session` returned 401 for the old token. The browser removed it, displayed the session-expired message and returned to A06 after a successful sign-in.                                                                                                                                                                                                                                                                                                                       |
| Recheck on 2026-12-06 (Dũng)                 | On `pa4/dung-final-checks`: a fresh clone of `pa4/docs` passed `format:check`, `lint` and `npm test` (65/65, 88 s) with the marker's `.env`. After `ef4b041` (S4 setup order) the suite also passed 65/65 with no `JWT_SECRET` in the environment. `npm audit` flagged Multer ≤ 2.4.0 (high); `a5efe2c` moves to 2.5.0 (0 vulnerabilities, no install scripts) and keeps the 5 MB limit exact. Default Classroom replay after that commit, reseeding and restarting per file: 112/112. |
| S2 history and startup                       | The two §5 history commands over all 22 local and remote branches match only `server/.env.example` (empty placeholders), the CI workflow (`openssl rand`, password-free URL), this file and two test files with test-only keys. No `.env`, connection string with a password or JWT key was ever committed. `JWT_SECRET= npm start` stops with the missing-key message; with a random key, `GET /api/campaigns` returns 200.                                                           |
| S3 cross-origin read                         | The §5 request with `Origin: http://attacker.example` returned 200 with no `Access-Control-Allow-Origin` header.                                                                                                                                                                                                                                                                                                                                                                       |
| Tests as first committed, on the final code  | Each of the 17 test files checked out at the commit that added it (current `test/support/`, marker `.env`): 57/62 pass. The 5 failures are the three test-construction faults logged as PA#4 incidents in `AI-LOG.md`, none an assertion: C2's foreign-secret token built with `exp: undefined` (fixed in `7e8cdc1`), the S1 list file signing in before the app started (`c3ec38b`) and the S5 file reading `process.env.UPLOAD_DIR` instead of the server's folder (`670b0b1`).      |
