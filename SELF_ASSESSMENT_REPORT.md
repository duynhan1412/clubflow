# Self-assessment — ClubFlow PA#3

Submitted by:

- 24127094 — Trịnh Duy Nhân
- 24127347 — Tạ Đức Dũng

Total claimed for the current local snapshot: **23 / 100**.

Status: provisional progress assessment as of 2026-11-30 (Asia/Saigon), updated for the C1/C3/C4/C8/C9 handlers and feature modules, the latest C8/C9 UI review, and the current local Git history; not a completed submission. Reassess after integration and runtime verification. The 87/100 previously recorded in this file assessed PA#2 and does not carry over to PA#3; that report remains in Git history at `5548c61:SELF_ASSESSMENT_REPORT.md`.

## Basis and evidence boundary

This assessment follows the official **PA#3 — Front end in React · rubric**, supplied as `../PA3-rubric-react-front-end.pdf`: criteria and weights on page 5, scoring bands on pages 6–10, and submission/self-assessment rules on pages 10–11. The structure follows `../SELF_ASSESSMENT_REPORT template.pdf`. Both source PDFs and the official checker are available in the parent course-material directory, outside the repository. [REQUIREMENTS.md](REQUIREMENTS.md#11-pa3---react-front-end-contract-and-mock) contains the repository summary; the official rubric takes precedence.

Evidence includes the current working tree on `pa3/nhan-mock`, with HEAD `481d830`. The C1/C3/C4 and C8/C9 resource contracts, seed fixtures and three direct-call mock route modules are committed. The C8/C9 schedule feature, its integration README, a C4 schedule link, and the latest `brief.md`/`AI-LOG.md` updates are local working-tree changes; they are not counted as committed history. No remote progress is inferred.

This checkout has no Vite entry point, package manifest, React Router, shared API client, `client/dist/`, `mock/server.mjs` or `FRONTEND.md`. It does contain React feature modules for C1/C3/C4 and C8/C9 under `client/features/`, but they cannot be mounted or opened as an app here. The root HTML/CSS, screenshots and W3C reports are PA#2 artifacts, not evidence that the PA#3 React app works.

## Assessment against the official rubric

| Criterion | Max | Claim | Evidence and remaining gap |
| --- | ---: | ---: | --- |
| 1. The whole main flow, in React | 25 | 0 | React source modules now exist for C1/C3/C4 and C8/C9, including campaign, interview setup and schedule screens. The checkout still has no Vite entry point, router, package manifest or `client/dist/`, and C2, C5–C7 and C10–C11 screens are absent. The app cannot be opened from `client/dist/`; no runtime points are claimed. [PROTOTYPE.md](PROTOTYPE.md) remains only the PA#2 reference. |
| 2. Routing, sign-in and shared state | 10 | 0 | No React router, auth context, sign-in/out, protected routes, role homes, return paths or API-driven shared state are implemented locally. The session routes in [docs/api/README.md](docs/api/README.md#endpoint-table-and-contract-status) are proposals. The rubric explicitly assigns 0 for no router or no sign-in. |
| 3. Data from the API: loading, errors, empty lists | 10 | 0 | C1/C3/C4 and C8/C9 source modules use relative `/api` calls and define loading, error/Retry, empty and success branches. There is still no shared API client or runner, so no request from the app reaches a mock. The rubric explicitly assigns 0 when no request reaches the mock. |
| 4. Forms | 10 | 0 | C3/C4 campaign and setup forms and the C8 schedule editor now exist in source, with local validation, field-level API errors and input preservation paths. C5/C7/C10/C11 forms are absent, and no form can be run through the missing app/client. No working end-to-end form is demonstrated, so no runtime points are claimed. |
| 5. The contract and the mock | 15 | 3 | [API README](docs/api/README.md), [C1/C3 contract](docs/api/02-campaigns.md), [C4 contract](docs/api/03-interview-setup.md), [C8/C9 contract](docs/api/05-schedules.md), [seed](mock/data/seed.mjs) and the committed campaign, interview-setup and schedule handler modules provide the initial 13 of 29 indexed endpoints. The AI log records direct replay of 40 contracted exchanges against handlers. The Classroom checker recognized 44 examples but verified 0 HTTP responses because there is no runner. No four-mode HTTP mock exists; five resource contracts remain proposals/missing. The claim stays in the 0–3 band because there is no runnable mock. |
| 6. Responsive, semantic, valid | 5 | 0 | Feature CSS has mobile-first layouts and 48rem/80rem breakpoints, and source review found semantic landmarks, labelled controls and visible focus styles. The schedule review also found that validation does not focus the first invalid select. No rendered PA#3 page can be checked at 360/768/1280 px; there are no React W3C results. Existing `screenshots/` and `checks/validator-*.txt` verify PA#2 only and are not counted here. |
| 7. The brief and the rules file | 10 | 9 | [brief.md](brief.md#prompts-already-sent) contains the real PA#3 prompts, feature steps, contract-first/API boundaries, missing-endpoint behavior, four-mode and route/viewport checks. [AGENTS.md](AGENTS.md) records the React/Vite stack, ownership, responsive/accessibility rules and never list. The prompt handoff is now used by the C1/C3/C4 and C8/C9 implementation tasks. The app-level checks are still pending, so 10 is not claimed. |
| 8. AI-LOG.md | 10 | 8 | [AI-LOG.md](AI-LOG.md#pa3) records PA#3 requests, changes and checks. Recent C8/C9 review entries identify hidden API errors, quick assignment saving unrelated local edits, and regeneration overwriting a saved Draft; the re-review records isolated assertions that caught the guards. The current entries do not consistently use the same Tool/request format, and browser/runtime checks remain absent, so the 9–10 band is not claimed. |
| 9. Commit history | 5 | 3 | Current history includes separate contract, mock and UI commits: `d1fca46` for API rules/contracts, `080af22` for C4 handlers, `977bf11` for C8/C9 handlers, `5a52826` for C1/C3/C4 UI, and `481d830` for C3/C4 UI fixes. C8/C9 UI remains uncommitted by instruction, and there is not a commit before every assistant request. This is partial history in the 2–4 band, not the 5-point sequence. |
| **Total** | **100** | **23** | **Provisional local evidence only; not ready for submission.** |

These are team marks against the current checkout, not an individual score or a prediction of the final grade. Undemonstrated runtime work receives no credit. Documentation and fixture checks do not establish authentication, role isolation, persistence or end-to-end contract compliance.

## Feature status

| Steps | Local evidence | Not yet implemented |
| --- | --- | --- |
| C1, C3 | Contract, committed campaign handlers and `CampaignLandingPage`/`CampaignEditorPage` source. Direct handler examples and validation/lock paths are recorded in the AI log. | Route mounting, shared API client, runnable app and runtime review. |
| C4 | Contract, committed setup handler, `InterviewSetupPage` source, and C3/C4 route/date/error refinements. Direct setup and lock assertions are recorded in the AI log. | Shared app integration and runtime review. |
| C8, C9 | Contract, committed schedule handlers, direct handler replays and duplicate-row confirmation checks. The local `SchedulePage` includes draft editing/generation/export, blocker display, confirmation and read-only state, plus C4 navigation. | Schedule route registration, shared API client/runner integration and browser verification; the React feature is still uncommitted. |
| C2, C5–C7, C10–C11 | Proposed routes, shared rules, timeline, demo accounts and Draft fixtures. | Five resource contracts, handlers and React screens; no working sign-in, application/review, interviewer assessment or results flow. |

The seed contains five applications from four applicants. A01 and A02 belong to one applicant and different positions; A01–A04 are Shortlisted and A05 is Rejected. Its Draft intentionally starts with A01/A02 Conflict, A03 Proposed and A04 Unassigned. Direct handler replay now checks these scheduling states, but it does not establish HTTP integration or a working React flow. The checker scenario adds one rejected application and then expects six total applications. Separate Vietnamese copies in `docs/translations/` are reference material and are outside the checker input directory.

## Checks performed for this assessment

- Read all 11 pages of the official PA#3 rubric and both pages of the report template with the bundled PDF library; visually inspected the official criterion/weight table on page 5.
- Inspected the official PA#3 rubric, current Git branch/history, tracked handlers and the local React feature inventory. Confirmed HEAD `481d830` on `pa3/nhan-mock`; the schedule UI and latest documentation/route changes remain local and uncommitted.
- Counted 29 endpoint rows in the API README, of which 13 point to initial contracts. The AI log records 44 checker examples with 0 HTTP responses, plus a direct replay of 40 C1/C3, C4 and C8/C9 handler examples. These handler calls do not prove the shared runner, HTTP authorization boundary or mock modes.
- The AI log records seed assertions for application/applicant counts, A01/A02 ownership, initial blocker IDs A01/A02/A04 and nested clone independence. It also records duplicate schedule-row checks and C8 repair/confirmation assertions.
- Reviewed the current React source paths, C8/C9 field-error details, dirty-state quick-assignment guard, regeneration confirmation, confirmation gate and read-only branch. The AI log records isolated assertions for those review fixes. This did not render React or verify browser behavior.
- Updated the score arithmetic and local evidence links; `git diff --check` passed. No app build, browser flow or mock HTTP server was started.

The official script exists at `../contract-check.mjs`. It parsed 44 examples but received **0 HTTP responses** because `mock/server.mjs`, the sign-in contract and `FRONTEND.md` demo mapping are not implemented. This parser result is not an official checker pass. The earlier AI-log entries saying the checker was absent from the checkout do not mean it is absent from the parent course-material directory.

## What we did not manage

The React feature modules for C1/C3/C4/C8/C9 now exist, and direct-call mock handlers exist for C1/C3/C4/C8/C9. The shared React/Vite app, router, authenticated API client, `client/dist/` and Node HTTP mock runner are still missing, so none of those modules has been opened as the submitted app. The four runner-level modes, restart-safe tokens, HTTP role boundaries and a full C1–C11 interaction remain unverified. Five resource contracts are missing: session, applications, interviews, results and notifications. `FRONTEND.md` is absent, including its route map, account table, run instructions, library list, sourced product-owner decisions and unfinished-work section.

The official contract checker parsed the examples but received no HTTP responses; this is not a pass. We have not run role/privacy checks through the shared runner, end-to-end form/error-preservation checks, direct route/reload checks, 360/768/1280 browser checks, console checks or W3C validation on rendered PA#3 screens. There is no fresh `client/dist/`, complete per-request commit history or final submission ZIP. Formatter, linter and CI planned for Nhân are also absent; they are pending project tasks rather than separate scored rows in this PA#3 rubric.

## What we would do differently

Finish and review each resource contract before its implementation, then preserve the actual contract → mock → UI sequence in separately authorized commits. Start the shared runner and client early enough to validate examples and role boundaries while each feature is built. Use one fresh mock for the full ordered checker scenario and reserve integration time for all roles, modes, routes and widths. Do not reconstruct history or award implementation points for prepared documentation.

## Before final submission

Complete the missing flow and documentation, run the rubric's checks against a fresh build with external network access blocked, then update each evidence row and the total. Package the actual team repository folder including `.git` and `client/dist/`, excluding every `node_modules/`. Use `24127094-24127347_<final-total>.zip`, with the final table total substituted; do not reuse PA#2's `_87.zip` name. No ZIP has been created by this assessment.

Deadline: 2026-11-30 at 22:00 (Asia/Saigon). No commit or push was made for this update.
