# ClubFlow PA#4 project rules

## Scope and ownership

Implement C1–C11 against the PA#3 API contract on Express and PostgreSQL. Follow the official PA#4 rubric first, then [REQUIREMENTS.md §12](REQUIREMENTS.md#12-pa4---express-back-end) and the [team plan](PA4-PA5-PLAN.md).

| Member                    | PA#4 ownership                                                                                                       |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Trịnh Duy Nhân (24127094) | C1, C3, C4, C8, C9, R1/R5–R7, S3, schema/migrations, seed, format/lint/CI, rules and PA#4 self-assessment            |
| Tạ Đức Dũng (24127347)    | C2, C5–C7, C10–C11 and CVs, R2–R4/R8, S1/S2/S4/S5, Express scaffold, auth, tests setup, client integration and brief |

Coordinate changes to a teammate's files and cross-resource contracts. Both members review shared changes. Merge to `main` through a teammate-reviewed PR with green CI. Commit and push only with explicit authorization.

## Stack and commands

- Target Node 22, Express, PostgreSQL 17 via `pg`, `bcryptjs`, `jsonwebtoken`, and Multer. Put the API under `/api` and listen on `PORT` on all interfaces. Keep routes, middleware, data access and environment loading in separate modules under `server/src/`.
- Commit schema migrations, `server/package-lock.json` and `server/.env.example`. Document `PORT`, `DATABASE_URL`, `JWT_SECRET`, `UPLOAD_DIR`, `APP_TODAY` and `CORS_ORIGIN` if used. Read the database address only from `DATABASE_URL`. Make `npm run seed` restore the same fictional fixtures on empty and already seeded databases, including the required demo accounts and A01 screening note.
- Run `npm run format:check`, `npm run lint` and `npm run check:tests` at the root. `check:tests` fails when a commit changes an existing server test together with code, or without a `Test-change: <reason>` line in its message. For PA#4 marking, run `npm ci --ignore-scripts`, `npm test`, `npm run seed` and `npm start` in `server/`. Tests start with an empty database, create their own data and finish offline within five minutes. The server must answer within 30 seconds of startup.

## Contract, tests and integration

1. Document changes under `## Changes` in `docs/api/` and commit them before implementation. Pair every executable request with its expected response. Each contract file and each `BACKEND.md` check starts from a fresh seed and uses API requests to create any additional state. Use `APP_TODAY` for deterministic dates. Keep `X-ClubFlow-Mock-Date` out of the Express API.
2. Write real HTTP tests named with R1–R8 or S1–S5 first. Include a request that must succeed so a missing route cannot satisfy a refusal assertion. Run the test red for the intended reason and have its author commit it before the implementation. Review `git diff -- server/test docs/api` after each assistant change. Stop and report if a test, contract or seed appears to require changing to pass.
3. Validate body, path and query input before use. Return the shared error envelope with field-level 400 errors, 404 for missing resources and no exposed stack traces. Verify JWT signatures and expiry (at most 24 hours), derive roles from verified claims and give the same sign-in response for an unknown e-mail and wrong password.
4. Keep React calls relative through the shared `/api` client. On 401, clear the session and redirect to sign-in with a message. Show server refusal and schedule reasons, preserve valid form input and keep the existing accessible loading, Retry and empty states. Follow the [responsive and accessibility requirements](REQUIREMENTS.md#71-responsive-and-accessible-ui). Use the PA#3 mock for frontend work when needed.

## Business rules and security

- Enforce R1–R8 on direct requests. Validate applications before storing any data or CV. Duplicate position applications return 409 with the existing ID. A01 and A02 belong to the same applicant and have independent screening decisions.
- Schedule only Shortlisted applications. For each application take the first valid slot, interviewer and room in sequence or give an Unassigned reason. Use one campaign duration (15, 20 or 30 minutes). Recheck qualifications, availability and applicant, interviewer and room overlaps on every edit.
- Confirm only after applications close, all applications are reviewed and every Shortlisted application has exactly one valid assignment. Return 409 with the blockers when confirmation is refused. Confirmation locks campaign, application/screening and schedule changes. Only an assigned interviewer can assess once after confirmation. Results and notifications are per application and become visible to its owner after publication.
- Enforce S1–S5. Use parameterized queries and allow-listed sort/filter fields. Stop at startup if `JWT_SECRET` is missing. Keep CORS disabled with the proxy or restrict it to `CORS_ORIGIN`. Scope applicant data to its owner and interviewer interviews and CVs to confirmed assignments. Screening notes are Executive-only.
- Accept CVs of at most 5 MB with a `%PDF-` signature. Use server-generated names under `UPLOAD_DIR` outside `server/src/`, serve authorized downloads as `application/pdf` and clean up rejected uploads.

## Never

- Never commit `.env`, real secrets, real student data or uploads. Never add an install-script dependency or change the schema outside migrations.
- Never use bare `cors()`, interpolate request values into SQL, serve CVs through public static routes or trust a role from a request body.
- Never weaken a gate, skip a test or change an assertion to get a pass. Never fabricate Git, CI or test evidence.
- Never rewrite earlier AI log entries. Append a dated correction (see the `c45433e` incident in [the team plan](PA4-PA5-PLAN.md#2-findings-that-change-the-work)).

## Delivery

- Use `Name in examples | Role | E-mail | Password` for the checker’s Demo accounts table, including `studentB`. The PA#3 `Alias` header broke sign-in during replay. Run the Classroom checker before hand-in and reseed and restart for each contract file and each `BACKEND.md` check.
- Rebuild `client/dist/` and walk C1–C11 offline against Express. Verify persistence after restart without reseeding and sign-in redirection after changing the JWT secret.
- Record real PA#4 prompts in `brief.md` and dated work and checks in the cumulative `AI-LOG.md`. Keep rubric deliverables and test names in English and retain verbatim prompts. Complete `BACKEND.md` and the evidence-based self-assessment.
- PA#4 is due 2026-12-07 at 22:00 (Asia/Saigon). Package the repository folder with hidden `.git` and fresh `client/dist/`. Exclude every `node_modules/`, `.env` and upload. Use ascending student IDs and the claimed total in the ZIP filename.
