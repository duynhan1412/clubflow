# Self-assessment — ClubFlow PA#3

Submitted by:

- 24127094 — Trịnh Duy Nhân
- 24127347 — Tạ Đức Dũng

Total claimed: **85 / 100** (ZIP: `24127094-24127347_85.zip`).

Scored on 2026-11-30 from the integrated repository (`main` after merging PR #3 and `pa3/dung-frontend`), following the official PA#3 rubric criteria and weights summarised in [REQUIREMENTS.md §11](REQUIREMENTS.md#11-pa3---react-front-end-contract-and-mock). The previous provisional 23/100 described the checkout before integration and is kept in Git history.

## Assessment against the rubric

| Criterion | Max | Claim | Evidence |
| --- | ---: | ---: | --- |
| 1. The whole main flow, in React | 25 | 21 | Every step C1–C11 has a React screen in `client/` (routes in [FRONTEND.md](FRONTEND.md#routes-and-endpoints)). Walked in a browser against the mock on 2026-11-30 (AI-LOG, Dũng's 2026-11-30 entries): public campaign → sign-in → closed-campaign refusal with inputs kept (C5) → my applications/detail (C6) → review detail with internal note and decisions (C7) → C4 availability saved → C8 generate (4 Proposed) → C9 confirm (read-only) → interviewer assessment (C10) → results recorded and published, applicant sees Pass/Fail and notifications (C11). We deduct because C3 publish, C5's successful 201 submission and the C7 Shortlist/Reject buttons were exercised through the API replay rather than clicked in the browser, and server error text is English while the UI is Vietnamese. |
| 2. Routing, sign-in and shared state | 10 | 9 | React Router data router (`client/src/router.jsx`), `AuthProvider` with token restore through `GET /api/session`, `RequireRole` for each role, `/signin?next=` return path, NotAllowed for another role's route, sign-out to `/`. Checked in the browser (signed-out schedule visit returned to the schedule after Executive sign-in; wrong-role pages). The demo token in `localStorage` is a documented PA#3 decision, not real authentication. |
| 3. Data from the API: loading, errors, empty lists | 10 | 9 | All business data comes from relative `/api` calls through `client/src/api/client.js`; `AsyncState` gives loading, error + Retry, empty and success states. Error mode showed Retry, and Retry recovered after restarting in normal mode with zero page navigations; empty mode rendered all 11 routes without script errors; slow mode keeps the loading states for about 2 s. Nhân's modules keep their own equivalent state components. |
| 4. Forms | 10 | 8 | Sign-in, C3, C4, C5, C7 note/decision, C8 rows, C10 assessment and C11 result forms have visible labels, client checks matching the contract, server `fieldErrors` mapped to controls and an error summary; refused submissions keep the entered values (checked for C5 closed refusal and sign-in). Deduction: server messages are English, and not every refusal path was clicked in the browser. |
| 5. The contract and the mock | 15 | 12 | `docs/api/README.md` plus eight resource files cover all 29 method/paths with one error shape, field rules and 85 paired examples; each file has `## Changes`. `mock/server.mjs` uses Node built-ins only, loads `mock/data/`, keeps changes in memory, logs method/path/status, supports `normal`, `slow`, `error` (sign-in exempt) and `empty`, and keeps demo tokens valid across restarts. [checks/pa3/contract-replay.md](checks/pa3/contract-replay.md): all 85 exchanges matched status, content type and JSON field names on a fresh mock. Contract commits precede mock and UI commits for every slice. Deduction: the official Classroom `contract-check.mjs` was not run on the integrated build, and 05's example message strings differ from the handler (a strict-values run would flag them). |
| 6. Responsive, semantic, valid | 5 | 5 | 45 browser checks (15 routes × 360/768/1280 px): one `h1` and one `main` each, `clientWidth` equals the width, no page-level horizontal scroll; standalone controls ≥ 44 px at 360 px after the fixes in `173ab26` and `a5fe6a4`. [checks/pa3/validator-rendered-screens.md](checks/pa3/validator-rendered-screens.md): W3C Nu reports 0 errors on 18 rendered screens (4 "article lacks heading" infos on C8). Tables scroll only inside their wrapper. |
| 7. The brief and the rules file | 10 | 9 | [brief.md](brief.md) holds both members' real PA#3 prompts in order and the implementation handoff; [AGENTS.md](AGENTS.md) records the React/Vite stack, contract-first workflow, ownership and never list. Some later prompts are short and rely on the repository handoff. |
| 8. AI-LOG.md | 10 | 8 | [AI-LOG.md](AI-LOG.md#pa3) records each assistant task with request, kept/changed/rejected work and checks, including errors caught by checks (visually hidden table text widening the 360 px review page to 691 px; the unsaved-changes prompt after a successful save; 24 px breadcrumbs). Entry format is not fully uniform across the two members. |
| 9. Commit history | 5 | 4 | Both slices show contract → mock → UI: Nhân `d1fca46` → `080af22`/`977bf11` → `5a52826`/`8186b79`; Dũng `44d1ad1` → `dff6bc0` → `a5fe6a4`, then fixes `173ab26`. Each commit is authored by the member who requested the work. Dũng's UI is one large commit rather than one per screen. |
| **Total** | **100** | **85** | |

## Feature status

| Steps | Status |
| --- | --- |
| C1, C3, C4 | Working against the mock; C3 publish validation and overlap refusal covered by contract examples. |
| C2 | Working: sign-in/out, role homes, protected routes with return path. |
| C5, C6 | Working: multipart apply with PDF/size/word checks, reopen on duplicate, closed refusal; own applications, confirmed interview and published result per application. |
| C7 | Working: statistics, search/filter/sort/pagination in the URL, CSV export, non-overlay detail panel, CV, internal note, per-application decisions, read-only after confirmation. |
| C8, C9 | Working: generate, edit/resolve/assign through Save, export, blockers, confirmation and read-only state. |
| C10, C11 | Working: assigned confirmed interviews, CV, one assessment each; per-application Pass/Fail, publish, in-app notifications. |

## What we did not manage

- The official Classroom contract checker was not run on the final integrated build; only our own replay of the 85 documented exchanges (see `checks/pa3/contract-replay.md`).
- API error messages are English; the Vietnamese UI translates known codes and shows the server text otherwise.
- C3 publish, C5's successful submission and the C7 decision buttons were verified through API examples, not clicked in the browser on the final build.
- Formatter, linter and CI planned in `PA3-PLAN.md` were not set up; they are needed for PA#5.

## What we would do differently

Build the shared runner and React shell on the first day so each slice can be checked end to end as it is written, instead of integrating on the deadline day. Keep the official checker in a location both members can run.
