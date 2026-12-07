# Self-assessment — ClubFlow PA#5

Submitted by

- 24127094 — Trịnh Duy Nhân
- 24127347 — Tạ Đức Dũng

Total claimed — **92 / 100**

| Criterion                               |     Max | Claimed | Evidence                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------------- | ------: | ------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. The rules file and how it changed    |      15 |      14 | The rules changed from the PA#2 static prototype to the PA#3 mock and the PA#4 Express API. The timeline traces the exact demo-account header and preservation of earlier log entries to recorded incidents. [Rules](AGENTS.md) · [Timeline](HARNESS.md#4-rules-file-timeline)                                                                                                           |
| 2. Gates that run and can fail          |      25 |      23 | The archive includes the transcript for the three documented commands on `final`. CI runs those commands on pushes and pull requests. The dossier names a failure and recovery for each gate, and the screenshot shows the PA#4 and PA#5 runs. CI started in PA#4. [Gate history](HARNESS.md#2-gates) · [Gate output](checks/gates-final.txt) · [Actions screenshot](checks/ci-runs.png) |
| 3. Self-review: what the harness caught |      25 |      25 | Four incidents across PA#3 and PA#4 identify the assistant output, the check that found it, the fix and the applicable rule. The legacy demo-account headers broke checker sign-in, earlier prompts changed during a log rewrite, ESLint rejected dead code, and HTTP tests exposed oversized IDs. [Incident table](HARNESS.md#5-self-review)                                            |
| 4. AI-LOG.md for the whole project      |      20 |      18 | The cumulative log covers PA#2 through PA#5, with entries for both members, recorded requests, checks and a dated correction to restore five historical prompts. A full comparison with previously submitted ZIPs remains open. [AI log](AI-LOG.md) · [Correction](AI-LOG.md#L1037)                                                                                                      |
| 5. Human gates                          |      10 |       8 | The dossier names who held authority or acted and points to the deployment and product controls. The R1 refusal records what Nhân kept under human authorization and why. The PA#5 log records protection on `main` and the PA#4 history scan. Some operations lack an independently recorded human operator. [Human gates](HARNESS.md#6-human-gates) · [PA#5 log](AI-LOG.md#pa5)        |
| 6. Commit history of the harness        |       5 |       4 | Git history records rules and log revisions through successive milestones and separate red-test commits. The initial formatter, linter and CI share a commit. [Rules timeline](HARNESS.md#4-rules-file-timeline) · [Gate commits](HARNESS.md#2-gates)                                                                                                                                    |
| **Total**                               | **100** |  **92** | **24127094-24127347_92.zip**                                                                                                                                                                                                                                                                                                                                                             |

## What we did not manage

- CI began during PA#4. The screenshot covers PA#4 and PA#5, and the earlier milestones have no comparable Actions history.
- We compared historical log entries against repository snapshots where available. A separate comparison with every ZIP previously handed in through Classroom remains open. The dated correction records the five PA#2 prompt lines that were restored. [Log correction](AI-LOG.md#L1037)
- GitHub records zero reviews for the PA#4 integration PR, which merged before branch protection was enabled. The human-gate evidence includes an explicit authorization refusal in the AI log. Independent operation by a team member was not recorded for every human gate. [Human gates](HARNESS.md#6-human-gates)

## What we would do differently

Set up the documented sign-in smoke test when the first API becomes runnable, then keep the workflow running from that milestone onward. [Harness proposal](HARNESS.md#7-what-we-would-change)
