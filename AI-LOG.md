# ClubFlow AI Log

Trịnh Duy Nhân — 24127094
Tạ Đức Dũng — 24127347

## PA#2

### 2026-11-08 — reviewing the assignment documents

Tool: Codex.

Asked for: Compare the ClubFlow brief and `AGENTS.md` with the project brief, PA#2 rubric, and self-assessment template.

Kept: The requirement-by-requirement review of the three-screen flow, Fix these list, responsive checks, and submission evidence.

Changed: The first PDF text extraction command failed because MiKTeX lacked access; switched to the bundled Python `pypdf` reader and checked the source PDFs directly.

Rejected: Treating the two planning files as proof of a finished submission; the repository had no prototype pages, screenshots, or validator results.

### 2026-11-08 — planning the brief

Tool: Codex.

Asked for: Explain implementation options, specify content to add to the brief.

Kept: A static HTML/CSS approach, a consistent five-application example, and a Vietnamese explanation for team review.

Changed: Kept the repository-facing prompt in English because the PA#2 rubric requires `brief.md` to be in English.

Rejected: No generated page code was accepted at this stage.

### 2026-11-08 — updating the implementation brief

Tool: Codex.

Asked for: Update `brief.md` with the scheduling and sample-data guidance discussed earlier.

Kept: A follow-up prompt covering one campaign timeline, A01–A05, real overlapping interviews, timetable counts, assignment rules, approval conditions, and visual-only controls.

Changed: Appended the guidance under Later prompts and changes instead of rewriting the initial prompt, preserving its order as required by `brief.md`.

Rejected: Claims that static HTML calculates schedules, saves data, exports files, or confirms a schedule; the prompt directs the team to document any unwired control in `PROTOTYPE.md`.

### 2026-11-08 — drafting the self-assessment

Tool: Codex.

Asked for: Create a basic `SELF_ASSESSMENT_REPORT.md` following the supplied template.

Kept: Seven rubric rows with current evidence, a provisional total, and sections describing unfinished work and a better logging process.

Changed: Used a progress snapshot of 8/100 instead of presenting an unverified final score; the page, accessibility, validator, screenshot, and commit criteria had no evidence yet.

Rejected: A submission-ready score or ZIP filename claim before the prototype and checks exist.

### 2026-11-08 — updating project rules

Tool: Codex.

Asked for: Update `AGENTS.md` to match the revised brief.

Kept: Shared sample-data rules, scheduling constraints, approval requirements, and documentation checks.

Changed: Clarified the team ownership lines and added explicit requirements for `PROTOTYPE.md`, `AI-LOG.md`, and the self-assessment.

Rejected: No commit was made; `AGENTS.md` requires an explicit request before committing or pushing.

### 2026-11-08 — evaluating the revised brief

Tool: Codex.

Asked for: Assess `brief.md` against clear criteria and explain each judgment.

Kept: The review of screen coverage, Fix these issues, technical constraints, sample-data consistency, and completion evidence.

Changed: Identified a remaining risk: the draft sample blocks approval, while the source flow also describes a visible Confirmed state. Suggested showing that state distinctly without contradicting the draft counts.

Rejected: A guaranteed top score for the brief before the team can show that these were the prompts actually used and the pages satisfy them.

### 2026-11-09 — clarifying the Confirmed state preview

Tool: Codex.

Asked for: Clarify how Screen 3 can show Confirmed while its main sample remains a conflicting draft.

Kept: The existing four-row draft and its 1 Proposed, 2 Conflict, and 1 Unassigned totals.

Changed: Added a separate, clearly labeled future-state preview to `brief.md`, with read-only behavior and disabled editing after valid approval.

Rejected: Marking the current conflicting draft Confirmed or adding a second timetable whose totals could be mistaken for the draft.

### 2026-11-09 — creating the campaign page

Tool: Codex (file editing, static checks, attempted local browser capture).

Asked for: create `index.html`.

Kept: The three-screen order, one-campaign timeline (20 October to 5 November 2026; interviews on 10 November 2026), static HTML/CSS constraints, required-field guidance, and a relative link toward application review.

Changed: Created `index.html` and its local `styles.css`. Added campaign details, three departments and positions with quotas, job descriptions and requirements, a native expandable preview, and clearly disabled draft/publish controls. Appended the user's prompt to `brief.md`.

Rejected: Claims that this static page stores a draft, validates publication, or publishes a campaign. The `review.html` link is prepared for the later screen and is not yet a working transition because that page has not been created.

Checks: Confirmed one H1, seven visible labels for seven form controls, and the viewport meta tag. Attempted a local headless Chrome screenshot, but Chrome produced no output in this environment, so responsive browser checks and W3C validation remain outstanding.

### 2026-11-09 — creating interview scheduling

Tool: Codex.

Asked for: `tạo schedule.html` (create `schedule.html`).

Kept: The same campaign, club, dates, positions, application IDs, and shortlisted applicants shown on the first two screens. A05 remains Rejected and is absent from scheduling.

Changed: Created `schedule.html`, extended `styles.css`, appended the user's prompt to `brief.md`, and added `PROTOTYPE.md` with team IDs, opening instructions, design choices, and exact visual-only controls. The draft has A01/A02 overlapping at 09:00–09:20 with different interviewers and rooms, A03 Proposed, and A04 Unassigned because its availability does not overlap with the qualified Content interviewer. Added approval blockers and a separate future Confirmed preview.

Rejected: Calling the current draft Confirmed, suggesting that A04 is rejected, or implying that disabled buttons generate, save, export, resolve, or approve a schedule.

Checks: All three pages have one H1, unique IDs, matched labels, existing relative links, and balanced HTML tags. The timetable has four rows and exactly 2 Conflict, 1 Proposed, and 1 Unassigned statuses. A05 does not appear in the timetable. CSS braces are balanced, with no `!important` or page-level horizontal overflow hiding. Browser-width, accessibility-pane, screenshot, and W3C Nu checks are still outstanding.

### 2026-11-09 — validating Nhân's HTML

Tool: Codex and the W3C Nu Validator.
Asked for: Check Trịnh Duy Nhân's campaign and scheduling pages.
Kept: The two pages' content, campaign timeline, and four-row draft state.
Changed: W3C found three invalid ARIA uses on generic `div` elements in `index.html` and three in `schedule.html`. Removed redundant labels and gave the scrollable timetable wrapper a valid `region` role.
Rejected: Treating local structural checks as W3C proof. Revalidated both edited files; `checks/validator-index.txt` and `checks/validator-schedule.txt` each record zero errors and zero other messages.
Checks: The two pages have one H1 each, matching labels for form controls, and the timetable has 2 Conflict, 1 Proposed, and 1 Unassigned rows. Browser-width and screenshot checks remain outstanding.

### 2026-11-09 — updating the provisional self-assessment

Tool: Codex (local repository inspection).
Asked for: Check only Person A's current work and update `SELF_ASSESSMENT_REPORT.md` without committing.
Kept: Evidence from `index.html`, `schedule.html`, the two W3C results, `brief.md`, and `AGENTS.md`.
Changed: Replaced stale claims that no pages or commits existed with a clearly provisional seven-criterion table. It gives no responsive or design credit while the shared CSS is absent.
Rejected: Claiming the team has a complete three-page flow or final ZIP score while `review.html`, `styles.css`, `PROTOTYPE.md`, and screenshots are missing from this local folder.
Checks: Confirmed the two A-owned HTML files and their W3C reports exist, but links to `review.html` and stylesheet links to `styles.css` currently have no targets. No commit or push was made.

### 2026-11-09 — preparing the remaining documentation commit

Tool: Codex (Git and document editing).
Asked for: Commit the remaining documentation after separate brief, campaign-page, and schedule-page commits.
Kept: The provisional report's evidence-only scoring and the existing AI work log.
Changed: Updated the report's commit-history evidence and provisional total from 32 to 34 after the three new local commits.
Rejected: Including `checks/` in Nhân's documentation commit because the original division assigns that folder to Dũng, or presenting the provisional score as the final ZIP score.
Checks: The current repository has separate local commits for the brief, `index.html`, and `schedule.html`; no push has occurred.

### 2026-11-09 — setting up the repository (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).
Asked for: `setup cho toi` — connect a local folder to the empty `duynhan1412/clubflow` repository.
Kept: The clone and the `README.md` commit `b91bc8f`, which Nhân later merged into his history.
Changed: When Nhân's history arrived with `AGENTS.md`, the assistant dropped its own `CLAUDE.md` rules-file commit (kept only on the local branch `backup/dung-claude-md`) so the team has one rules file. Set the repository's `user.name` to Tạ Đức Dũng; the README commit still shows the machine's global name "Junta".
Rejected: The assistant's plan to rewrite the first commit with `git push --force` so that it holds the rules file; the force push was blocked and the team history was kept as it is.
Checks: `git log --all --graph` after `git fetch` showed both histories joined at Nhân's merge `1178f42`.

### 2026-11-09 — planning Dũng's part

Tool: Claude Code (`/ak:brainstorm`).
Asked for: `brainstorm đề bài này cho tôi`, with the assignment, rubric and team task screenshots.
Kept: Static HTML with plain CSS custom properties; `<details>` for each application's CV and motivation so they open without JavaScript; a GET form for search/filter/sort documented as not wired; list and detail stacked on a phone and side by side at 1280 px.
Changed: The assistant could not open the ClubFlow brief on Google Drive (sign-in required, HTTP 401); the screen features and *Fix these* list were then taken from the repository's `brief.md`.
Rejected: Switching to React (no extra marks, plus a `dist/` folder to hand in).
Checks: None — planning only.

### 2026-11-09 — creating `styles.css` and `review.html`

Tool: Claude Code.
Asked for: `repo mới được bạn kia commit đó, xử lý đi` — make Dũng's files against `AGENTS.md` and `brief.md`.
Kept: One stylesheet for all three pages using the classes Nhân's pages already use; spacing tokens `--space-1`…`--space-7` (4–48 px), breakpoints 48rem/80rem, `--tap` 44 px. `review.html` with the same campaign, dates, positions and A01–A04 people as Nhân's pages, a long-named applicant for A05 (Tôn Nữ Hoàng Phương Thảo Nguyên, Rejected), statistics 5/4/4/1, CV + motivation + internal note + Shortlist/Reject for every application, and a relative link to `schedule.html`. The top navigation wraps to full width at 360 px, which removes the nav item past the right edge that Nhân's earlier review noted.
Changed: Replaced the hard-coded `4px` accent borders with `var(--space-1)` so the stylesheet stays on the scale.
Rejected: A table for the application list (it would need a horizontal scroll wrapper at 360 px); cards were used instead.
Checks: A Playwright script loaded each page from the folder with JavaScript disabled at 360/768/1280 px: `clientWidth` equalled the width, `scrollWidth > clientWidth` was `false`, nothing outside the timetable's scroll wrapper passed the right edge, no standalone control was under 44 px, one `h1` per page, and every link target exists. W3C Nu checker: 0 errors, 0 warnings for all three pages (`checks/`). Commits `2c991ff` and `ad00156`.

### 2026-11-09 — responsive pass

Tool: Claude Code.
Asked for: Fix whatever the 360/768/1280 checks found.
Kept: Layout and breakpoints unchanged.
Changed: The text-size check at 360 px listed 14 px text on badges, eyebrows, kickers and section numbers on all three pages (`--text-xs: 0.875rem`). Raised `--text-xs` to 1rem; the re-run listed no text under 16 px. Commit `10d5138`; screenshots retaken in `8fb9673`.
Rejected: Hiding the timetable's overflow at 360 px; it keeps scrolling inside `.table-wrap`, which the rubric allows.
Checks: Same script re-run: all nine page/width combinations pass; contrast computed for every colour pair in `styles.css` (lowest 5.75:1, danger badge).

### 2026-11-09 — "View detail" links did not open the application

Tool: Claude Code.
Asked for: Verify the claims written into `PROTOTYPE.md`.
Kept: Native `<details>` for each application.
Changed: A click test with JavaScript off showed that "Xem chi tiết A03" scrolled to A03 but left it closed, because the fragment id was on the `<details>` element itself. Moved each `id="detail-a0x"` onto the `.detail-body` inside its `<details>`; Chrome then opens it. Re-ran W3C (0 errors) and the width checks. Commit `570676a`.
Rejected: A sentence the assistant first wrote in `PROTOTYPE.md` claiming the brief's own screen shows the detail as an overlay — nobody on Dũng's side had read the source screen, so it was removed.
Checks: Click test reports A03 open after the link; W3C result in `checks/validator-review.txt`.

## PA#3

### 2026-11-23 - consolidating project and milestone requirements

Tool: Codex (PDF review, repository inspection, requirements analysis, and file editing).

Asked for: Write the project requirements and describe the work required in each PA.

Kept: The official ClubFlow scope, C1-F11 feature flow, shared sample timeline, role and ownership boundaries, scheduling and confirmation rules, milestone weights/deadlines, rubric criterion totals, and the repository's current PA#3 contract-first/harness direction.

Changed: Added `REQUIREMENTS.md` as a consolidated English reference covering product goals, users, in/out-of-scope boundaries, features, business rules, non-functional requirements, PA#1-PA#6 work and deliverables, rubric summaries, cross-milestone dependencies, shared submission rules, source limitations, and the current PA#3 priorities. Normalized the milestone headings to `## PA#2` and `## PA#3` without changing historical entries.

Rejected: Inventing detailed PA#1 or PA#3 rubric requirements that are not present in the workspace, treating PA#3 mock behavior as real backend enforcement, or describing PA#5 harness history as work that can be reconstructed at the deadline.

Checks: Re-read the PA#2 rubric and cross-checked the consolidated requirements against the ClubFlow brief, final milestones summary, and PA#4-PA#6 rubrics already reviewed. Confirmed every milestone PA#1-PA#6 is represented, criterion totals add to 100 where listed, and the document distinguishes authoritative rubrics from summary-only information. No commit or push was made.

### 2026-11-23 - restoring the PA#2 project rules

Tool: Codex (Git inspection and file restoration).

Asked for: Restore `AGENTS.md` to the PA#2 version.

Kept: The exact PA#2 rules stored at `HEAD`, including static HTML/CSS constraints, original ownership, sample data, responsive and semantic requirements, never-list, and PA#2 definition of done.

Changed: Replaced the uncommitted PA#3 version of `AGENTS.md` with the committed PA#2 content. The first `git restore` attempt could not create `.git/index.lock` because the sandbox has read-only Git metadata, so the same `HEAD` content was restored through a direct workspace patch instead.

Rejected: Reverting `AI-LOG.md`, deleting `REQUIREMENTS.md`, or changing any PA2 implementation/evidence file; the request named only `AGENTS.md`.

Checks: Compared `AGENTS.md` with `HEAD`; no file diff remains for `AGENTS.md`. No commit or push was made.

### 2026-11-23 - preparing PA#3 documentation progress for review

Tool: Codex (document review, Git branching, selective staging, and commit verification).

Asked for: Fix the identified documentation inconsistencies, split the current progress into clean commits, and push it on `pa3/requirements` without changing `main`.

Kept: `main` as the PA#2 baseline, the restored PA#2 `AGENTS.md`, the cumulative PA#2 log entries, and the two-commit separation between project requirements and the AI log.

Changed: Added both team members and correct student IDs to the log header, corrected the PA#3 priority statement so it no longer claims that PA#3 rules are already current, created branch `pa3/requirements`, and committed only `REQUIREMENTS.md` as `38ebe97` (`docs(project): add consolidated requirements and milestone guide`).

Rejected: Staging `AGENTS.md`, committing directly on `main`, combining requirements and AI-log changes in one commit, or merging the documentation branch into `main` during this task.

Checks: `AGENTS.md` matches `HEAD`; the first commit contains only `REQUIREMENTS.md`; `git diff --check` passes after removing trailing whitespace from the team metadata. The AI-log commit and remote branch are verified separately after this entry is written.

### 2026-11-25 - dividing PA#3 work (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).

Asked for: Divide the PA#3 work using Nhân’s requirements and push the plan on a new branch.

Kept: The PA#3 scope, rubric weights, deadline, and contract-first order from `REQUIREMENTS.md` on `origin/pa3/requirements`; the PA#2 ownership split (Nhân: campaign and scheduling; Dũng: review and styles).

Changed: Added `PA3-PLAN.md` on branch `pa3/task-plan` (based on `pa3/requirements`) as a proposal: shared foundation owners, C1–C11 slices per member, a day-by-day schedule to 2026-11-30, and risks. Wrote it in English to match the other repository documents, although the plan was first given in Vietnamese in chat.

Rejected: Treating the plan as agreed (it is marked as a proposal), editing Nhân's `brief.md` or `AGENTS.md`, and merging into `main`.

Checks: `git fetch` found the new remote branch `pa3/requirements`; no PA#3 rubric or contract checker exists in the repository or its parent folder, which the plan lists as the first task.

### 2026-11-26 - preparing the PA#3 shared foundation

Tool: Codex (workspace inspection and file editing).

Asked for: Update the PA#3 rules, prepare shared data and document the API conventions. Leave the work uncommitted.

Kept: PA#2 sample records and the PA#3 ownership and contract-first workflow from the task plan.

Changed: Updated `AGENTS.md` and prepared the shared mock data and API README.

Rejected: Treating the proposed API conventions as final or implementing the mock runner and React client as part of this task.

Checks: Cross-referenced the source HTML, task plan and requirements. The official contract checker is pending. No commit or push was made.

### 2026-11-26 - aligning the API documentation with the official rubric

Tool: Codex (rubric extraction, checker source review and repository documentation edits).

Asked for: Align the API README and related documents with the PA#3 rubric and checker.

Kept: Proposed routes, shared error fields and the existing team ownership.

Changed: Updated `docs/api/README.md`, `AGENTS.md`, `REQUIREMENTS.md` and `PA3-PLAN.md` to document checker-readable endpoint rows, runnable response examples, the official mock modes, restart-safe tokens and the required fixture directory.

Rejected: The earlier header-based mock mode, 422 field validation, 503 simulated failures and an unpaired HTTP response block. The official rubric and checker source exposed the differences.

Checks: Compared the endpoint table and example conventions with the checker parser and rubric. The checker needs per-resource examples and a running mock for an end-to-end run. No commit or push was made.

### 2026-11-26 - preparing the PA#3 brief

Tool: Codex (repository review and Markdown editing).

Asked for: Update the project brief for PA#3.

Kept: Verbatim PA#3 work prompts available from the conversation and task-plan log, the team split, and the shared PA#2 example timeline.

Changed: Replaced the static PA#2 brief with the PA#3 prompt record and a prepared implementation handoff covering C1–C11, the API boundary, form behavior and checks.

Rejected: Presenting the prepared handoff as a prompt already sent, reconstructing unavailable prompts from log summaries, or claiming implementation checks had passed.

Checks: Read the ownership rules and compared the handoff with the PA#3 rubric and shared API README. No commit or push was made.

### 2026-11-26 - reviewing the shared decisions and preparing the documentation commit

Tool: Codex (Git inspection and review of the task plan, API README and draft fixtures).

Asked for: Commit the documentation and explain the proposed decisions and points that still need agreement.

Kept: The proposed division of work and the distinction between rubric requirements and proposed API choices.

Changed: Recorded the prompt and selected only the PA#3 foundation documents for the requested commit. Identified unresolved decisions about feature boundaries, schedule data, demo accounts and the order of checker examples.

Rejected: Including the draft mock fixture, treating the route table as a final contract, or treating a scheduled agreement as a recorded team decision.

Checks: Inspected the branch, index and working tree, and checked the documentation diff for whitespace errors. No end-to-end checker run was attempted.

### 2026-11-27 - recording the proposed shared API decisions

Tool: Codex (workspace inspection and Markdown editing).

Asked for: Document the agreed shared API integration decisions.

Kept: Feature ownership, existing route paths, shared error envelope and PA#2 fixture IDs and dates.

Changed: Recorded the API decisions for handler ownership, session responses, stable availability slots, duplicate submissions, confirmed interviews and the checker scenario. Numbered planned resource filenames for checker order and recorded the real prompt in `brief.md`.

Rejected: Renaming A02's fixture position before the team confirms the Communications mapping, or implementing the mock runner as part of the documentation update.

Checks: Compared the proposed responses and scenario with the route table and draft fixtures. The resource contracts and mock runner are pending.

### 2026-11-27 - specifying mock registration and the Communications fixture

Tool: Codex (Markdown and fixture editing).

Asked for: Document the mock route registration interface and the Communications fixture.

Kept: PA#2 reference pages, campaign dates, application IDs and statuses, and the seeded interview assignments.

Changed: Documented route registration, handler context and response serialization. Updated the PA#3 role, A02 and A05 to Communications, matched the interviewer's qualification and added aliases for the demo accounts.

Rejected: Changing the historical PA#2 snapshot or implementing the shared mock runner in this task.

Checks: Reviewed the updated position references, seeded interviewer and alias mapping. No mock or checker execution was performed.

### 2026-11-27 - checking the documentation and draft fixtures

Tool: Codex (Git inspection, documentation review and a Node fixture check).

Asked for: Check whether the documentation and draft fixtures are ready to commit.

Kept: The current API documentation and draft fixture.

Changed: Recorded the review and its evidence.

Rejected: Staging or committing changes and treating the draft fixture as the final mock.

Checks: The index was empty and `git diff --check` passed. The fixture check passed for demo aliases, A01/A02/A05, position and slot references, draft statuses and interviewer qualifications. The per-resource contracts and mock runner are still pending.

### 2026-11-27 - preparing the reviewed documentation for push

Tool: Codex (Git inspection and selective staging).

Asked for: Push the reviewed documentation and fixtures.

Kept: The reviewed API conventions, Communications account mapping and grouped log entries.

Changed: Recorded the request and prepared the four documentation files for a commit on `pa3/task-plan`.

Rejected: Including the untracked mock fixture in the documentation commit.

Checks: Confirmed the branch and remote, confirmed the index was empty and checked the documentation diff for whitespace errors before staging.

### 2026-11-27 - validating and relocating the shared fixtures

Tool: Codex (repository inspection, Node built-in assertions, fixture relocation and Markdown edits).

Asked for: Validate the shared fixtures against the contract and move them into the submission directory.

Kept: All seed business data, the intentional A01/A02 conflict, A04's unavailable qualified interviewer and the existing `createSeedData()` import and cloning behavior.

Changed: Copied the fixture source unchanged into `mock/data/seed.mjs` and made `mock/data.mjs` re-export its factory. Updated the API README and its Changes section to document the location and distinguish internal store data from API responses. Recorded the prompts in `brief.md`.

Rejected: Inventing resource response fields, tokens, PDF content or handlers before the resource contracts exist; treating fixture validation as end-to-end API or authorization evidence.

Checks: A Node assertion run passed for legacy/direct import identity, unique IDs and aliases, references, demo roles, dates, statuses, statement limits, qualification, common duration, merged availability coverage, calculated applicant/interviewer/room overlaps, blockers A01/A02/A04 and independent nested mutable seed data. Both modules passed `node --check`. The final documentation diff passed `git diff --check`. Resource contracts and the mock runner are still absent, so the official contract checker and authorization behavior were not exercised. No commit or push was made.

### 2026-11-27 - defining campaign and interview setup contracts

Tool: Codex (repository review, contract authoring and Node built-in assertions).

Asked for: Write the C1, C3 and C4 contracts with the agreed campaign lifecycle rules.

Kept: The existing eight method/path pairs, role and error conventions, seed IDs and business data, the A01/A02 conflict and A04 Unassigned state. The user selected separate Draft creation alongside a Published campaign and constrained Published edits before confirmation.

Changed: Added `docs/api/02-campaigns.md` and `docs/api/03-interview-setup.md` with response views, write fields, publication/setup validation, confirmed locks and ordered executable exchanges. Updated README route status and recorded shared decisions before implementation. Documented deterministic input-slot generation before applications exist and protected availability/date afterward. Recorded the real prompts in `brief.md`.

Rejected: Adding session contracts, handlers, seed changes, UI or dependencies in this documentation task; publishing a second campaign or extending the seeded interviewer's availability just to obtain example responses. Moved the active-campaign publication refusal after the isolated Draft receives an interview date in C4 so earlier validation does not mask the intended 409.

Checks: Node assertions passed for all eight endpoint definitions and matching README rows, 15 paired HTTP exchanges, parseable JSON bodies, complete error envelopes, protected example token aliases, seed-based response values, exclusion of private store fields and the setup-before-publication-refusal order. Seed blockers remain A01/A02/A04. `git diff --check` passed. The official checker, session contract, mock runner and FRONTEND.md were not found in the checkout, so no HTTP, authorization, UI or official checker pass is claimed. No commit or push was made.

### 2026-11-27 - providing separate Vietnamese copies of the C1/C3/C4 contracts

Tool: Codex (contract reading, translation and Node assertions).

Asked for: Create Vietnamese reference copies of the two contracts while preserving the English originals and brief.

Kept: Both English contracts, all 30 HTTP example blocks and their JSON, endpoint paths, field names, error codes and lifecycle rules. Left `brief.md` unchanged as requested.

Changed: Added `docs/translations/02-campaigns.vi.md` and `docs/translations/03-interview-setup.vi.md` as Vietnamese reference copies outside the executable API-contract directory. Each links to its English source and identifies the examples as reference material.

Rejected: Replacing the English contracts, duplicating executable scenarios under `docs/api/`, or appending this prompt to `brief.md` against the user's instruction.

Checks: Exact comparison confirmed that all HTTP blocks match their English sources; JSON bodies parse successfully. SHA-256 comparisons confirmed both source contracts and `brief.md` were unchanged during translation. No commit or push was made.

### 2026-11-27 - replacing the PA#2 report with an evidence-based PA#3 snapshot

Tool: Codex (PDF skill, bundled pypdf/pdfplumber, Node assertions and local Git inspection).

Asked for: Update the self-assessment using the PA#3 rubric and available evidence.

Kept: Existing application files, contract/fixture work and Git history. Left `brief.md` unchanged. The previous PA#2 self-assessment remains available in Git history.

Changed: Replaced `SELF_ASSESSMENT_REPORT.md` with a provisional English PA#3 report using the official nine criteria and template. Claimed 21/100 from current evidence: 3 for partial contract/mock work with no runner, 8 for brief/rules, 8 for the AI log and 2 for existing documentation history; zero for unimplemented runtime criteria. Added feature status, checks, missing deliverables and final packaging requirements.

Rejected: Carrying over PA#2's 87/100 or browser evidence, counting prepared contracts as working React features, claiming an official checker pass, or inferring committed work from untracked files. Found the official checker in the parent course-material directory; earlier entries correctly described its absence from the checkout, not from the parent directory.

Checks: Read all 11 rubric pages and both template pages using bundled pypdf; rendered and visually inspected the criterion table with pdfplumber. The system MiKTeX pdftotext failed on registry/setup access, so extraction used the bundled PDF libraries instead. Confirmed absent client/build/runner/FRONTEND deliverables, 29 indexed endpoints with 8 initially contracted, 15 paired parseable JSON HTTP exchanges, seed counts/ownership/blockers and nested clone independence. Verified score totals, report evidence paths, preserved brief content and `git diff --check`. The official HTTP checker and all app/browser checks remain not run. No commit or push was made.

### 2026-11-27 - specifying Draft scheduling and confirmation

Tool: Codex (existing-contract/rubric/checker review, Markdown authoring and Node assertions).

Asked for: Define the C8 draft scheduling and C9 confirmation contracts.

Kept: Existing method/path proposals, C4 configuration ownership, the seed and its intentional manual-edit conflict, application identity and privacy rules. Left `brief.md` unchanged following the user's preference. No mock handlers or UI were added.

Changed: Added `docs/api/05-schedules.md` for the five C8/C9 routes, enriched schedule rows, derived summary, full Draft saves, deterministic generation, CSV export, confirmation gates and cross-resource locks. Added 21 ordered exchanges spanning the seed refusal, resolution, regeneration, availability repair, assignment, open-campaign gate, confirmation and locked writes. Marked the five README routes as initially contracted and documented the shared shape for review before C6/C10 integration. Refreshed the self-assessment's contract evidence to 13/29 endpoints and 36 exchanges; its provisional 21/100 score is unchanged because the mock and React app remain absent.

Rejected: Treating the seeded A01/A02 manual overlap as fresh generation output, trusting client-provided row statuses or confirmation flags, rejecting an entire Draft for a well-formed conflict, inventing extra action endpoints, exposing draft rows to other roles or claiming a live checker pass. Kept possible extra Rejected submissions from the future C5/C7 examples as an explicit shared-checker count dependency rather than silently resetting the store.

Checks: A Node documentation-scenario replay passed for 21 paired exchanges, JSON/error shapes, private-field exclusion, joined labels, all summary counts, interval/merged-availability checks and deduplicated blockers. Independently enumerated first-valid generation and verified A01 room-1 at 09:00, A02 room-1 at 09:20, A03 room-2 at 09:20 and A04 Unassigned under the original setup. Verified C4 extension before A04 assignment, a campaign-only refusal with empty applicationIds, restored closing date, Confirmed assignments and subsequent locks. Static parsing passed for all 36 HTTP exchanges across three resource contracts; README remains 29 routes with 13 initially contracted. `git diff --check` passed. The official HTTP checker, runner, role authorization and UI behavior were not exercised; required session/applications contracts and FRONTEND.md are still pending. No commit or push was made.

### 2026-11-27 - providing the Vietnamese C8/C9 reference copy

Tool: Codex (contract translation and Node assertions).

Asked for: Create a Vietnamese reference copy of the C8/C9 contract and leave the brief as it is.

Kept: The English C8/C9 contract, field names, endpoint paths, error codes and all 42 HTTP example blocks. Left `brief.md` unchanged as explicitly requested.

Changed: Added `docs/translations/05-schedules.vi.md`, a Vietnamese reference copy outside the checker's API input directory, with links to the original English contract and the shared C4/README documentation.

Rejected: Translating the authoritative contract in place, modifying executable examples, writing to `brief.md` or claiming an HTTP checker run.

Checks: Exact comparison passed for all 21 paired HTTP exchanges; JSON bodies and local reference links are valid. SHA-256 comparisons confirmed the source contract and `brief.md` were unchanged. `git diff --check` passed. No commit or push was made.

### 2026-11-27 - checking Nhân's current tasks against local files

Tool: Codex (local Git, file inventory, documentation review and Node fixture import).

Asked for: Check Nhân’s assigned tasks against the files and progress available locally.

Kept: Existing implementation files and the proposed team schedule.

Changed: Recorded the real prompt and this review. Compared Nhân's foundation, C1/C3/C4/C8/C9 and delivery tasks with the local checkout.

Rejected: Counting the PA#2 HTML, screenshots or self-assessment as completed PA#3 implementation; inferring current remote progress from local tracking refs.

Checks: The initial working tree on `pa3/task-plan` had only untracked `mock/`; HEAD was `77f3a9e`, matching the local origin tracking ref. Imported `createSeedData()` successfully and inspected its campaign, accounts, applications and draft schedule. Only the shared README exists under `docs/api/`; no resource contracts, `client/`, mock runner, formatter, linter or CI configuration are present. The self-assessment still targets PA#2. No runnable PA#3 app or official contract-checker run was available. No fetch, commit or push was performed.

### 2026-11-27 - comparing the resource contracts with the project and PA#3

Tool: Codex (official rubric, project brief and checker review, plus Node assertions).

Asked for: Assess whether the API contracts satisfy the project requirements and PA#3 criteria.

Kept: The API contracts, fixture data and mock files.

Changed: Recorded the prompt and reviewed coverage for C1–C11. Flagged the lifecycle rule that prevents first publication on the seeded store and the conflicting C4/C8 rules for an existing assignment whose room was deselected.

Checks: The official checker recognized 36 examples and matched examples to 13 of 29 indexed endpoints. It reported 0/36 HTTP responses verified. Token examples lacked a sign-in example and Demo accounts table, and public or unauthenticated requests returned EACCES in the local environment. The mock runner is absent. Static assertions independently verified all 36 example pairs, JSON bodies, error envelopes, Changes sections and the seeded dates and application identity. No commit or push was made.

### 2026-11-28 - applying the selected campaign publication and room rules

Tool: Codex (contract editing, Node assertions and the official checker).

Asked for: Apply the chosen campaign publication rule and allow draft assignments to retain deselected rooms.

Kept: The existing endpoint paths, response fields, seeded timeline and application IDs. The Vietnamese reference files remain local and were not updated in this pass.

Changed: C3 now permits the next publication after the current intake closes if the inclusive application periods do not overlap. C1's public collection selects the open, next upcoming or most recently closed campaign in that order. Earlier Published records remain accessible by ID. C4 keeps assignments when a room is deselected, and C8 saves them as Conflict while rejecting any unknown room ID. C9 continues to block confirmation until conflicts are resolved. Updated both cross-resource scenarios and the Changes sections before implementation.

Checks: Node assertions verified all 44 HTTP pairs and the new publication, date boundary, retained assignment, unknown room, refusal and repair examples. The official checker recognized 44 examples for 13 of 29 indexed endpoints and verified 0 HTTP responses. The mock runner, C2 sign-in example and Demo accounts table are still absent, and unauthenticated localhost requests returned EACCES. `git diff --check` passed. No commit or push was made.

### 2026-11-28 - implementing the C1/C3 campaign mock

Tool: Codex (Node.js feature handlers and direct contract replay).

Asked for: Implement the C1 and C3 campaign mock handlers.

Kept: The six documented routes and their API behavior, the seed, and Dũng's ownership of the shared mock runner.

Changed: Added `mock/routes/campaigns.mjs` with public campaign selection and detail, Executive draft creation, detail and save, and publication. The handlers project role-specific fields, validate writes before mutation, protect positions referenced by applications, apply inclusive intake overlap rules and refuse configuration writes when the schedule is confirmed. Documented the runner registration point and recorded the real prompt.

Checks: `node --check` passed. Node assertions replayed 15 paired C1/C3 exchanges from the campaign and setup contracts, comparing status and full JSON. The cross-resource replay prepared the C4 state in memory. Additional direct checks covered role enforcement, date boundaries, invalid and duplicate fields, referenced positions, confirmed locks, and response isolation. The shared runner, all-mode HTTP checks and the Classroom checker remain pending. No commit or push was made.

### 2026-11-28 - preparing the C1/C3 mock branch

Tool: Codex (Git and Node.js syntax check).

Asked for: Create and push `pa3/mock-c1-c3` from Nhân’s contract branch.

Kept: The existing contract history and the separate planning and translation changes.

Changed: Prepared the C1/C3 feature module, API registration notes and related log entries for the requested branch.

Checks: Confirmed the checkout was on `pa3/api-contracts-nhan` at `b20f178`, the index was empty and the feature module passed `node --check`.

### 2026-11-29 - reviewing and revising Nhân's C1/C3/C4/C8/C9 contracts (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5), with two read-only reviewer subagents for `03-interview-setup.md` and `05-schedules.md`.

Asked for: Review Nhân’s C1/C3/C4/C8/C9 contracts and apply the agreed revisions.

Kept: All 13 contracted endpoints, response schemas, error codes, the deterministic generation rule, the seed's dates, people, applications and draft blockers, Nhân's C1/C3 handler logic, and the multi-campaign publication rules in 02.

Changed: On branch `pa3/contract-fixes-dung` (from `pa3/mock-c1-c3`), moved interviewer qualifications and availability from the global `store.interviewers` into `campaign.interviewers`, because a C4 PUT to `contract-draft` with `interviewers: []` would otherwise wipe fall-2026's qualifications before 05 runs; new campaigns start with `interviewers: []`. Stored schedule rows now keep only the assignment, and 05 derives status and reason on every read with defined Unassigned reasons, so A04's reason cannot go stale after a C4 change. Set 05 summaries to 6 total/6 reviewed applications to match the rejected submission README requires from 04. Removed 03's rule that interviewer availability must lie inside the window (narrowing the window in C8 would have refused saved availability), recorded the interview-date lock as a product-owner decision with a new 409 example, and stated that the C3 form sets the date through C4. Removed 03's second-campaign PATCH/publish/public reads, which made `GET /api/campaigns` return the test campaign for the rest of the checker run, and 05's fall-2026 closing-date reopen; added a 403, a `schedule: null` read, a `SCHEDULE_NOT_FOUND` export and a campaign-wide confirm refusal on `contract-draft` instead. Removed repeated Save, Confirmed-read and locked-write examples, unified the confirmation message and bodyless POSTs with C3 publish, dropped unreachable duplicate-row rules, pinned the mock `confirmedAt` to `MOCK_DATE` and passed `mode` to handlers for empty-mode counts. Each change is dated under `## Changes` and marked as pending Nhân's agreement. 03 went from 894 to 636 lines and 05 from 2381 to 1791.

Rejected: Removing the multi-campaign publication rules from 02 and the C1/C3 handler (Nhân's recorded 2026-11-28 decision), adding new lock fields to the setup schema, allowing interview-date changes after applications exist (applicants' availability refers to that date), and committing or pushing without being asked.

Checks: An in-process replay of the edited 02 examples against `mock/routes/campaigns.mjs` with the edited seed returned the documented status and JSON field names for all 10 pairs; 03's overlapping-period publication refusal also replayed after simulating its C4 setup write. All 38 remaining HTTP pairs parse and pair, every error body has exactly the four shared fields, and all 13 contracted method/path pairs still have an example. The C4/C8/C9 handlers, runner, session contract and official checker do not exist yet, so 03/05 behaviour was checked by hand only. Nhân's local Vietnamese reference copies are not in the repository and were not updated.

### 2026-11-29 - checking the pulled contract fixes branch (Trịnh Duy Nhân — 24127094)

Tool: Codex (Git, the official PA#3 rubric and Classroom checker, and direct Node assertions).

Asked for: Switch to and pull Dũng’s contract fixes branch, then assess the revised contracts in detail.

Changed: Stashed the existing local edits and untracked translations from `pa3/mock-c1-c3`, switched to the tracking branch `pa3/contract-fixes-dung` and confirmed that `git pull --ff-only` was up to date at `620b669`. Recorded the prompt and reviewed the proposed contract changes. Left the contract, mock and self-assessment files as pulled.

Checks: The Classroom checker recognized 38 HTTP examples covering 13 of 29 indexed operations and verified zero HTTP responses. The checkout lacks the mock runner, sign-in example and Demo accounts table. Unauthenticated loopback requests returned `ECONNREFUSED` with network access. All four API Markdown files have a Changes section and all 19 HTTP error examples use the shared envelope. Direct calls to the C1/C3 handlers matched the status and exact JSON of all ten examples in `02-campaigns.md`. Additional assertions covered role rejection, the confirmation lock and the next campaign's publication. The cross-resource publication cases injected the setup date because C4 has no handler on this branch. A direct Draft PATCH reproduced a stale interviewer qualification when the referenced position was deleted. The C4/C8/C9 scheduling examples were reviewed against the fixture without running those endpoints. The rubric places the current checkout in the 0–3 band for criterion 5 without a runnable mock. No commit or push was made.

### 2026-11-29 - analysing the Classroom checker scope (Trịnh Duy Nhân — 24127094)

Tool: Codex (Classroom checker source inspection and isolated Node assertions).

Asked for: Explain what the Classroom checker verifies and where manual checks are needed.

Changed: Recorded the prompt and analysed discovery, request order, token substitution, endpoint coverage, JSON comparison, uploads, response metadata and the separate rubric checks. Left the API contracts, fixtures and Classroom checker intact.

Checks: The actual parser found 10 campaign, 6 interview setup and 22 schedule examples and 29 indexed operations. Isolated checks verified array comparison rules, wildcards, query matching, the generated PDF signature and size, and omission of GET bodies. With simulated responses, the Classroom main routine recognized singular `/api/session`, signed in once more for an alias and reused its token. Default mode passed an incorrect application ID and a nonempty CSV response served with the wrong media type. Strict mode refused both examples for value or body notes. These checks used simulated responses to verify checker behaviour. No live API result, commit or push was produced.

### 2026-11-29 - reporting current PA#3 progress (Trịnh Duy Nhân — 24127094)

Tool: Codex (local Git, repository inventory and Node.js syntax checks).

Asked for: Report the current progress of the PA#3 tasks.

Changed: Recorded the status request and compared the current branch with the PA#3 plan and the previous checker results.

Checks: Verified that `pa3/contract-fixes-dung` is at `620b669`, with three resource contracts, the campaign handler and seed fixtures. Both mock modules passed `node --check`. The current checkout still lacks the shared mock runner and React client. Local `main` is at the PA#2 snapshot. The remote query failed at DNS resolution, so the status covers local evidence. The Classroom checker was not rerun for this status update.

### 2026-11-29 - listing branch commits and document changes

Tool: Codex (local Git history and working-tree diff).

Asked for: List the commits and document changes on the current branch.

Changed: Recorded the request and identified the three branch commits and their five documentation files and two mock modules. Listed the local review notes separately from the committed changes.

Checks: Verified the merge base `823702e` with `origin/pa3/mock-c1-c3` and the local upstream comparison at `620b669`. Inspected the file list for each commit and the working-tree diff. No commit or push was made.

### 2026-11-29 - explaining the shared API README

Tool: Codex (local documentation, file inventory and Classroom checker source).

Asked for: Explain the shared API README and its integration conventions.

Changed: Recorded the prompt and explained the API conventions, access rules, mock modes, schedule lifecycle and checker dependencies in Vietnamese. The API documentation and implementation were left intact.

Checks: Counted 29 indexed operations (13 with initial contracts and 16 proposed), checked all three resource files and the six C1/C3 registrations, and verified the checker source accepts singular `/api/session` and checks table coverage. Confirmed that the shared runner and `FRONTEND.md` are absent from the checkout. No live checker run was attempted.

### 2026-11-29 - explaining mock modes, endpoint access, and feature dependencies

Tool: Codex (local API documentation and product requirements).

Asked for: Explain the mock modes, endpoint access rules and dependencies among features.

Changed: Recorded the follow-up and explained the four modes, authentication and record-level access, and the C1–C11 dependencies. No API contract or implementation changes.

Checks: Compared the README mode definitions and access table with `REQUIREMENTS.md` and the schedule contract. This was a documentation review.

### 2026-11-29 - checking the campaign contract and executable examples

Tool: Codex (contract review and direct Node assertions).

Asked for: Review the campaign response schemas, write fields, lifecycle, and executable JSON examples.

Changed: Recorded the prompt and reviewed the contract. No API contract or implementation changes.

Checks: Replayed all 10 examples in order against the C1/C3 handlers using a fresh store. HTTP status and all documented JSON values matched across all six routes. Direct checks also covered overlapping publication, first publication of the non-overlapping draft, application position references, and the confirmation lock. A separate test confirmed that PATCH can delete a position without applications and leave a stale C4 interviewer qualification. The official checker was not run over HTTP because the shared runner, session contract and FRONTEND.md are absent.

### 2026-11-29 - assessing campaign contract completeness

Asked for: Assess whether the campaign contract is complete.

Checks: Rechecked the six operation descriptions, executable example coverage and Changes section against the documented PA#3 minimum. Distinguished the open C3/C4 position-reference rule, optional first-publication example coverage, and missing live checker dependencies. No API contract or mock changes.

### 2026-11-29 - clarifying position removal across C3 and C4

Asked for: Clarify how C3 position edits interact with C4 interviewer assignments.

Checks: Traced full department replacement in C3, campaign-scoped qualification references in C4, and qualification checks in C8. Explained explicit removal in C4 versus atomic cleanup in C3 as policy options. No API contract or mock changes.

### 2026-11-29 - requiring interviewer assignments to be removed in C4 first

Asked for: Require removing an interviewer’s C4 position reference before removing or renaming the position in C3.

Changed: Recorded the decision in the shared API README and the campaign and interview setup contracts before updating the C3 mock. For Draft and Published campaigns, C3 rejects a department replacement that would drop a position still referenced by the campaign's interviewer setup. The shared error identifies the blocked position IDs and points the Executive to Interview Setup. Existing application references retain priority among reference errors.

Checks: Direct Node assertions matched all ten existing C1/C3 examples and covered refusal without writes, position ID changes, deduplicated errors, application reference priority, campaign isolation and the confirmation lock. Removing one of two interviewer references still blocked the edit. Removing both from the stored setup allowed it. The assertions simulated the stored C4 change because this checkout does not have the C4 HTTP handler or shared runner.

### 2026-11-29 - reviewing interview setup integration decisions

Asked for: Review the C4 setup contract and flag decisions that need team agreement.

Checks: Compared C4 with C3, C5 inputs, C8/C9 and the seed. Parsed all six HTTP example pairs, matched the example setup to the seed and verified the empty selection and date-lock examples against their documented prerequisites. Identified the pre-submission slot ID reuse risk, the first full setup PUT from C3, and overlapping validation errors. No API contract or mock changes.

### 2026-11-29 - reviewing the schedule contract

Asked for: Review the C8/C9 scheduling contract and examples.

Changed: Recorded the prompt and reviewed C8/C9 against the project requirements, shared API rules, C3/C4 and the seed. Flagged confirmation of unpublished campaigns, Unassigned reasons for occupied applicants or interviewers, and the timestamp guarantee. The API contract and mock are unchanged.

Checks: The Classroom parser read 22 request/response pairs. All requests matched README routes and covered all five schedule endpoints. An independent seed-based replay matched the assignments, derived statuses, conflicts and confirmation blockers in six schedule snapshots. The official HTTP run remains pending because the shared runner, session and application contracts, and FRONTEND.md are absent.

### 2026-11-29 - resolving the schedule contract decisions

Asked for: Write the agreed scheduling and confirmation rules into the C8/C9 contract.

Changed: Required Published status for confirmation and specified the campaignStatus field error. Defined Unassigned reasons for applicant/interviewer bookings, kept blocker IDs in the reason for rows without an interval, and clarified that the mock confirmation timestamp follows the effective mock date without an interview-date deadline. Updated the API README and added the unpublished campaign scenario with a saved Draft schedule.

Checks: The Classroom parser read all 24 pairs and covered the five schedule routes. Static assertions checked the isolated Draft's C3/C4 prerequisites, both campaign-wide refusal responses, the generated empty Draft and the seed's successful confirmation example. The HTTP run remains pending because the shared runner, session and application contracts, and FRONTEND.md are absent.

### 2026-11-29 - merging and ordering the cumulative log

Asked for: Consolidate the cumulative AI log and sort entries chronologically.

Changed: Merged the working AI log with two missing 27 November entries recovered from Git. Grouped entries under PA#2 and PA#3 and ordered them by date. Used the 27 November Git snapshot for that day’s order and preserved the working log’s relative order for the other dates.

Checks: Verified that all 54 existing entries appear once with their original bodies and dates, and that headings follow chronological order. The log contains 55 entries including this one.

### 2026-11-29 - planning the documentation pull request

Asked for: Plan the branch, push and pull request for the documentation changes.

Changed: Recommended a documentation branch from the reviewed contract branch, with separate API contract and project log commits. Identified the campaign mock change as a follow-up after the documented rule is merged.

Checks: Local tracking refs showed that HEAD matched `origin/pa3/contract-fixes-dung` and was 14 commits ahead of `origin/main`. The index was empty, and the documentation diff passed `git diff --check`. No branch, commit, push or pull request was created.

### 2026-11-29 - tracing Nhân's work through the review branch

Asked for: Check whether Nhân’s earlier work is included in the documentation branch.

Checks: Verified that `origin/pa3/contract-fixes-dung` contains all commits from `origin/pa3/api-contracts-nhan` and `origin/pa3/mock-c1-c3`. Inspected the separate local stash and identified a planning update, its matching log and prompt, and three Vietnamese reference copies. The stash was left intact.

### 2026-11-29 - preparing the authorized documentation pull request

Asked for: Push the documentation and create the agreed pull request.

Checks: Confirmed the agreed local base, empty index and six documentation paths. The documentation diff passed the whitespace check. The campaign mock change and the earlier stash are outside the pull request scope.

### 2026-11-29 - implementing the C4 interview setup mock

Asked for: Implement and verify the C4 mock, including Executive access, availability preservation, draft synchronization and the confirmation lock.

Changed: Added `mock/routes/interview-setup.mjs` with Executive-only GET/full-replacement PUT registration, C4 validation and response projection, campaign-scoped interviewer configuration, confirmation locking, application date locking, generated applicant slots before applications, preserved slots afterward, and Draft schedule configuration synchronization without moving stored assignments. Reused C3 publication validation for Published campaigns. Kept the existing edits in `mock/routes/campaigns.mjs` and updated the C4/README implementation status.

Checks: `node --check` passed for both route modules and `git diff --check` passed. Direct handler assertions with fresh seed data passed for GET catalogues, role and query errors, invalid PUT atomicity, application date lock and sorted IDs, slot preservation, Draft schedule metadata synchronization with assignments unchanged, slot generation for a new Draft, confirmation lock precedence, and C3 create → C4 save → C3 publish (publication refused for overlapping application dates).

Limitations: This checkout has no `mock/server.mjs`, session handler, HTTP runner or C8 handler. Therefore the four runner-level `MOCK_MODE` behaviors and HTTP integration could not be exercised; `normal`, `slow`, `error` and `empty` are applied by the documented runner before/after route handlers. C8 row rechecking is not implemented in this checkout; C4 updates only Draft date/window/duration and leaves assignment rows untouched for a future C8 derived read to recheck. No commit or push was made.

### 2026-11-29 - completing C3/C4 and implementing C8/C9 schedule handlers

Asked for: Finish the C3/C4 mock work and implement C8/C9, using the seed to check generation, conflicts, confirmation and write locks.

Changed: Added `mock/routes/schedules.mjs` with the five contracted Executive routes: schedule read, full Draft save, deterministic generation, CSV export, and atomic confirmation. Stored rows remain assignment-only; response status, overlap IDs, reasons and summaries are rechecked from campaign setup, applications and catalogues on every read/write. Generation follows application, time, interviewer and room order and preserves the seed's intentional manual Conflict until generation replaces it. C4 Draft metadata synchronization now feeds the shared C8 recheck on schedule reads. Updated C8/C9 and shared README status. Preserved all existing C3/C4 edits.

Checks: Direct Node handlers with fresh seed data verified the original A01/A02 Conflict, A03 Proposed and A04 Unassigned state; confirmation refusal with A01/A02/A04; deterministic generation to A01 09:00, A02 09:20 and A03 09:20 with A04 Unassigned; C4 room deselection rechecked as Conflict while retaining its assignment; invalid schedule PUT atomicity; repair to canConfirm; successful confirmation preserving assignments and stamping MOCK_DATE with Ho Chi Minh local time; C3/C4/C8 write locks after confirmation; GET/export availability; CSV headers; empty-mode numeric summaries; room overlap marking both rows; no-schedule blockers; incomplete setup refusal without writes; adjacent availability coverage; and authentication, query and not-found errors. `node --check` and `git diff --check` passed.

Limitations: This checkout still has no `mock/server.mjs` or HTTP runner, so these checks called the registered handlers directly. Normal HTTP timing, simulated error/slow responses and recursive empty-mode response projection remain runner-level and could not be verified here. No commit or push was made.

### 2026-11-29 - reviewing C4 and C8/C9 before push

Asked for: Review whether the C4 and C8/C9 mocks are ready to push.

Checks: Replayed all 40 C1/C3, C4 and C8/C9 examples directly against the registered handlers, substituting one rejected fixture for the pending C5/C7 examples. Status, response shapes and stable business values matched. Node syntax and Git whitespace checks passed. A duplicate assignment inserted directly into the stored Draft was collapsed in the response, allowing confirmation to succeed while retaining both stored rows. The public PUT correctly rejects duplicates. HTTP checker and runner-level mode checks remain pending. No handler changes, commit or push were made.

### 2026-11-29 - pushing the C4 mock branch

Asked for: Push the C4 mock to `pa3/nhan-mock` before the schedule changes.

Changed: Created `pa3/nhan-mock` from the fetched `origin/main`, committed the C4 module, its contract status and the related C3 rules as `080af22`, and pushed the branch. Kept C8/C9 and the shared documentation edits in the working tree. No pull request was opened.

Checks: Node syntax checks and the staged whitespace check passed. The GitHub branch ref was verified at `080af2225b98e1d089825c7dd387b576786ffb60`.

### 2026-11-29 - blocking confirmation on duplicate stored schedule rows

Asked for: Block C9 confirmation when a shortlisted application has duplicate stored assignments and verify repair through C8.

Changed: Updated `mock/routes/schedules.mjs` to count stored rows per current Shortlisted application before building the `applicationId` map. Shared recheck marks duplicate assignments Conflict, adds any zero-or-multiple-row application IDs to the summary blockers, and requires exactly one stored row per Shortlisted application for `canConfirm`. GET and POST confirm both use this same recheck. No contract or existing handler changes.

Checks: Direct seed handler assertions first repaired the seed into a valid Draft, appended a second stored A01 row, then verified GET returns `canConfirm: false` and only A01 in `blockingApplicationIds`; confirm returned 409 `SCHEDULE_CONFIRMATION_BLOCKED` with `applicationIds: ["A01"]`, leaving status Draft, confirmedAt null and both stored rows intact. A full-row C8 PUT then replaced the duplicate, restored `canConfirm: true`, and confirmation succeeded. `node --check` and `git diff --check` passed. No commit, push or PR was made.

### 2026-11-29 to 2026-11-30 - C1/C3/C4 campaign and interview setup UI

#### 2026-11-29 - Initial implementation

Asked for: Build the C1, C3 and C4 React screens using the PA#2 prototype and the campaign and interview setup contracts.

Changed: Added C1 public campaign viewing, C3 campaign draft/edit/preview/publish, and C4 interview setup screens under `client/features/campaigns/`. Kept campaign and catalogue data API-backed, used only the documented C1/C3/C4 paths, and followed the PA#2 card layout, spacing, colors, and 48rem/80rem breakpoints. Added field-level contract error display, retry/empty/loading states, and a feature README describing the route and shared-client handoff.

Checks: Reviewed the feature's request paths and request payload ownership against `docs/api/02-campaigns.md` and `docs/api/03-interview-setup.md`. Confirmed the feature CSS contains no `!important`, fixed page widths, or page-level horizontal overflow rule. No automated tests or build were run.

Limitations: This checkout has no React/Vite package, router, shared API client, or existing `client/` scaffold. The feature screens accept the shared client as an `api` prop and export route builders; the owning frontend contributor still needs to mount them in the app router and pass the authenticated client. No contract or mock changes were made.

#### 2026-11-29 - PA#2 review

Asked for: Review the C1, C3 and C4 UI against the PA#2 prototype.

Compared the feature JSX/CSS with PA#2 `index.html`, `schedule.html`, `styles.css`, `PROTOTYPE.md`, the saved desktop campaign screenshot, and C1/C3/C4 requirements and contracts. Consulted the current Web Interface Guidelines for form and navigation accessibility. The feature preserves the PA#2 color palette, spacing scale, 16 px base font, 44 px control minimum and 48rem/80rem breakpoints in CSS.

Findings: C3 navigation to C4 and C4 navigation back discarded unsaved form state without a guard; C3/C4 only disabled editing while requests were busy and did not present a confirmed read-only state; C3's overview replaced the PA#2 recruitment journey with a setup journey and its publication panel spanned the full layout rather than remaining in the editor column; the local preview omitted position quotas, descriptions and requirements; validation did not move focus to the first invalid control. C3 also exposed implementation terminology in product copy.

#### 2026-11-29 - UI refinements

Asked for: Protect unsaved C3/C4 edits, honor the Confirmed lock, restore the PA#2 workflow and improve the preview and accessible validation.

Changed: Added a dirty-form navigation blocker with Stay and Discard choices, focus management, keyboard containment and a browser leave warning to C3 and C4. Both screens read the documented schedule endpoint and enter read-only mode only when `schedule.status` is `Confirmed`; edit, add/remove, save and publish actions are disabled. C3 now follows the PA#2 recruitment steps, only renders optional workflow destinations when the host supplies a route, and keeps its check/publish panel in the editor column. Position preview renders the current quota, description and requirements from form state. Validation focuses the first invalid field in document order and retains `aria-describedby` links for nested and dynamic controls. Replaced implementation-oriented UI copy and updated the feature integration notes. Left PA#2 prototype files, shared files, contracts and mock untouched.

Checks: Rechecked the relevant PA#2 references and C1/C3/C4 requirements. The documented schedule read includes `schedule: null` or a schedule with `status: Draft | Confirmed`, so the confirmed lock is supported without inferring from campaign publication status. Reviewed JSX paths, route guards, dynamic error IDs and accessible associations. No test or build was run; the checkout still has no client package manifest or app/router scaffold. No dependency, commit or push was added.

#### 2026-11-30 - Route date and field-error mapping

Asked for: Carry the C3 interview date into C4, map errors to the selected checkboxes and account for the native leave warning.

Changed: Forwarded the current C3 interview date through `getInterviewSetupPath(campaignId, interviewDate)` and made C4 prefer the route date when initializing the form. Updated the feature handoff to describe that parameter. Mapped `roomIds` and `positionIds` field errors by the selected-array indices used in the submitted payload; edits clear stale errors so they cannot shift onto another choice. Kept the native before-unload warning for ordinary anchor navigation, which bypasses the React Router blocker but still prompts before leaving the page. No contract, mock, or shared frontend files changed.

Checks: Compared the selected-index mapping with the zero-based `roomIds` and `interviewers.*.positionIds` paths documented in `docs/api/03-interview-setup.md`; reviewed that the query date initializes C4 before the saved date. `git diff --check` passed. No test or build was run.

### 2026-11-30 - C8/C9 schedule UI

#### Initial implementation

Asked for: Build the C8/C9 draft and confirmation UI using the PA#2 schedule, with integration points for C4 and the shared React client.

Changed: Added the C8/C9 `SchedulePage`, responsive schedule stylesheet and feature integration notes under `client/features/schedules/`. The page reads campaign slots, C4 setup and schedule state through documented endpoints; edits are sent as full-row C8 PUTs and replaced with the server's rechecked response. It supports generation, manual edits, a quick assignment that saves through PUT, CSV export through the shared client, confirmation blockers, confirmation and read-only rendering after `Confirmed`. Added a C4 link to the schedule route. Left `docs/api/`, `mock/`, the router, shared API client and shared styles untouched.

Checks: Compared the endpoint paths, payload fields, schedule/summary states, blocker handling, CSV request and confirmed lock with `docs/api/02-campaigns.md`, `docs/api/03-interview-setup.md`, `docs/api/05-schedules.md` and the PA#2 `schedule.html`. Confirmed the `client/` directory still has no Vite entry point, package manifest, router or shared API client, so app startup and the requested end-to-end edit/refusal/repair/confirm/read-only flow could not be run. No contract checker, test or build was run; no commit, push or PR was made.

#### UI review

Asked for: Review the C8/C9 schedule UI against the contract, prototype and accessibility requirements.

Reviewed: `client/features/schedules/index.jsx`, its stylesheet and integration README against `AGENTS.md`, `REQUIREMENTS.md`, `docs/api/05-schedules.md`, the schedule handler, PA#2 `schedule.html`/`styles.css`, and the current Web Interface Guidelines (https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). No feature, contract, mock or shared files were changed.

Findings: Non-row API field errors are stored but never rendered, hiding errors such as `rows` coverage failures and campaign/setup confirmation blockers. Quick assignment saves the full current local draft, including unrelated edits, without communicating that scope. Regeneration replaces saved manual assignments immediately, without a replacement warning, confirmation or undo. Validation also does not focus the first invalid control.

Checks and limits: `git diff --check` passed (with a line-ending warning for the existing campaign edit). Static inspection found labelled selects, visible focus styling, 16 px control/body styles, 48 px buttons/selects, 48rem/80rem breakpoints, loading/Retry/empty branches and Confirmed-based disabling. These are source observations, not browser verification. The workspace has no package manifest, Vite entry point, router, shared API client or mock runner; browser execution, responsive screenshots at 360/768/1280, four-mode behavior, role boundaries and the end-to-end confirmation flow could not be verified. No dependencies, build, contract-checker run, commit or push were added.

#### Review fixes

Asked for: Show schedule-level API errors, keep quick assignment from saving unrelated edits and confirm before replacing a saved draft.

Changed: Added a visible detail list for every API `fieldErrors` path, including campaign-wide confirmation paths and the schedule-level `rows` error. Quick assignment is disabled while any local schedule edit is unsaved and its handler also refuses that state; the action can only PUT the clean saved rows plus its own assignment. Regeneration now asks before replacing an existing saved Draft and remains unavailable while local edits are pending. Kept all changes within Nhân-owned feature/documentation files.

Checks: Reviewed the three reported paths against component state and API calls. Confirmed the dirty-state guard prevents the quick-assignment handler from submitting other local edits, and regeneration cannot issue its POST before confirmation. The workspace still lacks the Vite entry point, router, package manifest and mock runner, so browser checks at 360/768/1280 px and the confirmation flow remain unverified. No build or test was run. No commit, push or PR was made.

#### Verification after fixes

Asked for: Recheck the C8/C9 UI after the review fixes.

Verified the current schedule feature using the web-design-guidelines review workflow. All three findings from the earlier review are addressed in the current source: API field-error details are passed to the rendered FieldErrorDetails list; quick assignment has both a disabled dirty-state button and a handler guard; regenerating a saved Draft asks for confirmation before issuing its POST.

Checks: Ran dependency-free Node assertions against the actual extracted handler functions. Passed: quick assignment refuses an unsaved draft; generation refuses unsaved and Confirmed drafts; cancelling replacement prevents a generation request; non-row API error details survive showServerError and are passed to the rendered detail component. These were isolated handler checks, not React rendering or browser tests. `git diff --check` passed with existing CRLF warnings. Rechecked the current external Web Interface Guidelines. Validation still does not move focus to the first invalid select; this accessibility issue was also noted in the initial review log.

Limits: `client/package.json` and `mock/server.mjs` are still absent. No browser, responsive, role/mode, build or complete confirmation-flow result is claimed. Feature code, contracts and mock files were left unchanged; no dependencies, commit or push were added.

### 2026-11-30 - C2/C5–C7/C10/C11 contracts, mock runner and React app (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5) with subagents: two `task` workers for the React shell/applicant pages and the Executive/Interviewer pages, one read-only `reviewer` for PR #3.

Asked for: a screenshot of Nhân's message ("t vua tao pr / m coi voi lam not di / 10h toi nay nop a / Khan truong"), then the form answers: do all of Dũng's remaining work, integrate Nhân's modules, review PR #3 briefly, commit contract → mock → UI on `pa3/dung-frontend` and push without merging; no local contract checker.

Kept: Nhân's contracts 02/03/05, handlers and `client/features/**` unchanged; the README conventions (error envelope, aliases, MOCK_DATE, checker scenario that 04 adds one rejected application); PA#2 tokens and Vietnamese UI text.

Changed:
- Contracts first (commit `44d1ad1`): `01-session.md`, `04-applications.md`, `06-interviews.md`, `07-results.md`, `08-notifications.md`; every README route marked as an initial contract; handler context gained `headers` and the multipart `{ fields, files }` body.
- Mock second (commit `dff6bc0`): `mock/server.mjs` (Node built-ins: route registry for all eight modules, JSON/multipart parsing, stateless restart-safe demo tokens, four MOCK_MODE behaviours, request log), `mock/lib/common.mjs`, and handlers `session`, `applications`, `interviews`, `results`. Seed gained fictional student IDs/phones stored per application.
- UI third: Vite + React 19 + React Router 7 app in `client/` with the shared API client, auth context, route protection with return path, AsyncState (loading/error+Retry/empty/success), app shell, applicant pages (C5/C6/C11), Executive home, C7 review with URL-kept filters and a non-overlay detail panel, C11 results/publish, C10 interviews/assessment, and Nhân's C1/C3/C4/C8/C9 modules mounted at their documented routes. `FRONTEND.md` added; fresh `client/dist/` built.
- After the browser pass: kept visually hidden cell text inside the table scroll box (it widened the 360 px review page to 691 px) and raised the skip link and applicant detail links to 44 px.

Rejected: Editing Nhân's files to fix review findings (reported to him instead); adding endpoints the UI wanted (per-row assessments in the C7 list, a campaign-wide unpublished-result count) — the pages use the documented detail reads; hard-coding credentials in the sign-in page.

Checks:
- HTTP replay of every documented exchange (85 pairs in 01–08) against a fresh normal-mode mock, signing in per alias from the seed and sending curl examples as multipart with a generated PDF: all statuses, content types, content dispositions and JSON field names matched. A value comparison found no differences in 01/04/06/07/08 (timestamps ignored); 05 differs only in message strings and reason wording from Nhân's handlers. The official Classroom checker was not run (not available on this machine).
- Error mode: sign-in works, other requests return 500 `MOCK_UNAVAILABLE`; empty mode: lists `[]` and counts 0.
- Browser (headless Chromium, `npm run preview` against the mock): applicant closed-campaign refusal keeps inputs; Executive review detail; interviewer assessment; results recorded and published through the UI; applicant sees Pass/Fail and notifications; error-mode Retry recovers after restarting in normal mode without a page reload; empty mode renders all 11 routes without script errors. 45 page/width checks (15 routes × 360/768/1280): one `h1` and one `main` each, no page-level horizontal scroll, `clientWidth` equals the width; at 360 px the only control under 44 px left is the C8 breadcrumb in Nhân's module.
- `npm run build` passed (54 modules).

### 2026-11-30 - doing Nhân's remaining submission tasks (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).

Asked for: `đủ để nộp bài chưa`, then `nhân bảo tôi làm luôn việc của nhân, nên bạn làm luôn đi` (Nhân delegated his remaining tasks). The official checker and PA#3 rubric PDF were not available on this machine.

Kept: Nhân's contracts, handlers and screen behaviour; the 05 message wording (only reported).

Changed:
- In Nhân's modules (with his delegation): the C3 editor no longer shows the unsaved-changes dialog right after a successful first draft save (the blocker read the previous render's dirty state; it now reads a ref cleared before navigating); "Lưu thiết lập" is disabled when nothing changed (empty mode could otherwise save emptied catalogues); in-app `<a href>` links became router `<Link>`s, so C8 also asks through `useBlocker` before leaving unsaved rows; breadcrumb links are 44 px tall.
- Added `checks/pa3/validator-rendered-screens.md` and `checks/pa3/contract-replay.md`; rewrote `SELF_ASSESSMENT_REPORT.md` from the integrated evidence (85/100); merged PR #3's branch and `pa3/dung-frontend` into `main`.

Rejected: Claiming an official checker pass; claiming browser clicks for C3 publish, C5's 201 submission and C7 decisions, which were verified only through API examples.

Checks: Browser re-check after the fixes: the draft save stays on `/executive/campaigns/verify-draft` with no dialog; setup save disabled when clean; breadcrumbs 44 px; a dirty C8 row plus a breadcrumb click raised the leave prompt and stayed. C4 → C8 → C9 through the UI: availability extended to 10:20, regenerate gave 4 Proposed, confirm made the schedule Confirmed (API read agreed). W3C Nu: 0 errors on 18 rendered screens. Fresh-mock replay: 85/85 exchanges matched. `npm run build` passed.

## PA#4

### 2026-12-02 - planning PA#4 and PA#5 (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).

Asked for: Divide the PA#4 and PA#5 work by rubric criterion and publish the plan on GitHub.

Kept: PA#3 feature ownership (Nhân C1/C3/C4/C8/C9, Dũng C2/C5–C7/C10/C11) and the contract → test → code order.

Changed: Added `PA4-PA5-PLAN.md` on branch `pa4/plan`. It records how both milestones are marked, ownership of R1–R8, S1–S5 and the BACKEND and HARNESS sections, a schedule through 2026-12-07, working rules, incidents, human gates and risks. The PA#5 follow-up maps all six criteria to owners and evidence, including two incident-driven `AGENTS.md` rules, a red run for each gate and one `Tool: none` task per member.

Rejected: The first plan given in chat, written from `REQUIREMENTS.md` before the rubrics were available: it assumed the contract examples run as one cumulative scenario and kept the mock-only date header, which the PA#4 marking run (fresh seed before each file, `APP_TODAY` in `.env.example`) rules out.

Checks: Cross-checked the PA#5 criteria and points. The official checker passed 9 examples on a fresh PA#3 mock with the `Alias` column and 85/85 with `Name in examples` (34 value notes). Restored `FRONTEND.md` after the check. Compared the PA#2 log with submission commit `5548c61` and found four `Asked for` lines changed in `c45433e`. Searched all branch histories for `.env` files, password-bearing connection strings and JWT keys and found none.

### 2026-12-02 - designing, setting up and reviewing the CI gates

Tool: Codex (Classroom rubrics and checker, npm, Git and GitHub CLI).

Asked for: Set up format and lint locally and review CI against the contracts and Nhân's tasks.

Changed: Added root npm tooling, the lockfile, Prettier and ESLint configuration, and independent format and lint jobs on push and pull request. The source files provide the starting baseline. The proposed HTTP contract gate calls for resetting the database and upload directory for each PA#4 file and aggregating endpoint coverage because the Classroom checker omits the global assertion in per-file runs. Backend tests, PostgreSQL and contract replay were pending at the time of the review. The work stayed local without a commit or push.

Checks:

- Clean installation with `npm ci --ignore-scripts` passed. Format failed on 57 existing files and lint reported five unused variables or assignments. The new configuration files passed Prettier. In-memory checks confirmed that formatting preserves all 170 executable HTTP and shell blocks and that ESLint tracks JSX references and distinguishes browser and Node globals.
- The Classroom checker found examples for all 29 endpoints. In the CI audit it passed 8/85 examples on a fresh normal-mode mock with the original demo table and 85/85 on a fresh mock with corrected column names in a temporary copy. The PA#3 examples share state across files, which must be addressed before running them independently for PA#4.
- GitHub showed zero Actions runs and no branch protection or required status checks on `main`.

- 2026-12-03 follow-up requested a fresh check of repository files. On `codex/pa4-ci` with Node.js 24.22.3, `npm run format:check` flagged 57 files and `npm run lint` reported five errors across four files, with zero warnings. Both commands exited with code 1. Only the prompt and work logs were updated.
- The next request asked to fix Prettier formatting. Applied the existing configuration to the 57 flagged files. `mock/routes/schedules.mjs` needed a second pass. The final `npm run format:check` and `git diff --check` passed. All 170 executable blocks across the nine API Markdown files match the pre-format versions. ESLint still reports the same five errors.
- The user requested a push of the formatting work. The current branch tracks `origin/codex/pa4-ci`.
- The user asked for an explanation of each lint error and for CI to pass on push. Both GitHub Actions runs for `4c6f0b9` passed formatting and failed lint. Removed three unused assignments and one unused catalogue, and omitted the application ID from the fresh assessment view returned by the Executive detail handler without changing the response shape. Both local CI commands passed, and a direct handler check verified the Executive assessment fields and the shared view's application ID.

### 2026-12-03 - synchronizing the prompt log

Tool: Codex.

Asked for: Record prompts in chronological order and group related AI-log entries by task.

Changed: Copied nine PA#4 and PA#5 prompts into `brief.md` in their recorded order. Moved two existing PA#3 review prompts to match the order in this log and placed the PA#3 handoff after the prompt history. Consolidated the active PA#4 log into the planning, CI and prompt-log tasks.

Checks: Verified the prompts against their sources, checked the chronological order, and preserved the PA#2 and PA#3 log, PA#3 prompt text and handoff. `git diff --check` passed.

### 2026-12-03 - updating the PA#4 rules and self-assessment

Tool: Codex.

Asked for: Update the project rules and self-assessment for PA#4.

Changed: Updated `AGENTS.md` for the Express and PostgreSQL stack, documented the contract-first and test-first sequence, and recorded the PA#4 verification and submission requirements. Replaced the PA#3 self-assessment with a provisional PA#4 score for the current branch, with evidence and unfinished work for all ten criteria.

Rejected: Carrying the PA#3 score or mock-replay evidence over to the real API criteria. The branch has no `server/`, HTTP tests or `BACKEND.md`.

Checks: Compared the rules and all ten assessment weights with the official rubric and report template. Reviewed `git diff -- server/test docs/api` and found no changes there.

### 2026-12-03 - reviewing and documenting the PA#4 backend design

Tool: Codex.

Asked for: `đọc tài liệu, api contract, đề xuất schema, migration và seed, không sửa, viết code, commit`; follow-up requests asked for the ER diagram, columns, keys, indexes, table purposes and document locations. The final request was `cập nhật các tài liệu này`. The [brief](brief.md#2026-12-03--backend-architecture-and-database-documentation) records all five prompts verbatim.

Changed: After the documentation request, added `BACKEND.md`, `docs/ARCHITECTURE.md` and `docs/DATABASE.md`. The documents capture the planned marking process, module boundaries, the 18-table PostgreSQL proposal, two ER diagrams, keys and indexes, and the migration and seed strategy. The earlier design review was read-only.

Checks: `npm run format:check` and `npm run lint` passed. Static checks verified 15 local links, all 18 ER diagram entities against the schema tables, the 13 rubric check rows, the demo-account header, and the A01 note against the mock seed. `git diff --check` passed and `git diff -- server/test docs/api` showed no changes. Express, database, HTTP and Classroom checker evidence for PA#4 is pending.

### 2026-12-03 - summarizing the database tables

Tool: Codex.

Asked for: `thêm sơ lược về các bảng: ý nghĩa của các bảng`

Changed: Added a one-row-per-table overview to `docs/DATABASE.md` and linked it from the data model section of `BACKEND.md`.

Checks: Matched the overview to all 18 business tables and `schema_migrations` and verified the link from `BACKEND.md`. The targeted Prettier check and `git diff --check` passed. `git diff -- server/test docs/api` showed no changes.

### 2026-12-03 - reviewing schema coverage and table consolidation

Tool: Codex.

Asked for: Review the proposed database against the API and identify tables that could be merged.

Findings: C11 requires `recordedAt`, which the proposed result table lacks. The planned R3 uniqueness constraint fits PA#4, while the PA#3 contract still returns 200 for a duplicate. CV metadata can live on the application. A single publication notification can live on the result if its identity and response fields are preserved. The saved schedule row distinguishes an empty saved draft from an absent schedule.

Checks: Compared the schema proposal with the PA#3 resource contracts, mock handlers and PA#4 project rules. The current branch has no server migrations to execute. This was a static design review.

### 2026-12-03 - diagramming the proposed database foreign keys

Tool: Codex.

Asked for: Draw the database tables and their foreign keys.

Delivered: Two ER diagrams showing the 17 proposed business tables after folding CV metadata into applications. Included foreign key columns, composite references and optional relationships. Identified `schema_migrations` as a standalone table.

### 2026-12-03 - adding the foreign key diagrams to the database design

Tool: Codex.

Asked for: Add the database diagrams to `docs/DATABASE.md`.

Changed: Updated both ER diagrams with foreign key column labels and added a table of composite references. Moved CV metadata into `applications` in the documented schema to align with the diagrams.

Checks: Matched all 17 business tables and 22 relationships across the two diagrams to the proposed design. Verified seven composite foreign keys and confirmed that the separate CV table was removed from the document.

### 2026-12-03 - placing detailed ERDs after the relationship diagrams

Tool: Codex.

Asked for: Place each detailed ERD immediately after its relationship diagram.

Changed: Added separate detailed ERDs for campaign setup and for applications, schedules and results. The detailed diagrams show column types, nullable fields and PK, FK and UK markers. Reference tables in the second ERD show their primary-key columns.

Checks: Verified the order of all four diagrams, matched the relationship lines within each pair, and matched all 90 documented columns across the 17 business tables.

### 2026-12-03 - distinguishing conceptual ER diagrams from database ERDs

Tool: Codex.

Asked for: Show ER and ERD diagrams without detailed table columns.

Changed: Each section now starts with a conceptual ER diagram of business entities and their relationships, followed by the corresponding database ERD with table names and foreign-key labels. The column definitions remain in the schema reference.

### 2026-12-03 - restoring the original ER diagram notation

Tool: Codex.

Asked for: Revise the original relationship diagrams and add an ERD after each.

Changed: Restored the original left-to-right Mermaid ER notation for both business diagrams. Each is followed by its corresponding table-level ERD with foreign-key labels and no column lists.

### 2026-12-03 - restoring the original Mermaid blocks verbatim

Tool: Codex.

Asked for: Correct the restoration of the original diagrams.

Changed: Restored both original Mermaid blocks verbatim, including their table names, relationship labels and cardinalities. Retained the separate foreign-key ERDs and identified the original CV table in the document so the difference from the proposed schema is explicit.

### 2026-12-03 - comparing table consolidation options

Tool: Codex.

Asked for: Identify which tables could be merged.

Findings: CV metadata is the simplest consolidation and is already folded into `applications` in the proposed ERD. Schedule state, assessment, results and publication notifications can also be represented on their respective parent rows if the API states and write rules are preserved. For PA#4, retain those separate tables.

### 2026-12-03 - finalizing the CV table consolidation in the design

Tool: Codex.

Asked for: Apply the table consolidation.

Changed: Finalized the 17-table design with CV metadata on `applications`. Specified the required CV columns, unique storage key, size constraint and API filename mapping for the planned migration. The original diagram remains available as a reference.

### 2026-12-03 - adding table details to the current ERDs

Tool: Codex.

Asked for: Add table details to the ERDs.

Changed: Added column names, PostgreSQL types, key markers and nullability to the two proposed-schema ERDs. The original relationship diagrams remain as reference.

### 2026-12-03 - preparing the PA#4 documentation for the branch

Tool: Codex.

Asked for: Push the documentation to the current branch.

Checks: Root format and lint checks passed. `git diff --check` passed, and `git diff -- server/test docs/api` showed no changes.

### 2026-12-03 - implementing the PostgreSQL demo seed

Tool: Codex.

Asked for: Create a seed for the current database design and explain the decisions.

Changed: Added versioned PostgreSQL migrations and separate migrate and seed commands. The demo reset uses the existing fictional mock fixture, preserves A01's note and the draft schedule, and restores the next application ID to A06. Added bcrypt hashes, generated PDF fixtures and written setup and reset instructions.

Checks: On Node 22.23.5 and a temporary PostgreSQL 17.12 instance, seeded a fresh database, changed stored data, and verified that migration preserved the edits and reseeding restored the baseline. Verified concurrent reseeds, rejection and rollback when an external foreign key blocks the reset, both ID counters, all demo password hashes, and five PDFs with matching metadata. Verified cleanup of an obsolete CV and preservation of an unrelated file. Root format and lint checks passed. Express routes and HTTP tests are pending.

Install check: `npm ci --ignore-scripts` passed under Node 22 after the temporary PostgreSQL instance was stopped.

### 2026-12-04 - verifying the PostgreSQL demo seed

Tool: Codex.

Asked for: `kiểm tra seed`.

Checks: On Node 22.23.5 and a temporary loopback PostgreSQL 17.12 instance, `npm run seed` initialized an empty database. Verified all fixture passwords, A01's screening note, ownership of A01–A05 including studentB's A03, the draft schedule assignments, and five PDFs with matching metadata. `npm run migrate` preserved deliberate edits. A second `npm run seed` restored all tables with fresh password salts, reset the next application ID to A06 and the next notification ID to N1, and removed the obsolete CV. Root format and lint checks passed. The temporary PostgreSQL instance was stopped. HTTP verification awaits Express routes.

### 2026-12-04 - strengthening the PostgreSQL seed check

Tool: Codex.

Asked for: `cập nhật theo đề xuất`. The [brief](brief.md#2026-12-04--postgresql-demo-seed-verification) records the preceding requests.

Changed: Added `npm run check:seed` to verify application fields, ordered slots, original CV filenames, distinct storage keys and PDF content on a temporary PostgreSQL schema. Added cleanup of newly staged PDFs if staging fails. Documented concrete follow-ups for HTTP rules and permissions in `BACKEND.md`.

Checks: The failure case initially reproduced one extra PDF after the second destination was blocked. After the cleanup change, the same case verified rollback, preserved previously referenced PDFs and reseeded successfully using Node 22.23.5 and PostgreSQL 17.12. `pdfinfo` opened all five single-page files and `pdftotext` returned the matching application ID. Express HTTP checks remain pending.

### 2026-12-05 - Express skeleton, JWT sign-in and the HTTP test harness (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5), with a read-only reviewer subagent for PR #5.

Asked for: Nhân's message that PR #5 was open and Dũng should do his tasks, then the form answers: skeleton, sign-in and tests first, commit as I go on `pa4/dung-server`, push and open a PR to Nhân's branch without merging.

Kept: Nhân's migrations, seed data and schema; the 01-session contract as written.

Changed:
- `606415f` Express skeleton: `config/env.mjs` is now the only module that reads the environment (Nhân's `database.mjs` and `demo-cvs.mjs` use it), campaign clock from `APP_TODAY`, pg pool, the shared error class, request validation helpers, one error handler without stack traces and a JSON 404 for unknown `/api` paths. The seed exports `seedDemo()` so tests start from the same data.
- `e9c263e` test harness: each file seeds the empty `DATABASE_URL`, starts the real app on a free port and sends `fetch` requests; uploads go to a temporary folder.
- Red tests first: `ebf08fd` S2, `7aa6a30` C2 sign-in/JWT, `bd40e65` S1 on the sign-in fields. Then `85815b3` sign-in with `bcryptjs`, HS256-only `jwt.verify` with a 24 h expiry, role from the verified token, and a startup stop without `JWT_SECRET`.
- `b46f9eb` CI job running `npm test` against postgres:17 with a passwordless disposable database and a per-run `JWT_SECRET`.

Rejected: An `eslint-disable` comment the assistant first put on the four-argument error handler (it would weaken the lint gate); the handler now uses `next` for responses that already started. Reading `process.env` in more than one module.

Incident: the C2 "foreign secret" case built its token with `exp: undefined`, so `jsonwebtoken` threw before any request was sent. Caught when the implementation ran the suite (one C2 test still red with "exp should be a number of seconds"). Fixed in the test's construction only (`7e8cdc1`); the assertions are unchanged, and the stashed-code run confirmed the test is still red without the session routes.

Checks: `npm test` on an empty PostgreSQL 17 database: red commits 2 pass / 8 fail for the intended reasons (404 on `/api/session`, server running without a secret); after `85815b3`, 10/10 pass. `npm ci --ignore-scripts` succeeds and no installed package has an install script. Root `format:check` and `lint` pass. Official `contract-check.mjs --only 01-session.md` against a freshly seeded server: 8/8. `git diff -- server/test` reviewed after each step.

### 2026-12-05 - correction: restoring the PA#2 "Asked for" lines (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).

Asked for: the PA#4/PA#5 plan task "restore the PA#2 AI-LOG lines" (`PA4-PA5-PLAN.md` §2).

Changed: Commit `c45433e` (2026-11-30, "group AI log entries and summarize requests") had replaced five PA#2 "Asked for" lines with summaries. A line diff against the PA#2 submission (`5548c61`) found exactly these five; they are restored word for word (index.html, schedule.html, repository setup, Dũng's brainstorm, styles.css/review.html). The heading levels and blank lines that `c45433e` also changed are layout only and stay; every PA#2 and submitted PA#3 entry text is otherwise unchanged. From now on a correction is a new dated entry like this one, never an edit of an earlier entry.

Checks: Re-ran the line diff against `5548c61`: only heading levels and blank lines differ. All 392 long lines of the submitted PA#3 log (`5cf210f`) are present.

### 2026-12-05 - C5–C7, C10–C11 routes, R2–R4/R8/S1/S4/S5 tests and the client on the real API (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).

Asked for: the same 2026-12-05 task (Nhân's message and the form answers in `brief.md`): continue Dũng's PA#4 work after the skeleton on `pa4/dung-server`, committing and pushing as it goes.

Kept: the 04, 06, 07 and 08 contracts and Nhân's seed as written; every test assertion in the red commits.

Changed:
- Red tests first, each pushed before its code: `a6fee8f` R3 (with `test/support/fixtures.mjs`), `6365f68` R2, `5450b5b` S5; `3315ccf` R4, `8f3f0b1` S1 on list parameters, `022f19a` S4 for applicants; `9092ed0` R8, `ac26fa6` S4 for interviewers. CI shows the server-test job failing on those pushes and passing after the code commits.
- `d170abd` C5 apply with Multer (memory storage, PDF signature, 5 MB, `<uuid>.pdf` written only after every check, removed again if the insert fails) and the CV download (Executive, or the interviewer of a confirmed assignment; `application/pdf` with `nosniff`).
- `cc8b2d5` C6 own applications (owner in the query) and C7 list, CSV, detail and PATCH (status and position checked against allowed values, sort from a fixed list applied in code, `409 CAMPAIGN_LOCKED` after confirmation, one application per update).
- `bfc06e5` C10 interviews and one assessment per interview, C11 results with `recorded_at`, publication with one notification per result in one transaction, `/me/notifications`.
- `15bf471` mock C5 answers `409 APPLICATION_ALREADY_EXISTS` as the reworked 04 contract says; `83ce0dc` client: a `401` clears the session and the sign-in page says it expired; Apply opens the existing application from the 409; `08f6f73` rebuilt `client/dist/`.

Incident: two red commits failed for the wrong reason and one check passed without testing anything. (1) `fixtures.mjs` and the S5 test imported server modules before `test/support/setup.mjs`, so the app stored CVs in the `.env` upload folder while the tests looked in the temporary one: R2's "no CV stored" check compared an unused folder, and S5's stored-file check failed. Fixed in `670b0b1` by loading the setup first and reading `config.uploadDir`; `APP_TODAY` is also pinned there because CI has no `.env`. (2) The S1 list test signed in from a top-level `before()` that ran before the app started, so its red run failed on "Invalid URL" instead of 404; fixed in `c3ec38b` and re-run red (404) with the routes stashed. No assertion changed in either fix. Found by the implementation's own test runs. Also: Multer refused a CV of exactly 5,242,880 bytes with 413; the limit is now one byte higher so the S5 boundary holds.

Checks: `npm test` on an empty PostgreSQL 17 database: 37/37 pass after `bfc06e5`, each red commit failing for its intended reason first. Root `format:check` and `lint` pass; `vite build` succeeds. Browser check on the client: a bad stored token on `/applicant` lands on `/signin?next=%2Fapplicant&reason=expired` with the notice and no token left (real API); a second application to `pos-content` shows the existing A01, and `pos-design` creates A06 (mock with `MOCK_DATE=2026-10-25`, because C1 is not on this branch yet). `git diff -- server/test` reviewed after each step. Not run yet: `contract-check.mjs` for 04, 06, 07 and 08, which build state through Nhân's C3/C4/C8/C9 endpoints.

### 2026-12-05 - red schedule tests for R5, R6 and S3 (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Write English HTTP tests for R5, R6 and S3 against the schedule contract and run them on PostgreSQL with `APP_TODAY`. The [brief](brief.md#2026-12-05--trịnh-duy-nhân--red-http-tests-for-r5-r6-and-s3) records the verbatim prompt.

Changed: Added six HTTP tests for deterministic Shortlisted-only generation and A04's Unassigned reason, separate applicant, interviewer and room overlaps with repair, and a successful Executive read with `Origin: http://attacker.example` that checks the CORS header.

Checks: All six tests reached the intended C8 route on Node 22 and PostgreSQL 17 with `APP_TODAY=2026-11-06`. The routes returned `404 NOT_FOUND`, so each test failed at its required `200` response. Root format and lint checks passed. Reviewed `git diff -- server/test docs/api` and inspected the two new test files separately because they were untracked.

### 2026-12-05 - extending the red schedule tests (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Update the schedule tests using the gaps identified in the contract review.

Changed: Added 11 HTTP cases. R5 now checks that an earlier slot takes priority over a lower interviewer ID, covers additional Unassigned reasons, and verifies 15- and 30-minute appointments and the trailing interval. R6 now checks partial and multiple overlaps, merges adjacent availability in a valid assignment, reads saved conflict state after edits, and refuses a Rejected application without changing the Draft. R7 now checks the initial blockers, repair, successful confirmation and subsequent write locks.

Checks: All 17 tests reached their C8 or C9 route on Node 22 and PostgreSQL 17 with `APP_TODAY=2026-11-06`. Each failed with `404 NOT_FOUND`. Root format and lint checks passed. Reviewed `git diff -- server/test docs/api` and separately inspected the updated and added untracked test files.

### 2026-12-06 - implementing C8 draft scheduling and CSV export (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Verify the red R5/R6/S3 baseline and implement C8 reads, generation, saves and CSV export on Express and PostgreSQL.

Changed: Added four Executive C8 routes. Generation selects the first valid placement for each Shortlisted application in contract order. Reads and writes derive current qualification, availability, conflicts and Unassigned reasons. Generation and saves replace the Draft in a transaction. Export uses the current checked schedule and CSV quoting. Same-origin proxy mode uses no CORS middleware.

Incident: ESLint found an unused status binding in the schedule view. Replaced the spread with an explicit list of response fields, then reran lint and the HTTP tests.

Checks: Verified that all 16 R5/R6/S3 cases from `a2f5c3b` failed at the missing routes before implementing C8 and passed afterward on Node 22 and PostgreSQL 17 with `APP_TODAY=2026-11-06`. Separate HTTP checks passed for the seeded response, authorization, invalid inputs, quoted and header-only CSV, rechecking after C4 changes and persistence after restart. Root format and lint checks passed. `git diff -- server/test docs/api` showed no changes.

### 2026-12-06 - reviewing C1/C3/C4 against the Express contracts (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Review public campaign selection, intake dates, field-level publication refusals and interview setup edits against the C1/C3/C4 contracts. [Verbatim prompt](brief.md#2026-12-06--trịnh-duy-nhân--review-c1c3c4-against-the-express-contracts).

Findings: C4 reused `slot-1` when the interview date and time changed before the first application. C5 accepted the old form and stored that ID against the new slot. C3 also refused a valid Draft description of 105 KiB with `413 PAYLOAD_TOO_LARGE` because the JSON parser limited the request to 100 KiB. Both were reported during the review.

Checks: R1 passed 8/8. Classroom replay passed 13/13 for 02 and 7/7 for 03 with `--strict-values`. Each replay used its own fresh seed and Express process on Node 22 and PostgreSQL 17 with `APP_TODAY=2026-11-06`. Additional HTTP checks confirmed public selection across open, upcoming and closed campaigns, Draft privacy, field-level 400 errors and unchanged Drafts after refusal. C4 preserved saved slots when the window or duration changed and returned all five application IDs when refusing an interview date change.

### 2026-12-06 - writing the red R7 HTTP tests (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Write R7 tests from a fresh seed, build additional state through HTTP and stop after confirming the intended red result. [Verbatim prompt](brief.md#2026-12-06--trịnh-duy-nhân--write-red-http-tests-for-r7).

Changed: Added independent tests for the inclusive closing day, a Submitted application and Shortlisted applications with missing or invalid assignments. The tests assert the blocker fields and IDs and compare Draft reads after refusal. The repair scenario also specifies the successful confirmation, readable schedule and CSV, and post-confirmation write refusals.

Checks: C8 passed 15/15 R5/R6 cases. All three R7 tests passed their setup calls and failed at `POST /schedule/confirm` with `404 NOT_FOUND` where the contract requires `409 SCHEDULE_CONFIRMATION_BLOCKED`. The assertions after successful confirmation could not run at this stage. Root format and lint passed. `git diff -- server/test docs/api` contained only the R7 test change.

### 2026-12-06 - implementing atomic C9 confirmation and checking confirmed reads (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Verify the red R7 baseline, implement atomic confirmation and campaign write locking, then run the suite, replay 05 and verify C6/C10/C11 after confirmation. The request was repeated after the red test was available in Git. [Verbatim prompt](brief.md#2026-12-06--trịnh-duy-nhân--implement-c9-and-verify-confirmed-reads).

Changed: After verifying that `4315f70` contained the red R7 test, implemented C9 using a single PostgreSQL transaction to lock the campaign, recheck current blockers and set `confirmedAt`. C5 and C7 now hold the same campaign lock through validation and persistence. Confirmation excludes stale stored assignments for applications no longer Shortlisted. C11 reads application status and schedule confirmation in the same query.

Incident: The first full runs reached S4 with configuration already loaded before its test setup. The read-only mount made the default upload path unusable and, after setting `UPLOAD_DIR`, sign-in still lacked a JWT secret. The full run succeeded with `UPLOAD_DIR`, a test-only `JWT_SECRET` and `APP_TODAY` set before Node started.

Checks: `npm test` passed 64/64, including all three R7 cases, on Node 22 and PostgreSQL 17. Root format and lint passed. Classroom replay 05 passed 26/26 in default mode after a fresh seed and Express restart. Separate HTTP checks exercised C7 winning before confirmation and C9 winning before queued writes, including a C5 request that arrived during open intake. After a valid API confirmation, C6 exposed only the owner's interview, C10 scoped assignments and CV access and accepted one assessment, and C11 exposed independent results and notifications only after publication. `git diff -- server/test docs/api` was empty. Dũng's direct review of the shared changes was pending.

### 2026-12-06 - strengthening R7 concurrency and CSV coverage (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Address the review findings on concurrent writes, CSV file and row validation, and titles that need CSV escaping. [Concurrent-write and CSV review](brief.md#2026-12-06--trịnh-duy-nhân--review-r7-concurrent-writes-and-csv-assertions). [CSV escaping review](brief.md#2026-12-06--trịnh-duy-nhân--review-csv-escaping-cases).

Changed: R7 now waits for overlapping HTTP requests to queue on the campaign lock before releasing it. It checks both a screening decision winning before confirmation and queued writes being refused after confirmation wins. CSV assertions compare the file name, UTF-8 content type, ordered columns and all decoded rows. The test creates three titles through C3, covering a comma, a double quote and an embedded newline separately.

Checks: The concurrency and CSV structure update passed R7 4/4 and `npm test` 65/65. In a disposable copy, R7 detected C7 dropping the campaign lock while retaining the Confirmed check and the CSV exporter omitting A01 while still serving `200 text/csv`. After adding the special-character fixtures, R7 passed 4/4 again and three separate mutations failed at the CSV assertion when escaping was disabled for each character in turn. Root format and lint passed after both updates. `git diff -- server/test docs/api` contained only the R7 test changes.

### 2026-12-06 - reviewing C9 confirmation and rechecking R7 (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Review C9 blockers, confirmed reads and CSV, and concurrent C3/C4/C5/C7/C8/C9 writes against the schedule contract. Run R7 and review it again after the test update. [Initial prompt](brief.md#2026-12-06--trịnh-duy-nhân--review-c9-confirmation-and-campaign-write-locks) and [follow-up](brief.md#2026-12-06--trịnh-duy-nhân--review-csv-escaping-cases).

Findings: The initial R7 assertions covered writes after confirmation and checked only the CSV status and media type. The re-review verified the new concurrent-write case and the expanded CSV assertions. It found one remaining P3 gap for CSV values that require escaping. Commit `8f58251` includes separate cases for commas, double quotes and embedded newlines.

Checks: R7 passed 3/3 on the initial review and 4/4 in three consecutive runs on the re-review, all on Node 22.23.5 and PostgreSQL 17.12. Separate HTTP requests verified combined blockers (`closesOn`, `applications`, and IDs A01, A02, A04 and A06) and the unchanged Draft after refusal. Queued writes showed that confirmation blocks later writes and that preceding C3, C4, C7 and C8 changes produce current blockers. A successful confirmation preserved assignments and returned the same schedule on GET. CSV headers and rows matched the Confirmed schedule. Root format and lint passed on the re-review.

### 2026-12-06 - late entry for the 2026-12-05 C1/C3/C4 contract review and red R1 tests (Trịnh Duy Nhân — 24127094)

Tool: Codex, Classroom checker, Node 22 and PostgreSQL 17.

Asked for: Compare the C1/C3/C4 contracts with the official PA#4 rubric and write real HTTP tests for three publication refusals. [Verbatim prompt](brief.md#2026-12-05--trịnh-duy-nhân--verify-c1c3c4-contracts-and-write-the-red-r1-tests).

Changed: Added `r1-campaign-publication.test.mjs`. The tests create a Draft through the API, exercise a missing interview date, reversed dates and a null quota, check the relevant `400` field and confirm the Draft survived. Each case corrects the input, publishes successfully and checks the public read.

Checks: The PA#3 mock matched all 13 examples in contract 02 and all seven in 03 with `--strict-values` and separate fresh stores. After installing the missing server dependencies from the lockfile with install scripts disabled, all three Express tests reached `POST /api/executive/campaigns` and failed with `404` where Draft creation requires `201`. Format and lint passed. The test and contract diff was reviewed before implementation.

### 2026-12-06 - late entry for the 2026-12-05 branch setup and R1 commit (Trịnh Duy Nhân — 24127094)

Tool: Codex and Git.

Asked for: Implement C1/C3/C4, use a `pa4/` branch name and verify the committed red R1 test before editing the routes. [Implementation request](brief.md#2026-12-05--trịnh-duy-nhân--request-the-c1c3c4-implementation) · [Branch instructions](brief.md#2026-12-05--trịnh-duy-nhân--prepare-the-campaign-branch) · [Test-first instructions](brief.md#2026-12-05--trịnh-duy-nhân--verify-the-committed-r1-test-before-implementation).

Changed: Created `pa4/nhan-campaigns` from the committed contract. After Nhân authorized the commit, staged only the original R1 publication tests in `943b94c`.

Rejected: Starting the routes while the red R1 test was untracked. The initial branch request stopped at local creation while the test awaited its commit.

### 2026-12-06 - late entry for the 2026-12-05 Express C1/C3/C4 implementation (Trịnh Duy Nhân — 24127094)

Tool: Codex, Classroom checker, Node 22 and PostgreSQL 17.

Asked for: Resume C1/C3/C4 once the committed R1 test had been rerun red. [Verbatim prompts](brief.md#2026-12-05--trịnh-duy-nhân--verify-the-committed-r1-test-before-implementation).

Changed: Added public campaign reads, Executive Draft and publication routes, and Executive interview setup reads and writes. Separated field validation and SQL from route handling. Campaign writes use transactions, publication checks serialize overlapping intakes, and configured slots already referenced by applications stay fixed. Migration `005-position-quota.sql` allows whole Draft quotas above PostgreSQL's `integer` range.

Incident: The first replay caught `500` on first publication because `overlaps` was used as a SQL alias. Renamed it to `has_overlap`. The first full runs also exposed S4 setup relying on a writable upload path and a configured JWT secret. A disposable database, writable `UPLOAD_DIR` and a test-only `JWT_SECRET` reproduced the grading environment.

Checks: Commit `943b94c` reproduced the three expected Draft-route `404`s before implementation. Afterward `npm test` passed 40/40, and strict Express replay passed 13/13 for 02 and 7/7 for 03 on separate fresh seeds. Additional HTTP checks covered publication races, protected positions, slot preservation and `CAMPAIGN_LOCKED` with a Confirmed fixture. C8/C9 routes were pending at that point. Format and lint passed. The existing tests, contracts and seed remained intact.

### 2026-12-06 - late entry for the 2026-12-05 campaign edge-case audit and contract follow-up (Trịnh Duy Nhân — 24127094)

Tool: Codex, direct HTTP checks and disposable PostgreSQL 17 databases.

Asked for: Audit edge cases without source edits, document the reproductions, and reconcile the proposed coverage with the existing contracts. [Verbatim prompts](brief.md#2026-12-05--trịnh-duy-nhân--audit-campaign-edge-cases-and-reconcile-the-documentation).

Findings: An old C5 form reused `slot-1` against a new C4 date and time and received `201`. A queued submission referencing a removed slot received `500` from a foreign-key violation. Three 4,096-byte campaign, department and position IDs bypassed validation and returned `500`. An in-flight application also received `201` after C3 changed the intake opening date. The shared C5 responses and concurrency semantics were recorded for team review.

Changed: Documented the findings in `checks/pa4/campaign-edge-cases.md`, updated the R1 evidence in `BACKEND.md`, and specified a 255-byte UTF-8 limit in contract 02. The draft added an executable 256-byte example. Its replay received `201` where the proposed spec expected `400`. The subsequent cross-contract review removed that example and kept the limit and field paths in the written contract. Git records the reviewed documentation, including additional coverage links, in `fd57a7f`.

Checks: Compared executable blocks in all nine contract files and confirmed that the 112 existing exchanges were unchanged. Independent Express replays passed 8/8, 13/13 and 7/7 for 01, 02 and 03 in strict mode. Contract 04 passed 21/21 in default mode. Strict mode flagged the two deliberately omitted CSV/PDF response bodies. The 05–08 replays reached missing C8/C9 routes and could not create the Confirmed schedule their later examples expected. Format and document links passed.

### 2026-12-06 - late entry for the 2026-12-05 C3 ID tests and implementation (Trịnh Duy Nhân — 24127094)

Tool: Codex, Node 22, PostgreSQL 17 and Git.

Asked for: Update C3 after the contract was committed, commit the red ID test by itself, and enforce the write limit. [Verbatim prompts](brief.md#2026-12-05--trịnh-duy-nhân--cover-and-fix-campaign-write-id-limits).

Changed: Added five HTTP cases covering the three field paths, with department and position checks on both POST and PATCH. A 255-byte multibyte input succeeds. The 256-byte requests expect `400` and verify that a refused create leaves no campaign and a refused PATCH leaves the previous Draft intact. After Nhân authorized the test-only commit, recorded it in `d6007d4`, reran it red with the routes present locally, then added the byte check in C3 request validation.

Checks: In the pre-fix working tree, the new tests failed with `201` on POST and `200` on PATCH instead of `400`. All five passed after the fix. `npm test` passed 45/45 and the strict 02 and 03 replays passed 13/13 and 7/7. Format and lint passed, and `git diff -- server/test docs/api` was empty after the code change.

### 2026-12-06 - late entry for the 2026-12-05 test push and replay comparison (Trịnh Duy Nhân — 24127094)

Tool: Codex, Git, Classroom checker and disposable PostgreSQL 17 databases.

Asked for: Push the available commit, rerun the contract checks, and check the branch for a further push. [Verbatim prompts](brief.md#2026-12-05--trịnh-duy-nhân--push-the-id-tests-and-replay-the-contract).

Changed: Pushed and verified `d6007d4` on `origin/pa4/nhan-campaigns`. The route and validation code was still local during the replay comparison. The later implementation commit `ad6c9a5` contains the campaign routes and C3 validation alongside the scheduling changes.

Checks: On the working tree at the time, `npm test` passed 45/45 and independent Express replays passed 13/13, 7/7 and 21/21 for 02, 03 and 04. On an archive of the exact pushed commit `d6007d4`, all five C3 ID tests stopped at the 255-byte control request with `404`. The pushed commit lacked the C3 route, so that run never reached the oversized input. The second push request found the local and remote branch tips already at `d6007d4`.

### 2026-12-06 - late entry for the 2026-12-05 R1 contract review (Trịnh Duy Nhân — 24127094)

Tool: Codex, Classroom checker and Git.

Asked for: Check C1/C3/C4 against the official rubric and write the R1 HTTP tests only after the contract is ready. [Verbatim requests](brief.md#2026-12-05--trịnh-duy-nhân--review-the-r1-publication-contract-before-testing).

Findings: The contract required `400 VALIDATION_FAILED` and an unchanged Draft when the closing date precedes the opening date. It left the field path unspecified. The mock used `fieldErrors.closesOn`.

Rejected: Writing the field-specific assertion before the contract change was reviewed and committed. This review stopped before the tests recorded in the later R1 test entry.

Checks: Compared the official rubric, `REQUIREMENTS.md` §12, the team plan, the three requested API files, the Express scaffold, migrations, seed and test harness. Counted 13 paired exchanges in contract 02 and seven in contract 03. Both passed Classroom replay with `--strict-values` on separate fresh mock stores.

### 2026-12-06 - late entry for the 2026-12-05 C3 wording proposal (Trịnh Duy Nhân — 24127094)

Tool: Codex.

Asked for: Propose the contract change before writing R1. [Verbatim request](brief.md#2026-12-05--trịnh-duy-nhân--review-the-r1-publication-contract-before-testing).

Changed: Proposed wording for `fieldErrors.closesOn`, `fieldErrors.interviewDate` and the zero-based position quota field, together with a dated `Changes` entry. The proposal used `quota: null` because a position row must include the quota key when saving the Draft. This step produced proposed text only.

### 2026-12-06 - late entry for the 2026-12-05 checks around PR #6 (Trịnh Duy Nhân — 24127094)

Tool: Codex, GitHub CLI, Git and Classroom checker.

Asked for: Repeat the review after PR #6 merged, then rerun the check. [Verbatim requests](brief.md#2026-12-05--trịnh-duy-nhân--review-the-r1-publication-contract-before-testing).

Changed: The first check found PR #6 open and approved with green CI. The follow-up verified the merge and fast-forwarded local `pa4/docs` to `0c81a6a`. The merge introduced no changes to the contract files compared with the previously checked PR head.

Checks: The checker again passed 13/13 and 7/7 in strict mode with separate fresh mock stores. The C3 date-order field path still needed clarification. `git diff -- server/test docs/api` was empty at the merge commit.

### 2026-12-06 - late entry for the 2026-12-05 C3 contract edit and R1 preflight (Trịnh Duy Nhân — 24127094)

Tool: Codex, Git, Prettier and ESLint.

Asked for: Apply the proposed contract clarification, then retry Part 1 under the original constraints. [Verbatim requests](brief.md#2026-12-05--trịnh-duy-nhân--review-the-r1-publication-contract-before-testing).

Changed: Updated only `docs/api/02-campaigns.md`. The new paragraph specifies the three R1 field paths, `400 VALIDATION_FAILED`, empty `applicationIds` and the unchanged Draft. Added a dated `Changes` line.

Checks: Root `format:check` and `lint` passed. The diff showed only the contract paragraph and change row. On the retry, the contract edit was still uncommitted. The Windows preflight also found the Docker daemon stopped, no `DATABASE_URL` and no installed Express under `server/node_modules`. No R1 test was written or run during this preflight.

### 2026-12-06 - late entry for the 2026-12-05 C3 contract commit and push (Trịnh Duy Nhân — 24127094)

Tool: Codex and Git.

Asked for: Push the C3 clarification. Nhân explicitly authorized the contract-only commit after the initial push request. [Verbatim action request](brief.md#2026-12-05--trịnh-duy-nhân--review-the-r1-publication-contract-before-testing).

Changed: Committed only `docs/api/02-campaigns.md` in `3751d97` and pushed it to `origin/pa4/docs`.

Checks: Git reported the remote update from `0c81a6a` to `3751d97`. The local and tracking branch tips matched, the working tree was clean, and `git diff -- server/test docs/api` was empty.

### 2026-12-06 - recording the C3 contract requests and evidence (Trịnh Duy Nhân — 24127094)

Tool: Codex and Git.

Asked for: Update the brief and cumulative log for this chat, omit questions, and keep the documentation changes local. [Verbatim request](brief.md#2026-12-06--trịnh-duy-nhân--record-the-campaign-contract-requests-and-evidence).

Changed: Added the original action requests to the PA#4 brief and appended this chat's contract review, merge recheck, clarification and publication evidence to the PA#4 log.

### 2026-12-06 - final check of the merged pa4/docs before submission (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5).

Asked for: Nhân's messages after merging PR #7 and #8 into `pa4/docs`: check whether it is ready, fix what is needed, then submit (prompt in `brief.md`).

Kept: every test assertion, the contracts and the seed; Nhân's changes to the C5/C7/C11 routes (campaign lock inside the C5 and PATCH transactions) after reading their diff.

Changed:
- `ef4b041` the two S4 test files now load `test/support/setup.mjs` before `src/`, so the suite no longer needs `JWT_SECRET` in the shell (BACKEND.md §9 had 58/65 without it). Test construction only.
- `a5efe2c` Multer 2.4.0 → 2.5.0 for the high-severity advisories `npm audit` reported. 2.5.0 already adds one byte to the busboy limit, so the old `+1` in `routes/applications.mjs` was removed.
- BACKEND.md §9/§10 and SELF_ASSESSMENT_REPORT.md: the checks below; criterion 6 raised to 15 now that the secret scan and S2/S3 replay are done; total 91.

Incident: after the Multer upgrade, the S5 test "a CV of 5 MB plus one byte is refused and nothing is stored" failed (the request was accepted): our `maxCvBytes + 1` workaround and Multer 2.5.0's own `+1` stacked. Caught by the S5 test in `npm test`; fixed in the code (`a5efe2c`), the test was not touched.

Checks: fresh clone of `pa4/docs` with the marker's `.env`: `npm ci --ignore-scripts`, `format:check`, `lint`, `npm test` 65/65 (88 s). After the two commits: `npm test` 65/65 with no `JWT_SECRET` set; `npm audit` 0 vulnerabilities, no package with an install script; Classroom `contract-check.mjs` per file with reseed and restart: 112/112. The BACKEND §5 S2 history commands over all 22 branches found no `.env`, password-bearing URL or JWT key; `JWT_SECRET= npm start` stops with the message; the S3 request with `Origin: http://attacker.example` gave 200 with no CORS header. Each test file as first committed, run on the final code: 57/62, the five failures being the three logged test-construction faults (`7e8cdc1`, `c3ec38b`, `670b0b1`). `vite build` reproduced the tracked `client/dist/`. `git diff -- server/test` reviewed: only the two import lines.

## PA#5

### 2026-12-07 - protecting main and documenting the R1 authorization decision (Trịnh Duy Nhân — 24127094)

Tool: Codex, Git and GitHub CLI.

Asked for:

> Bật bảo vệ `main` theo kế hoạch, đưa bản tích hợp vào qua PR có review và CI xanh. Ghi nhận một việc Nhân thực sự tự làm bằng mục `Tool: none` hoặc `Rejected` phù hợp. Hiện AI log có PA#2–PA#4, chưa thấy mục PA#5 hay dòng `Tool: none`

Changed: Enabled and verified protection on `main`. GitHub now requires a pull request with one approving review and successful GitHub Actions jobs for `format:check`, `lint` and `server tests`. The rules apply to administrators, dismiss stale approvals, require the branch to be up to date and block force pushes and deletion. [Branch protection](https://github.com/duynhan1412/clubflow/settings/branches).

Checks: Dũng merged the PA#4 integration in PR #10 at `63c3162`. All three PR jobs had passed before the merge, and the post-merge check on `main` also passed. GitHub recorded zero reviews on PR #10, which merged before protection was enabled. [PR #10](https://github.com/duynhan1412/clubflow/pull/10) · [PR CI](https://github.com/duynhan1412/clubflow/actions/runs/47673672671) · [Main CI](https://github.com/duynhan1412/clubflow/actions/runs/47673855497).

Rejected: On 2026-12-05 Nhân withheld authorization to start the C1/C3/C4 routes until the red R1 test was committed separately. He later explicitly authorized the test-only commit. Codex executed the Git operation. [Nhân's test-first instructions](brief.md#2026-12-05--trịnh-duy-nhân--verify-the-committed-r1-test-before-implementation) · [Original PA#4 entry](#2026-12-06---late-entry-for-the-2026-12-05-branch-setup-and-r1-commit-trịnh-duy-nhân--24127094) · [Test-only commit](https://github.com/duynhan1412/clubflow/commit/943b94c).

### 2026-12-07 - PA#5 hand-in and PA#6 demo snapshot (Trịnh Duy Nhân — 24127094)

Tool: Codex, Git, GitHub Actions, Chrome, npm and PowerShell.

Asked for: [Verbatim request](brief.md#2026-12-07--trịnh-duy-nhân--prepare-the-pa5-hand-in).

Changed: Updated the PA#5 self-assessment and harness dossier and captured the Actions history in Chrome. Nhân authorized Codex to finalize the commit and prepare the local submission ZIP.

Checks: GitHub showed successful PA#4 and PA#5 workflow runs, including an R7 failure followed by a successful implementation run. The ZIP's [gate transcript](checks/gates-final.txt) records the three clean-checkout commands and their exit codes for the submitted commit.

### 2026-12-07 - reviewing PR #11 and preparing the PA#4 and PA#5 hand-in (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.5), Git, GitHub CLI and Docker.

Asked for: Nhân's messages that PR #11 was open: check it, then hand in both PA#4 and PA#5 ([prompt](brief.md#2026-12-07--tạ-đức-dũng--review-pr-11-and-submit-pa4-and-pa5)).

Kept: Nhân's HARNESS.md, PA#5 self-assessment (92) and Actions screenshot. The PA#4 ZIP stays the one built on 2026-12-06 from `63c3162`, because PR #11 replaces `SELF_ASSESSMENT_REPORT.md` with the PA#5 version.

Changed: HARNESS §6 linked `AI-LOG.md#L146`, the blank line above the 2026-11-09 repository-setup entry; now `#L147`. `checks/gates-final.txt` is regenerated on the commit with this entry, so the transcript matches the submitted tree except for the transcript itself.

Checks: every commit HARNESS.md and the PA#5 self-assessment name exists and matches its description; every `AI-LOG.md#L…` link lands on its entry (one off by one, fixed above); the PR adds to `AI-LOG.md` without changing any earlier line; `checks/ci-runs.png` shows PA#4 and PA#5 runs with the red R5–R7 test commits followed by the green `ad6c9a5`. Gate run from a fresh clone in `node:22` against PostgreSQL 17: see `checks/gates-final.txt`.

## PA#6

### 2026-12-27 - splitting PA#6, the test guard, the main-flow recording and the self-assessment (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6), Chrome, Docker, PostgreSQL 17, puppeteer-core and ffmpeg.

Asked for: Read the PA#6 requirements, split the work between both members, do Dũng's part and push it ([prompts](brief.md#2026-12-27--tạ-đức-dũng--pa6-read-the-requirements-split-the-work-and-do-dũngs-part)).

Changed: `PA6-PLAN.md` from the rubric updated on 2026-12-12 (`2cd4cc4`). `checks/test-guard.mjs` and the `check:tests` CI job (`439be98`), required in `AGENTS.md` (`ccfa36f`). `docs/pa6/SELF_ASSESSMENT_REPORT.md`. The recording is kept outside the repository.

Rejected: The assistant's first plan followed `REQUIREMENTS.md` §14, whose scoring and dates no longer apply; Dũng pointed it to the Classroom announcement. Its first demo plan was to restart the server with a later `APP_TODAY` to close applications; the rubric gives half the points for a step that needs a restart, so the demo moves the closing date in the campaign editor instead. The first recording was discarded because its captions did not match the picture.

Checks: The guard refused four synthetic commits (test and code together, a test edit without a reason, a new `.skip`, a deleted test) and accepted two valid ones. On the PA#4 history it lists six test edits without a `Test-change` line and none mixed with code. One new campaign went through F1–F11 in the browser on the real API with the current date and no restart. Direct requests also returned 403 for an Applicant on Executive data, 404 for another applicant's A03, and 409 `CAMPAIGN_LOCKED` for campaign, decision and schedule writes after confirmation. An application sent just after closing was refused and the form kept its values.

### 2026-12-27 - PA#6 slides, demo script and oral study notes (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6), PowerShell, puppeteer-core, Node test runner and PostgreSQL 17.

Asked for: Make the slides that the plan gave to Nhân, then a demo script and oral study notes for Dũng ([prompt](brief.md#2026-12-27--tạ-đức-dũng--pa6-slides-demo-script-and-oral-study-notes)).

Changed: Three slides (scope and product decisions, architecture, what does not work yet) and one on the workflow. A start script for the demo that reseeds, starts both servers with the real date, creates the demo Draft through the API and opens one Chrome profile per role. These files and the study notes stay outside the repository. In the self-assessment, W1.2 now says that `git diff 8f58251 ad6c9a5` also holds the C8/C9 schedule routes.

Rejected: Three statements in the assistant's own draft were wrong. The slides said the W1 diff held only the campaign change. The study notes named an S4 test for the confirmed-only interviewer query, but the R8 assessment test is the one that fails, and they implied that a test covers the pinned JWT algorithm.

Checks: Removed seven lines one at a time in a temporary worktree and ran the related test files. Five removals turned a test red. Two did not, so these have no test: the pinned `algorithms` option in `auth.mjs`, and the CV clean-up after a failed insert in `applications.mjs`. In the browser, the Draft was refused with an error on its empty quota and then published, the restart with `-Keep` kept it, and “+ Gán khung giờ” placed A04 at 10:00 after the interviewer's hours were extended.

### 2026-12-27 - publishing the recording and handing in PA#6 (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6) in Dũng's signed-in Chrome.

Asked for: Dũng said Nhân had agreed, and asked the assistant to upload the video, fill in the form and hand in ([prompt](brief.md#2026-12-27--tạ-đức-dũng--pa6-publish-the-recording-and-hand-in)).

Changed: The assistant uploaded the recording as an unlisted YouTube video, shared `SELF_ASSESSMENT_REPORT.pdf` from the school Drive with anyone who has the link, submitted the team form (shares 50/50, total 98) and turned in the slides, recording and self-assessment on Classroom at 21:08. Dũng authorized these steps; they are not a `Tool: none` task.

Checks: The video and the PDF opened without signing in, and the downloaded PDF was identical to the local file. Every form answer was compared with the self-assessment before submission. After a reload, Classroom showed “Turned in” with the three files.

### 2026-12-29 - redesigning the interface (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6), headless Chromium, axe-core.

Asked for: Research UI skills and comparable products, choose the style with the best UX and apply it ([prompt](brief.md#2026-12-29--tạ-đức-dũng--pa6-redesign-the-interface)).

Changed: The assistant read three sets of UI guidance (a local `beautiful-ui` skill, Anthropic's `frontend-design`, Vercel's Web Interface Guidelines), a comparison of Ashby, Greenhouse and Lever, and Linear's account of its redesign. The Executive now works in a sidebar that lists the campaign's five steps with their real status, and the overview states the next action (`client/src/campaignProgress.js`). Applicants see a four-step progress line on each application. Three separate style sheets now share one set of tokens, buttons, fields and messages. The schedule shows each interview as a compact row with the confirmation conditions beside it; editors keep Save on screen; Shortlist and Reject stay visible beside the application. The public page has its Apply button at the top and one per position. These changes include Nhân's C1, C3, C4 and C8/C9 screens. No API, contract, server or test file changed.

Rejected: The first render still cut off “Xem chi tiết” beside an open application, let text show through under the decision panel, and squeezed the quota error into four lines. While fixing these, the assistant removed a null check in `campaignProgress.js` and every Executive page crashed; the browser run of the demo flow caught it.

Checks: On the production build and a freshly seeded database, the 18-step demo flow passed in a browser, from a refused publication to the published results and both notifications. Fourteen pages had no horizontal overflow at 360, 768 and 1280 px and no axe WCAG A/AA violation at 360 and 1280 px. At 360 px no control was under 44 px and no text under 16 px. `format:check` and `lint` passed. The server tests were not run locally because no server file changed.

### 2026-12-29 - checking the colours and adding a dark theme (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6), headless Chromium, axe-core.

Asked for: Dũng asked whether the colours were the best choice and where the light and dark modes were ([prompt](brief.md#2026-12-29--tạ-đức-dũng--pa6-colours-and-dark-theme)).

Changed: The redesign had no dark theme, so the assistant added one with its own palette and a button in the header. The first visit follows the system setting and the choice is saved in `localStorage`. Colours that were written directly in the style sheets became tokens. The light palette was kept after its contrast was measured.

Checks: Measured text contrast in the light palette was at least 5.75:1. On the production build, the 18-step demo flow passed in the dark theme, and axe found no WCAG A/AA violation on 14 pages at 360 and 1280 px in either theme. The system default, the button, the keyboard and the saved choice after a reload were each tried in the browser.

### 2026-12-29 - fixing small interface defects (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6), headless Chromium, axe-core.

Asked for: Dũng saw that the dropdown arrows touched the border, and asked for a pass over similar small defects and for GitHub skills that help with them ([prompt](brief.md#2026-12-29--tạ-đức-dũng--pa6-small-interface-defects)).

Changed: The assistant read three public skills without installing them: `jakubkrehel/make-interfaces-feel-better`, `aictrl-dev/skills` (`ui-polish`) and the polish guide of `pbakaus/impeccable`. Following their advice to measure first, it wrote a throwaway script, kept outside the repository, that looks for cut text, misaligned rows, clipped focus rings, crowded controls and layout jumps. Fixed: dropdown arrows, checkbox and radio colours in the dark theme, the file button, status badges that sat below their sentence, separators left at line ends, single words on a last line, names squeezed beside an open application, a cut sort label, the save bar's inset and its height on phones, and page jumps while loading. The new-campaign page no longer shows another campaign's steps.

Rejected: The assistant's earlier axe run had covered the results page only while it was locked. With results open, axe reported regions with the same name on that page, so the fix also covers the interviewer page, which has the same structure.

Checks: On the production build, the 18-step demo flow passed again in the light and dark themes. axe found no WCAG A/AA violation on 16 pages at 360 and 1280 px in both themes, now including confirmed schedules and published results. No page overflowed at 360, 768 or 1280 px. On phones, two text inputs hold a value longer than the field and scroll as usual.

### 2026-12-29 - listing Drafts on the Executive home (Tạ Đức Dũng — 24127347)

Tool: Claude Code (Claude Opus 5.6), Node test runner, PostgreSQL 17, the Classroom contract checker, headless Chromium.

Asked for: While rehearsing, Dũng could not reach the saved Draft from the interface and asked what to do if the examiner noticed. He then reported that Nhân agreed to the contract change and asked for the fix ([prompts](brief.md#2026-12-29--tạ-đức-dũng--pa6-reopen-a-draft-from-the-home-page)).

Changed: `GET /api/executive/campaigns` returns a summary of every campaign, Drafts first, to Executives only. The contract was committed first, then two failing tests (404 instead of 200), then the server, mock and client. The Executive home lists the campaigns other than the current one with their status. This closes a limitation that the handed-in slides and self-assessment still name.

Rejected: Adding Drafts to the public `GET /api/campaigns`, because anyone can call it. The S4 test checks that it still hides them.

Checks: The two new tests and 17 related campaign, ownership and error-shape tests passed. `02-campaigns.md` matched 14/14 examples on Express and on the mock. In a browser, the Draft opened from the home page starting at another campaign, the 18-step demo flow passed on the production build, and axe found no violation on the home page in either theme.
