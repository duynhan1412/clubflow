# Self-assessment — ClubFlow PA#4

Submitted by

- 24127094 — Trịnh Duy Nhân
- 24127347 — Tạ Đức Dũng

Total we claim in this draft — **11 / 100**

Snapshot on 2026-12-03, based on the `codex/pa4-ci` checkout at `4ccc772` and this documentation update. Re-score the final submission from a clean copy and use its claimed total in `24127094-24127347_<total>.zip`. The criteria below follow the official PA#4 rubric.

| Criterion                         |     Max | We claim | Evidence                                                                                                                                                                                                                                                 |
| --------------------------------- | ------: | -------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. The contract, served           |      15 |        0 | [API index](docs/api/README.md) lists the PA#3 contract. The [applications contract](docs/api/04-applications.md) still uses the mock date header and the PA#3 duplicate behavior. Express replay and validation are pending.                            |
| 2. The rules R1–R8                |      15 |        0 | [Rule summary](REQUIREMENTS.md#server-rules-r1-r8) and [ownership plan](PA4-PA5-PLAN.md#3-ownership) define the work. There is no PA#4 implementation or direct API evidence yet.                                                                        |
| 3. The whole flow on the real API |      10 |        0 | The [frontend guide](FRONTEND.md) describes the PA#3 mock setup. The build has yet to be verified against Express, across restarts and with a changed JWT secret.                                                                                        |
| 4. Structure, database and seed   |       5 |        0 | The [plan](PA4-PA5-PLAN.md#3-ownership) assigns PostgreSQL migrations and seed. The checkout has no `server/`, PostgreSQL schema or repeatable PA#4 seed.                                                                                                |
| 5. Sign-in, JWT and roles         |      10 |        0 | The [session contract](docs/api/01-session.md) describes the PA#3 session. Hashed credentials, JWT verification, expiry and role enforcement on Express are pending.                                                                                     |
| 6. The five security flaws S1–S5  |      15 |        0 | [Security checks](REQUIREMENTS.md#security-checks-s1-s5) define the expected behavior. No PA#4 server or HTTP evidence exists for those checks.                                                                                                          |
| 7. Tests                          |      10 |        0 | The [CI workflow](.github/workflows/ci.yml) currently runs formatting and lint. There is no `server/test/` or offline HTTP suite for R1–R8 and S1–S5.                                                                                                    |
| 8. The brief and the rules file   |       5 |        3 | [Rules file](AGENTS.md) records the server stack, check commands, contract and test order, and prohibited practices. [Prompt history](brief.md) records actual planning and CI requests. The PA#4 implementation brief with the full handoff is pending. |
| 9. AI-LOG.md                      |      10 |        6 | [PA#4 entries](AI-LOG.md#pa4) identify tools, requests and checks. They record a rejected initial plan and checker/CI findings. The milestone still needs implementation entries and evidence of reviewing test diffs after assistant changes.           |
| 10. Commit history                |       5 |        2 | `f1d8f9f`, `472a902`, `4c6f0b9` and `4ccc772` record planning, CI setup, formatting and lint fixes separately. PA#4 contract-change and red-test commits before backend implementation are still pending.                                                |
| **Total**                         | **100** |   **11** | Provisional score for this checkout.                                                                                                                                                                                                                     |

## What we did not manage

The Express server, migrations and seed, JWT sign-in, direct API rule and security checks, and HTTP tests are pending. The PA#4 contract examples still need independent replay from a fresh seed. `BACKEND.md` and the offline C1–C11 walk against a fresh client build need to be completed. The formatting and lint checks passed locally on this branch. The PA#3 mock replay provides evidence for PA#3.

## What we would do differently

Update the examples for fresh-seed execution before building routes. Record the first meaningful failing HTTP test for each rule, and link the failing and passing commits as each slice lands.
