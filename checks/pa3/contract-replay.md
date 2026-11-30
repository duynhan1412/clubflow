Local replay of every documented API example against a fresh normal-mode mock (`node mock/server.mjs`, MOCK_DATE 2026-11-06)
Run: 2026-11-30 by Tạ Đức Dũng with Claude Code. This is NOT the official Classroom contract-check.mjs, which was not available on this machine.
Method: files 01–08 in order on one mock instance; each `{{token:<alias>}}` replaced by a token from POST /api/session using the seed account for that alias (FRONTEND.md Demo accounts); `sh` curl examples sent as multipart with a generated 209-byte PDF for `cv=@cv.pdf`. Compared: HTTP status, Content-Type, Content-Disposition when documented, and the set of JSON field names (first array element).

| File | Pairs | Matched | Mismatches |
| --- | ---: | ---: | --- |
| 01-session.md | 6 | 6 | none |
| 02-campaigns.md | 10 | 10 | none |
| 03-interview-setup.md | 6 | 6 | none |
| 04-applications.md | 16 | 16 | none |
| 05-schedules.md | 24 | 24 | none |
| 06-interviews.md | 11 | 11 | none |
| 07-results.md | 9 | 9 | none |
| 08-notifications.md | 3 | 3 | none |

Total: 85/85 exchanges matched.
Value differences (reported as notes by the official checker in default mode): none in 01, 02, 03, 04, 06, 07, 08 apart from timestamps and tokens; 05 differs only in error message strings and Unassigned/Conflict reason wording.
