# ClubFlow PA#4 back end

Status as of 2026-12-05. The PostgreSQL migrations, demo seed, Express server, sign-in, C2, C5–C7, C10–C11 and their HTTP tests were integrated from `pa4/dung-server`. On `pa4/nhan-campaigns`, the C1, C3 and C4 implementation is in the working tree and the R1 tests are in commit `943b94c`. The Express Classroom replay passed `01` (8/8), `02` (13/13) and `03` (7/7) with `--strict-values`. File `04` passed 21/21 with the default comparison, which allows the documented CSV and PDF bodies to be omitted from their response examples. Each file started from a fresh seed. C8 and C9 are pending.

## 1. Team

| Name           | Student ID | PA#4 responsibility                                                                          |
| -------------- | ---------- | -------------------------------------------------------------------------------------------- |
| Trịnh Duy Nhân | 24127094   | C1, C3, C4, C8, C9, R1, R5–R7, S3, schema, migrations and seed                               |
| Tạ Đức Dũng    | 24127347   | C2, C5–C7, C10–C11, R2–R4, R8, S1, S2, S4, S5, server scaffold, tests and client integration |

## 2. How to run it

The target runtime is Node.js 22 and PostgreSQL 17. Run `npm ci --ignore-scripts` in `server/`, copy `.env.example` to `.env`, and set `DATABASE_URL` to a dedicated demo database. Set `UPLOAD_DIR` to a directory dedicated to that database or use the default `server/uploads/`. Run `npm run seed` to apply migrations and restore the demo. **Stop Express before seeding. The seed replaces all ClubFlow records in that database.** Use `npm run migrate` to prepare a separate empty database for tests.

Once the Express server and tests are available, set `JWT_SECRET`, run `npm test` against the empty database, then use the demo database for `npm run seed` followed by `npm start`. Seed and restart before each contract file and each rule/security check. Restart without seeding to verify persistence.

Run `npm run check:seed` from `server/` with `DATABASE_URL` set to a disposable PostgreSQL database and `pdfinfo` and `pdftotext` available on `PATH`. The database account needs permission to create a schema. The check creates and removes a temporary schema and upload directory. It verifies the application fields, ordered slots, readable PDF fixtures, rollback after a CV write failure and successful reseeding.

| Variable       | Planned use                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `PORT`         | Express listens on all interfaces and serves the API under `/api`. The marker uses `3001`.                             |
| `DATABASE_URL` | PostgreSQL connection URI supplied by the runner.                                                                      |
| `JWT_SECRET`   | Required signing and verification key. Startup fails if it is missing.                                                 |
| `UPLOAD_DIR`   | Filesystem directory for CVs outside `server/src/`.                                                                    |
| `APP_TODAY`    | Campaign-local date used for deterministic checks. The proposed example value is `2026-11-06`.                         |
| `CORS_ORIGIN`  | Optional exact allowed origin if a separate frontend origin is needed. Same-origin proxy mode uses no CORS middleware. |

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

Each check is an HTTP test in `server/test/` whose name starts with the rule ID. Every test starts from the seed, builds any extra state it needs and includes a request that must succeed. Run them with `npm test` in `server/`.

| ID  | Check                                                                                                                                            | Test file and names                                                                                                                                                                                                                                                                 | Code                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| R1  | Refuse a missing interview date, reversed intake dates or an unset quota. Report field errors, keep Draft, then correct and publish.             | [R1 publication tests](server/test/r1-campaign-publication.test.mjs). All three verify C1 can read the campaign after correction.                                                                                                                                                   | [C3 route](server/src/routes/campaigns.mjs)                                  |
| R2  | Submit a valid multipart application. Refuse invalid input or a closed campaign without leaving a record or CV.                                  | `r2-application-checked.test.mjs`: “R2 a valid application is stored with its CV”, “R2 a statement over 300 words is refused …”, “R2 a missing CV, a non-PDF CV and missing fields are each explained”, “R2 a closed campaign refuses …”                                            | `src/routes/applications.mjs` (`readApplication`, `apply`)                   |
| R3  | Refuse a duplicate position submission with `409` and the existing ID. Allow another position in an open campaign.                               | `r3-one-application-per-position.test.mjs`: “R3 second application for the same position returns 409 with the id of A01”, “R3 another position of the same campaign is allowed …”                                                                                                   | `src/routes/applications.mjs` (`existingApplicationId` before any write)     |
| R4  | Change A01's decision or note and verify A02 is unchanged.                                                                                       | `r4-decision-one-application.test.mjs`: “R4 rejecting A01 and changing its note leaves A02 as it was”, “R4 shortlisting A02 again does not change A01”, “R4 a decision other than Shortlisted or Rejected is refused …”                                                             | `src/routes/review.mjs` (`decide`), `src/db/applications.mjs`                |
| R5  | Generate for shortlisted applications in the documented order, including an Unassigned reason where no valid combination exists.                 | Pending                                                                                                                                                                                                                                                                             | Pending                                                                      |
| R6  | Save overlapping assignments and verify that each affected row identifies the other. Repeat for applicant, interviewer and room conflicts.       | Pending                                                                                                                                                                                                                                                                             | Pending                                                                      |
| R7  | Refuse confirmation with blockers. Repair the draft, confirm, then verify that subsequent campaign, screening and schedule edits are refused.    | Pending                                                                                                                                                                                                                                                                             | Pending                                                                      |
| R8  | Allow one assessment by the assigned interviewer after confirmation. Publish results per application and verify that only their owner sees them. | `r8-assessments-and-results.test.mjs`: “R8 only the assigned interviewer submits one assessment, after confirmation”, “R8 results wait for confirmation …”, “R8 Pass and Fail are per application; the applicant sees each after publication …”                                     | `src/routes/interviews.mjs`, `src/routes/results.mjs`, `src/db/outcomes.mjs` |
| S1  | Exercise sign-in and all search, filter and sort inputs using the rubric cases. Check a valid sign-in and list request in the same test.         | `s1-injection.test.mjs`: “S1 sign-in with SQL in the e-mail or password fails without a 500”; `s1-list-parameters.test.mjs`: “S1 a real search, filter and sort still work”, “S1 SQL in search returns no extra rows …”, “S1 SQL in a filter or sort parameter is refused with 400” | Parameterized queries in `src/db/`; allow-lists in `src/routes/review.mjs`   |
| S2  | Check Git history for secrets and verify startup fails without `JWT_SECRET`. Verify successful startup with a configured test key.               | `s2-jwt-secret.test.mjs`: “S2 the server stops with a message when JWT_SECRET is missing”, “S2 the server starts and answers with JWT_SECRET set”                                                                                                                                   | `src/config/env.mjs`, `src/server.mjs`                                       |
| S3  | Send the rubric's cross-origin request and confirm the route succeeds without an allow-all or reflected origin header.                           | Pending                                                                                                                                                                                                                                                                             | Pending                                                                      |
| S4  | Verify allowed and refused application, interview and CV reads. Check the A01 note across Applicant and Interviewer responses.                   | `s4-applicant-ownership.test.mjs` and `s4-interviewer-scope.test.mjs`: “S4 studentB reads only their own application and list”, “S4 int-comms cannot read A01 or its CV …”, “S4 the A01 note appears in no interviewer or applicant answer …”                                       | `src/middleware/auth.mjs`, owner and assignment checks in `src/routes/`      |
| S5  | Refuse an oversized CV and a non-PDF payload. Store a valid PDF with a server-generated name and serve it as `application/pdf`.                  | `s5-upload-limits.test.mjs`: “S5 a CV of 5 MB plus one byte is refused …”, “S5 an HTML file named cv.pdf …”, “S5 a PDF named ../../index.js is stored under a server-made name …”                                                                                                   | `src/routes/applications.mjs` (Multer), `src/storage/cvs.mjs`                |

The paired requests and expected responses for each endpoint are in the [contract files](docs/api/README.md).

Additional replay details for the HTTP tests:

- **R6** uses the seeded A01/A02 overlap for an applicant conflict. After moving A02 to 09:20, put A02 and A03 in the same room to isolate a room conflict. For an interviewer conflict, create a separate campaign with intake open on `APP_TODAY`, submit and shortlist two applications from distinct students with the same two available slots, and assign both to the same qualified interviewer at the same time in different rooms. Each test also saves a valid assignment and checks that the corresponding conflict clears.
- **R7** first checks blockers A01, A02 and A04. Move A02 to 09:20, extend the content interviewer's availability and assign A04 at 10:00. Confirm the repaired draft and verify the write locks.
- **R4 and S4** change A01's note as Executive and read A02 to verify its own note and decision. Sign in as `studentB`, read A03, then request A01 through the applicant route. Check allowed and refused CV downloads with the roles and schedule state defined by the contract.

## 6. Uploads

The planned CV endpoint uses Multer to accept PDF files up to 5,242,880 bytes and checks that the bytes start with `%PDF-`. The server generates the storage name under `UPLOAD_DIR` and tracks metadata in PostgreSQL. The authenticated download route permits Executives and the assigned interviewer after confirmation. See the [CV contract](docs/api/04-applications.md#get-apiapplicationsapplicationidcv--cv-file).

## 7. Sign-in

`POST /api/session` compares the password with `bcryptjs` (also for unknown e-mails, against a fixed hash, so both answer alike) and returns a JWT signed with `JWT_SECRET` using HS256 that expires after 24 hours. Every protected route verifies the signature with HS256 only, then reads the account again, so a deleted account or a changed role is refused with `401`. The server does not start without `JWT_SECRET`. See [`src/middleware/auth.mjs`](server/src/middleware/auth.mjs).

The [React client](client/src/auth/AuthContext.jsx) keeps the token in `localStorage` so a reload restores the session through `GET /api/session`. Scripts on the same origin can read it. Signing out or any `401` clears the token; a protected page then opens `/signin?reason=expired`, which tells the user the session expired. A token signed with an old secret gets the same `401`.

## 8. Product owner decisions

| Decision                                                                                      | Recorded reference                                                                        |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Set the interview date before applications arrive and preserve it once a student has applied. | [C3/C4 contract decisions](docs/api/README.md#c1c3c4-contract-decisions)                  |
| Assessment completion is independent of Pass/Fail publication.                                | [Result visibility decision](docs/api/README.md#confirmed-schedule-and-result-visibility) |

The links point to the decisions recorded in the repository. Original product-owner post links are pending.

## 9. Not done

- C1/C3/C4 regression coverage remains open. The audit reproduced stale interview selections, oversized IDs and an in-flight application during an intake edit. Additional checks cover public campaign selection, concurrent publication and position references. Rechecking an existing Draft immediately after a C4 save requires C8, and verifying C3/C4 locks after confirmation through the API requires C9. [Reproductions and outstanding checks](checks/pa4/campaign-edge-cases.md)
- C8 and C9 (Nhân) and the checks R5–R7 and S3.
- The Express Classroom replay for `05`–`08` requires the C8/C9 schedule and confirmation endpoints. Those setup requests returned `404`, leaving the dependent interview, result and notification examples without a Confirmed schedule.
- The offline C1–C11 walkthrough on the built client and the restart persistence check.
