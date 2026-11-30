# Executive schedule UI — C8 and C9

`SchedulePage` is the Nhân-owned schedule screen. It uses only documented reads and writes:

- `GET /api/executive/campaigns/:campaignId` for campaign status, close date and applicant availability slots.
- `GET /api/executive/campaigns/:campaignId/interview-setup` for the saved C4 configuration and catalogues.
- `GET`, `PUT`, `POST .../generate`, `GET .../export` and `POST .../confirm` from `docs/api/05-schedules.md`.

Mount it at `/executive/campaigns/:campaignId/schedule`, passing the shared API client and route ID:

```jsx
<SchedulePage api={api} campaignId={campaignId} />
```

The component accepts the same `api(path, options)` or `api.request(path, options)` shape as `client/features/campaigns/index.jsx`. Its export action requests `{ method: 'GET', responseType: 'blob' }`; the shared client needs to return a `Response`, `Blob`, or string for this option so the schedule CSV stays inside the authenticated client.

`InterviewSetupPage` now links to the schedule route through `campaignUiRoutes.schedule`. The C1/C3 editor can use that same exported route helper for its existing `schedulePath` prop.

The current workspace has no Vite entry point, router, package manifest, shared API client or shared loading/error components under `client/`. Route mounting, API-client export support and end-to-end flow verification are therefore pending Dũng's shared foundation. The schedule feature and C4 link are ready for that integration; no contract, mock, router or shared-style files were changed here.
