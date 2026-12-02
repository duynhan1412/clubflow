# PA#4 and PA#5 plan — Express back end, harness and final build

Status: proposal by Tạ Đức Dũng on 2026-12-02 for team review. Sources: `PA4-rubric-express-back-end.pdf`, `PA5-rubric-harness-and-ai-dossier.pdf`, `contract-check-README.md` and the ClubFlow final-project brief (Classroom). The rubrics win over this file.

Deadline for both: **2026-12-07 22:00**. The commit tagged `final` (PA#5 zip) is the build demoed in PA#6 on 2026-12-08. Target: PA#4 zip by 12:00 and PA#5 zip by 18:00 on 2026-12-07.

## 1. What the markers do

**PA#4** runs our server, not our description of it:

1. `npm ci --ignore-scripts` in `server/` from our lockfile, then no network. No package with an install script works (native `bcrypt`, Prisma, `sharp`): use `pg`, `bcryptjs` (or `crypto.scrypt`), `jsonwebtoken`, `multer`, `express`.
2. `server/.env.example` copied to `.env`; they set `PORT=3001`, `DATABASE_URL` (postgres:17) and a random `JWT_SECRET`; every other variable keeps our example value. Node 22 container, 1 CPU, 1 GB.
3. `npm test` on an empty database, offline, within 5 minutes.
4. `npm run seed` then `npm start` (answers within 30 s).
5. **Before each `docs/api/*.md` file and each check in `BACKEND.md` they seed again and restart**, so every file must create the state it needs through the API.
6. A marker walks C1–C11 from `client/dist/`, restarts the server without seeding (data must persist) and with another `JWT_SECRET` (a 401 must lead to sign-in with a message).
7. They read `server/src/`, the tests and every commit on every branch; they check out the commit that added each rule's test and expect it to fail there.

**PA#5** checks out `final` in a fresh folder, runs every gate command in `HARNESS.md`, compares with `checks/gates-final.txt`, reads `git log --follow -p` of the rules file, gate configuration, tests and `AI-LOG.md`, opens every commit `HARNESS.md` names and compares `AI-LOG.md` with the PA#2–PA#4 zips.

## 2. Findings that change the work

| Finding | Action | Owner | When |
| --- | --- | --- | --- |
| The official checker could not sign in on our PA#3 submission: `FRONTEND.md`'s Demo accounts header said `Alias`, the checker needs `Name in examples`. With the header renamed, 85/85 examples pass on the mock. | Rename the columns to `Name in examples \| Role \| E-mail \| Password`, add `studentB`; record as a PA#5 incident with a rule. | Dũng | 12-02 |
| Commit `c45433e` rewrote 4 "Asked for" lines of the PA#2 part of `AI-LOG.md`; PA#5 compares the log with the PA#2 zip. | Restore the 4 original lines verbatim and add a dated correction line. Never edit an earlier entry again. | Dũng | 12-02 |
| No CI exists and no gate has ever run. | Add formatter, linter and CI today so runs span more than one day and each gate goes red for a real reason. | Nhân | 12-02 |
| Contract files depend on each other (03 on 02's `contract-draft`, 05 on 04's A06, 06–08 on 05's confirmation). | Make each file start from a fresh seed and create its own state through the API. Record under `## Changes` before code. | each file's owner | 12-03 |
| `X-ClubFlow-Mock-Date` is mock-only; PA#4 reads today from `.env.example`. | Add `APP_TODAY` (example `2026-11-06`); examples needing an open campaign create and publish one around `APP_TODAY`. | Dũng (04), Nhân (02/03/05) | 12-03 |
| R3 requires **409 with the id of A01** for a second application to the same position; our contract returns 200. | Change 04 and the C5 screen. | Dũng | 12-03 |
| `studentB` must exist with an application of their own. | Map `studentB` to `applicant-2` (A03); no application ids move. | Nhân (seed), Dũng (docs) | 12-03 |

A scan of every commit on every branch found no `.env` file, connection string with a password or JWT key.

## 3. Ownership

Same feature boundaries as PA#3, so each member can explain their slice end to end in PA#6.

| | Trịnh Duy Nhân (24127094) | Tạ Đức Dũng (24127347) |
| --- | --- | --- |
| Endpoints | C1, C3, C4, C8, C9 | C2, C5, C6, C7, C10, C11, CV |
| Rules | R1 publish only when complete · R5 draft schedule follows the brief · R6 every edit rechecked · R7 confirmation conditions and lock | R2 application checked before storage · R3 one application per position · R4 decision changes one application · R8 assessments and results |
| Flaws | S3 CORS | S1 queries with parameters, allow-listed sort/filter · S2 no secret, stop without `JWT_SECRET` · S4 ownership and note secrecy · S5 upload limits |
| Shared parts | PostgreSQL schema/migrations, idempotent `npm run seed`, `docker-compose.yml` (no real password), Prettier/ESLint/CI, branch protection on `main`, `AGENTS.md` | `server/` skeleton (env module, error shape, validation, error handler), JWT/roles middleware, test harness, Multer upload, client on the real API, `client/dist/`, `brief.md` for PA#4 |
| PA#4 docs | `BACKEND.md` §1 Team, §2 How to run, §4 Data model, §6 Uploads; PA#4 self-assessment; PA#4 zip | `BACKEND.md` §3 Demo accounts, §5 Rules and checks, §7 Sign-in, §8 Product owner decisions, §9 Not done |
| PA#5 docs | `HARNESS.md` §1 Team, §2 Gates, §3 How to run; `checks/gates-final.txt`, `checks/ci-runs.png`, tag `final`, PA#5 zip | `HARNESS.md` §4 Rules timeline, §5 Self-review, §6 Human gates, §7 What we would change; PA#5 self-assessment |
| PA#6 | Slides (3) | Main-flow video (≤ 4 min) |

### PA#5 by criterion

PA#5 is scored mostly from history made between now and the deadline, so most of these tasks are daily habits rather than end-of-week documents.

| Criterion (points) | What earns the top band | Nhân | Dũng |
| --- | --- | --- | --- |
| 1. Rules file and how it changed (15) | `AGENTS.md` readable in two minutes: stack, the same commands as `HARNESS.md`, conventions, a never list about ClubFlow; it changes during the semester and at least two lines trace to an incident or AI-LOG entry | Owns `AGENTS.md`: server stack, gate commands, never list (12-03). Commits each later line separately with its reason. | Proposes incident-driven lines as they happen, at least: "the Demo accounts table uses the checker's column names; run `contract-check.mjs` before every hand-in" (PA#3 `Alias` incident) and "never edit an earlier AI-LOG entry; a correction is a new dated line" (`c45433e`). |
| 2. Gates that run and can fail (25) | `format:check`, `lint` and `test` each one command, pass on `final` in a fresh copy; CI runs the same commands on every push; every gate has a named red run or commit; nothing weakened | Prettier, ESLint, CI workflow with postgres:17 (12-02). First CI run red for real on unformatted/unlinted code, then fix commits. Keeps a list of the red run of each gate for `HARNESS.md` §2. `gates-final.txt` from a fresh clone of `final`; `ci-runs.png`. | Makes the test gate go red honestly through the red-test commits of R2–R4, R8, S1, S2, S4, S5. Never adds `.skip`, `eslint-disable` or a loosened assertion. |
| 3. Self-review (25) | ≥ 3 incidents from ≥ 2 milestones, each with the check that caught it, the fix commit and the rule added (or why none); ≥ 1 caught by an automated gate | Adds his PA#4 incidents the day they happen (R5/R6/R7 tests, CI). | Owns `HARNESS.md` §5; starts it on 12-02 with the five incidents in §6 below and appends PA#4 ones daily. |
| 4. AI-LOG for the whole project (20) | Every milestone, dated, in order, tool and request; PA#2–PA#4 entries unchanged; concrete Changed/Rejected; grows with the work; entries from both members | One entry per assistant task in his slice, same day. | Restores the 4 PA#2 lines changed in `c45433e` with a dated correction line (12-02); one entry per task in his slice, same day. |
| 5. Human gates (10) | Irreversible steps with who ran them and where it is recorded; ≥ 1 piece of work not delegated, with its `Tool: none` or Rejected entry; no secret ever committed; `.env.example` without values | Branch protection on `main` (PR + green CI) as the setting that stops the assistant; runs migrations/seed resets himself; `docker-compose.yml` and `.env.example` hold placeholders only. One `Tool: none` task (for example writing the R5–R7 test cases by hand). | Writes `HARNESS.md` §6; runs the secret scan of every branch before each zip; creates no real CV or personal data. One `Tool: none` task (for example the final zip, tag and submission). |
| 6. Commit history of the harness (5) | One commit per change to the rules file, a gate or AI-LOG, made during the milestone, message says what and why | Same rule for his harness commits. | Same rule for his harness commits. |

`HARNESS.md` sections: §1 Team, §2 Gates, §3 How to run them — Nhân; §4 Rules-file timeline, §5 Self-review, §6 Human gates, §7 What we would change — Dũng. Both read the whole file before the PA#6 oral, because the oral starts from it.

## 4. Schedule

| Date | Nhân | Dũng |
| --- | --- | --- |
| 12-02 | Prettier + ESLint configs and `format:check`/`lint` scripts, committed **before** formatting so the first CI run is genuinely red; then a separate formatting commit. `.github/workflows/ci.yml` running the same commands on every push with a postgres:17 service. Protect `main` (PR + green CI). | Restore the 4 AI-LOG lines; rename the Demo accounts columns and add `studentB`; start `HARNESS.md` with the incidents already known (§6). |
| 12-03 | `AGENTS.md` for the server: stack, the gate commands, never list (`.env`, `cors()` without options, string-built queries, editing or skipping a test to pass, schema changes outside a migration, real student data). Each new line names its reason. Migrations and seed. Contract changes for 02/03/05. | Contract changes for 01/04/06/07/08. `server/` skeleton, env module, error shape, validation, test harness. PA#4 `brief.md` (the real prompts, with the test-first order and "never change a test, the contract or the seed to pass"). |
| 12-04 | R1 tests (red, committed) → C1/C3; C4. | S2 + JWT tests (wrong secret, `alg: none`, expired, edited payload; same answer for wrong password and unknown e-mail) (red) → sign-in, `bcryptjs`, role middleware. |
| 12-05 | R5, R6, R7, S3 tests (red) → C8/C9 in SQL. | R2, R3, R4, S1, S5 tests (red) → C5, C6, C7, Multer upload to `UPLOAD_DIR`. |
| 12-06 | Run `contract-check.mjs` after a fresh seed for every file; fix. `BACKEND.md` sections. | R8, S4 tests (red) → C10/C11. Client on the real API (401 → sign-in with message; server reasons on screen); rebuild `client/dist/`. `BACKEND.md` sections. |
| 12-07 AM | Clean-copy run exactly as the markers do; PA#4 self-assessment; PA#4 zip. | `HARNESS.md` §4–§7 final pass. |
| 12-07 PM | `gates-final.txt` from a fresh clone, `ci-runs.png`, `git tag final`, PA#5 zip. | PA#5 self-assessment; video. |
| 12-07 eve | Cross-review rehearsal for PA#6: each explains the other's commits, incidents and rules-file lines. | Same. |

## 5. Working rules for both

- **Test first:** write the test named with its id first (`R3 second application for the same position returns 409`), include the request that must succeed, run it, see it fail for the right reason, commit it; then ask for the code. One commit per rule or resource.
- **Before each request to the assistant, commit.** After it, read `git diff -- server/test docs/api` and reject any change you did not ask for; note it in `AI-LOG.md` under `## PA#4`.
- **Never weaken a gate:** no `.skip`/`.only`, no loosened assertion, no disabled lint rule or `eslint-disable`, no CI step that cannot fail. If one must change, the reason goes in the commit message and `HARNESS.md`.
- **Harness commits are their own commits:** each change to `AGENTS.md`, a gate file or `AI-LOG.md` separately, on the day it happens, never bunched on the last evening.
- **AI-LOG:** add entries the same day; never edit an earlier entry — a correction is a new dated line. Record at least one `Tool: none` task per member (work kept from the assistant) for PA#5's human gates.
- **Merges to `main`:** through a PR reviewed by the other member.
- Commit under your own name (`git config user.name`/`user.email` in the repository on each machine).

## 6. Incidents already on record (HARNESS.md §5)

| Milestone | What the assistant produced | Caught by | Fix |
| --- | --- | --- | --- |
| PA#2 | Badge/eyebrow text at 14 px | 360 px text-size script | `10d5138` |
| PA#2 | "Xem chi tiết" anchors on the `<details>` element, so the detail stayed closed | JavaScript-off click test | `570676a` |
| PA#3 | Visually hidden table text widened the 360 px review page to 691 px | Browser width check | `a5fe6a4` |
| PA#3 | Unsaved-changes dialog after a successful first draft save | Reviewer reading the diff | `173ab26` |
| PA#3 | Demo accounts column named `Alias`, so the official checker signed in as nobody | `contract-check.mjs` (automated gate) | 12-02 commit + new `AGENTS.md` rule |

PA#4's red tests will add incidents caught by an automated gate.

## 7. Human gates to record (HARNESS.md §6)

Pushing/merging to `main`, resetting or migrating a database, confirming a schedule (becomes read-only), publishing results, uploading a real student's CV, creating the `final` tag and submitting a zip. For each: who ran it and where it is recorded (commit author, never-list line, branch protection, CI).

## 8. Risks

- CI starts on 12-02, so `ci-runs.png` covers PA#4 and the final build only; do not fabricate earlier runs.
- PA#4 and PA#5 share `SELF_ASSESSMENT_REPORT.md`: commit the PA#4 version, zip PA#4, then commit the PA#5 version and tag `final`.
- `gates-final.txt` must be produced from a fresh clone of the commit that becomes `final`; any later code change means running it again.
- Nhân's machine needs Docker or PostgreSQL 17 for `npm test`.
