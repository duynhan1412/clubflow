# Self-assessment — PA#6 — 24127094-24127347

Team total we claim: **98 / 100** (build 60 + workflow 38)

## 1. Who did what

| Student ID | Full name      | Share (%) | What this member did (commits, files, log entries)                                                                                                                                                                                                                                                                                                                                   |
| ---------- | -------------- | --------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 24127094   | Trịnh Duy Nhân |        50 | F1, F3, F4, F8, F9 end to end. Screens `client/features/` (`5a52826`, `8186b79`); contracts and mock (`823702e`, `080af22`, `977bf11`); schema and seed (`9cb313b`); R1, R5–R7 and S3 tests (`943b94c`, `a2f5c3b`, `4315f70`) and server code (`ad6c9a5`). Format and lint CI (`472a902`), project rules (`5a84eeb`), branch protection. AI-LOG entries under his name in PA#3–PA#5. |
| 24127347   | Tạ Đức Dũng    |        50 | F2, F5, F6, F7, F10, F11 end to end. Screens and app shell `client/src/` (`a5fe6a4`); Express skeleton, JWT and roles (`606415f`, `85815b3`); R2–R4, R8, S1, S2, S4, S5 tests and code (`d170abd`, `cc8b2d5`, `bfc06e5`); HTTP test harness and server test CI (`e9c263e`, `b46f9eb`); test guard (`439be98`). AI-LOG entries under his name in PA#2–PA#6.                           |

Total: 100. Every member has read this file and agrees with it.

## 2. The final build — 60

| #   | Feature                       |    Max | Points |
| --- | ----------------------------- | -----: | -----: |
| F1  | Published campaign page       |      3 |      3 |
| F2  | Sign-in and roles             |      6 |      6 |
| F3  | Create and publish a campaign |      6 |      6 |
| F4  | Interview setup               |      4 |      4 |
| F5  | Apply                         |      7 |      7 |
| F6  | My applications               |      4 |      4 |
| F7  | Application review            |      7 |      7 |
| F8  | Draft schedule                |      8 |      8 |
| F9  | Confirm the schedule          |      6 |      6 |
| F10 | Interviews and assessments    |      5 |      5 |
| F11 | Results                       |      4 |      4 |
|     | **Build total**               | **60** | **60** |

On 2026-12-27 one new campaign went from F1 to F11 through the real API and PostgreSQL, without restarting the server. The recording shows that run.

## 3. Our LLM workflow — 40

### W1. One real change, through the whole workflow — 16

The change we present: **the campaign API (C1, C3, C4) with rule R1**, by Trịnh Duy Nhân, implemented in `ad6c9a5`.

| #    | What we show                                          | Max | Points | Where                                                                                                                                                                                 |
| ---- | ----------------------------------------------------- | --: | -----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W1.1 | The brief: goal, constraints, how we knew it was done |   4 |      4 | `brief.md`, 2026-12-05, “Verify the committed R1 test before implementation”: goal per endpoint, stop if a test, contract or seed must change, checks to run                          |
| W1.2 | The commit before the handoff                         |   2 |      2 | Red tests `943b94c` and `d6007d4`; `8f58251` is the last commit before the code, so `git diff 8f58251 ad6c9a5` holds only server code (this change plus the C8/C9 schedule routes)    |
| W1.3 | The check after the change and its result             |   4 |      4 | CI red on [`4315f70`](https://github.com/duynhan1412/clubflow/actions/runs/47605172396), green 65/65 on [`ad6c9a5`](https://github.com/duynhan1412/clubflow/actions/runs/47605821983) |
| W1.4 | What we changed or rejected, and why                  |   4 |      4 | Its first version accepted campaign IDs over 255 bytes (201 instead of 400). We added the tests in `d6007d4` and required the limit, which is in `ad6c9a5`                            |
| W1.5 | The `AI-LOG.md` entry, matching the commits           |   2 |      2 | PA#4 entries “Express C1/C3/C4 implementation” and “C3 ID tests and implementation”                                                                                                   |

### W2. Checks that catch the assistant — 12

| #    | What we show                                           | Max | Points | Where                                                                                                                                                                                                                            |
| ---- | ------------------------------------------------------ | --: | -----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W2.1 | The test run of the commit we demo                     |   4 |      4 | The [Actions run](https://github.com/duynhan1412/clubflow/actions) of the demoed commit: format, lint, test guard and 65 server tests                                                                                            |
| W2.2 | A check went red because of the assistant, and the fix |   4 |      4 | The S5 test failed after the Multer 2.5.0 upgrade: a CV of 5 MB plus one byte was accepted. Fixed in the code in `a5efe2c`, the test was not touched. AI-LOG 2026-12-06, “final check”                                           |
| W2.3 | How we stop the assistant editing the tests            |   4 |      4 | `checks/test-guard.mjs`, CI job `check:tests` (`439be98`): fails if a commit changes an existing test together with code or without a reason, or adds `.skip`. Before 2026-12-27 this was a rule with a manual `git diff` review |

### W3. Our instructions to the assistant — 6

| #    | What we show                                    | Max | Points | Where                                                                                                           |
| ---- | ----------------------------------------------- | --: | -----: | --------------------------------------------------------------------------------------------------------------- |
| W3.1 | Our instructions file, specific to this project |   2 |      2 | `AGENTS.md`: stack, ports, R1–R8, S1–S5, never-list                                                             |
| W3.2 | A change to that file after an incident         |   2 |      2 | `5a84eeb`: exact demo-account header, after the `Alias` column stopped the PA#3 checker from signing in         |
| W3.3 | One line that prevented a later mistake         |   2 |      2 | The same line: `BACKEND.md` §3 follows it, and the PA#4 checker signed in and passed 112/112 (`BACKEND.md` §10) |

### W4. Decisions we kept for ourselves — 6

| #    | What we show                                       | Max | Points | Where                                                                                                                                   |
| ---- | -------------------------------------------------- | --: | -----: | --------------------------------------------------------------------------------------------------------------------------------------- |
| W4.1 | Real _Changed / Rejected_ lines, matching commits  |   2 |      2 | AI-LOG 2026-12-05: `eslint-disable` rejected in the error handler (`606415f`)                                                           |
| W4.2 | One human gate, and who approved it                |   2 |      2 | Nhân held back the C1/C3/C4 code until the red R1 test was committed (`943b94c`); `main` needs a review and green CI. AI-LOG 2026-12-07 |
| W4.3 | One task not given to the assistant (`Tool: none`) |   2 |      0 | `AI-LOG.md` has no such entry                                                                                                           |

| Part                   |     Max | Points |
| ---------------------- | ------: | -----: |
| Build total            |      60 |     60 |
| Workflow total (W1–W4) |      40 |     38 |
| **Team total**         | **100** | **98** |

## 4. What does not work yet

- There is no “close applications” button. The Executive closes a campaign by moving its closing date to an earlier day.
- The Executive home lists only the current published campaign. A saved draft is reached again by its URL.
- Conflict and Unassigned reasons from the server are in English, while the screens are in Vietnamese.
- Two race cases from our campaign audit were not rerun on the final server: a form opened before the interview slots change, and an application sent while the opening date is edited (`BACKEND.md` §9).
- We have no links to the original product-owner posts for the decisions recorded in `docs/api/README.md`.
