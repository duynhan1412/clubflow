# PA#6 plan — final demo, workflow evidence and oral

Written on 2026-12-27 from the rubric updated on 2026-12-12 (`PA6-rubric-final-demo-and-oral.pdf` on Classroom). It replaces REQUIREMENTS.md §14: the build 40 / explanation 60 scoring and the 2026-12-08 date no longer apply.

- Hand-in: **2026-12-27 22:00**, by one member: slides PDF (3 slides, a 4th on the workflow is optional), main-flow recording (at most 4 minutes), `SELF_ASSESSMENT_REPORT.pdf`, and the Google Form (one response per team).
- Slot: **2026-12-29, expected 14:15**, online, examiner MSc. Nguyễn Lê Hoàng Dũng. Join by 14:00. The Meet link is still "to be added" in the schedule sheet.
- Team mark = build (60) + LLM workflow (40). Own mark = team mark × min(1.2, n × share / 100, cap of the oral level).
- The build may improve until the slot. The demoed commit must be pushed, with a clean `git status`.

## Split

|                   | Trịnh Duy Nhân (24127094)                                                     | Tạ Đức Dũng (24127347)                                                                   |
| ----------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Features to show  | F1, F3, F4, F8, F9 (27 points)                                                | F2, F5, F6, F7, F10, F11 (33 points)                                                     |
| Tonight           | Slides PDF; check the self-assessment rows and both shares before 21:30       | Main-flow recording; self-assessment PDF; Google Form and Classroom hand-in              |
| Workflow evidence | W1 (the C1/C3/C4 change below), W3 (rules file)                               | W2 (checks; add the missing test guard for W2.3), W4 (log and human gates)               |
| Own commits       | Campaigns, interview setup, schedule, migrations, seed, format and lint CI    | Sign-in, applications, CVs, review, interviews, results, test harness, server test CI    |
| Read before 12-29 | `applications.mjs`, `review.mjs`, `interviews.mjs`, `results.mjs`, `auth.mjs` | `scheduling.mjs`, `schedules.mjs`, `campaigns.mjs`, `migrations/`, `features/schedules/` |

Slides (English), drafted by Dũng's assistant on 2026-12-27 at Dũng's request, for Nhân to check: (1) scope F1–F11 and the product decisions we relied on; (2) one architecture diagram: React, `/api` proxy, Express, PostgreSQL, CV folder, JWT sign-in and roles; (3) what does not work yet.

## W1: the change we present

Campaign API C1/C3/C4 with R1: [brief](brief.md) entry "Verify the committed R1 test before implementation" (2026-12-05) → red tests `943b94c` and `d6007d4` → tests-only commit `8f58251` before the code → `ad6c9a5`, so `git diff 8f58251 ad6c9a5` is the assistant's work → [red run](https://github.com/duynhan1412/clubflow/actions/runs/47605172396) and [green run](https://github.com/duynhan1412/clubflow/actions/runs/47605821983) → AI-LOG entries of 2026-12-05/06.

## Demo order (5 minutes)

One new campaign goes from publication to results, without restarting the server: publish → apply twice as studentA → shortlist both → move the closing date to yesterday → generate, create and resolve the 09:00 conflict → confirm → interviewer assessment → Pass/Fail and publish → applicant result and notification.

## Open before the slot

- Nhân: after confirmation, the schedule page still shows the last condition (“Không còn điều kiện chặn”) as a warning, because `canConfirm` is false for a confirmed schedule (`GateList` in `client/features/schedules/index.jsx`).
- Nhân: read `docs/pa6/SELF_ASSESSMENT_REPORT.md` and agree with the 50/50 shares before the hand-in.
- Neither member has a `Tool: none` entry in AI-LOG.md (W4.3). Each writes one only for work really done without an assistant.
- Rehearse once from a cold start in a Meet call, sharing the entire screen. Both laptops hold the demoed commit.
