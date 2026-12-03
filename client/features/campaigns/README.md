# Campaign screens (C1, C3, C4)

This feature module provides `CampaignLandingPage`, `CampaignEditorPage`, and
`InterviewSetupPage`. It intentionally does not create an app shell or router:
the shared React/Vite scaffold, router, styles, and API client belong to the
other frontend contributor.

## Route handoff

| Screen          | Suggested route                                    | Component props                                                                                                      |
| --------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Public campaign | `/` or `/campaigns/:campaignId`                    | `api`, optional `campaignId`, optional `isSignedIn`, optional `applyPathForCampaign`                                 |
| New campaign    | `/executive/campaigns/new`                         | `api`, optional `onNavigate`, `getCampaignPath`, `getInterviewSetupPath`, `reviewPath`, `schedulePath`               |
| Edit campaign   | `/executive/campaigns/:campaignId`                 | `api`, `campaignId`, optional `onNavigate`, `getCampaignPath`, `getInterviewSetupPath`, `reviewPath`, `schedulePath` |
| Interview setup | `/executive/campaigns/:campaignId/interview-setup` | `api`, `campaignId`, optional `initialInterviewDate`, `campaignPath`                                                 |

`campaignUiRoutes` exports route builders. Supply a path prop only when that
destination is registered in the host router; missing review, schedule,
campaign, and interview-setup paths are displayed as non-links. C3 calls
`getInterviewSetupPath(campaignId, interviewDate)` so the host can forward the
form's current date in the setup route; `campaignUiRoutes.interviewSetup` adds
that query parameter. Pass the parsed value as C4's `initialInterviewDate`.
That date is shown ahead of the previously saved date and is persisted only
when the complete interview configuration is saved. The host router must
protect Executive routes through C2. Mount these screens inside a React Router
data router (`createBrowserRouter` and `RouterProvider`), because the unsaved
changes prompt uses `useBlocker`; leaving the browser page also uses the native
before-unload prompt. The public Apply link returns to the campaign application
path after sign-in when `isSignedIn` is false. Pass the shared session state and
C5 application route builder for signed-in applicants.

## Shared API client contract

Pass either a function `(path, options) => Promise<json>` or an object exposing
`request(path, options)`. Options are `{ method, body }`; `body` is a JavaScript
object for JSON requests. The module also accepts clients exposing `get`,
`post`, `patch`, and `put` methods. The shared client remains responsible for
JSON encoding, relative `/api` requests, Executive Bearer tokens, and throwing
errors that preserve the shared `{ error: { code, message, fieldErrors,
applicationIds } }` envelope.

The screens call only these documented paths:

- `GET /api/campaigns`
- `GET /api/campaigns/:campaignId`
- `POST /api/executive/campaigns`
- `GET /api/executive/campaigns/:campaignId`
- `PATCH /api/executive/campaigns/:campaignId`
- `POST /api/executive/campaigns/:campaignId/publish`
- `GET /api/executive/campaigns/:campaignId/interview-setup`
- `PUT /api/executive/campaigns/:campaignId/interview-setup`
- `GET /api/executive/campaigns/:campaignId/schedule`

The campaign editor and interview setup screen use the documented schedule
read to detect a `Confirmed` schedule. That response locks editing, add/remove,
save, and publish controls. Campaign publication status is not used as a proxy
for schedule confirmation.
