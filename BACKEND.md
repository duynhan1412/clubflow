# ClubFlow PA#4 back end

Status as of 2026-12-03. The PostgreSQL migrations and demo seed are available. The Express server and HTTP tests are pending.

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

The matrix records planned HTTP coverage. Implementation file paths, actual test names and paired executable requests and responses are pending. Each completed check must build any extra state through the API on a fresh seed and include a request that must succeed.

| ID  | Check to document and verify                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | Refuse invalid publication with field errors, then complete a draft and publish it.                                                              |
| R2  | Submit a valid multipart application. Refuse invalid input or a closed campaign without leaving a record or CV.                                  |
| R3  | Refuse a duplicate position submission with `409` and the existing ID. Allow another position in an open campaign.                               |
| R4  | Change A01's decision or note and verify A02 is unchanged.                                                                                       |
| R5  | Generate for shortlisted applications in the documented order, including an Unassigned reason where no valid combination exists.                 |
| R6  | Save overlapping assignments and verify that each affected row identifies the other. Repeat for applicant, interviewer and room conflicts.       |
| R7  | Refuse confirmation with blockers. Repair the draft, confirm, then verify that subsequent campaign, screening and schedule edits are refused.    |
| R8  | Allow one assessment by the assigned interviewer after confirmation. Publish results per application and verify that only their owner sees them. |
| S1  | Exercise sign-in and all search, filter and sort inputs using the rubric cases. Check a valid sign-in and list request in the same test.         |
| S2  | Check Git history for secrets and verify startup fails without `JWT_SECRET`. Verify successful startup with a configured test key.               |
| S3  | Send the rubric's cross-origin request and confirm the route succeeds without an allow-all or reflected origin header.                           |
| S4  | Verify allowed and refused application, interview and CV reads. Check the A01 note across Applicant and Interviewer responses.                   |
| S5  | Refuse an oversized CV and a non-PDF payload. Store a valid PDF with a server-generated name and serve it as `application/pdf`.                  |

Additional replay details for the HTTP tests:

- **R6** uses the seeded A01/A02 overlap for an applicant conflict. After moving A02 to 09:20, put A02 and A03 in the same room to isolate a room conflict. For an interviewer conflict, create a separate campaign with intake open on `APP_TODAY`, submit and shortlist two applications from distinct students with the same two available slots, and assign both to the same qualified interviewer at the same time in different rooms. Each test also saves a valid assignment and checks that the corresponding conflict clears.
- **R7** first checks blockers A01, A02 and A04. Move A02 to 09:20, extend the content interviewer's availability and assign A04 at 10:00. Confirm the repaired draft and verify the write locks.
- **R4 and S4** change A01's note as Executive and read A02 to verify its own note and decision. Sign in as `studentB`, read A03, then request A01 through the applicant route. Check allowed and refused CV downloads with the roles and schedule state defined by the contract.

## 6. Uploads

The planned CV endpoint uses Multer to accept PDF files up to 5,242,880 bytes and checks that the bytes start with `%PDF-`. The server generates the storage name under `UPLOAD_DIR` and tracks metadata in PostgreSQL. The authenticated download route permits Executives and the assigned interviewer after confirmation. See the [CV contract](docs/api/04-applications.md#get-apiapplicationsapplicationidcv--cv-file).

## 7. Sign-in

The [existing React client](client/src/auth/AuthContext.jsx) stores the token in browser `localStorage` so a reload can restore the session through `GET /api/session`. The PA#4 target keeps that behavior with a signed JWT whose lifetime is at most 24 hours. The token is accessible to client-side scripts under the same origin. Signing out or receiving a protected-route `401` clears the session. The JWT replacement and secret-change redirect still need an Express integration check.

## 8. Product owner decisions

| Decision                                                                                      | Recorded reference                                                                        |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Set the interview date before applications arrive and preserve it once a student has applied. | [C3/C4 contract decisions](docs/api/README.md#c1c3c4-contract-decisions)                  |
| Assessment completion is independent of Pass/Fail publication.                                | [Result visibility decision](docs/api/README.md#confirmed-schedule-and-result-visibility) |

The links point to the decisions recorded in the repository. Original product-owner post links are pending.

## 9. Not done

- Express and API upload/download handling are pending. The PA#3 mock is the available API implementation.
- PA#4 replay still needs independent examples and the R3 duplicate response update in the contract. See the [team plan](PA4-PA5-PLAN.md#2-findings-that-change-the-work).
- HTTP evidence for R1–R8 and S1–S5, the Classroom checker run, the offline C1–C11 walkthrough, restart persistence and JWT secret-change verification are pending.
