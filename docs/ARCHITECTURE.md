# ClubFlow PA#4 architecture

Status as of 2026-12-03. This is the proposed Express backend architecture. The existing React app and PA#3 mock remain the available implementation.

```mermaid
flowchart LR
    browser["React client"]
    proxy["Same-origin static host or Vite proxy"]
    express["Express API"]
    postgres["PostgreSQL 17"]
    uploads["Private CV directory"]
    migration["Migration and seed commands"]

    browser -->|"Relative /api requests"| proxy
    proxy --> express
    express -->|"Parameterized queries via pg"| postgres
    express -->|"Authorized CV access"| uploads
    migration --> postgres
    migration -->|"Demo PDFs"| uploads
```

## Module boundaries

| Proposed location                       | Responsibility                                                                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `server/src/config/`                    | Read and validate environment variables at startup. Use one campaign-local clock for application, publication and confirmation rules. |
| `server/src/routes/`                    | Register contract routes under `/api`. Validate input at the HTTP boundary and return role-specific response shapes.                  |
| `server/src/middleware/`                | Verify JWT signatures and expiry, check roles, apply multipart limits and map errors into the shared API envelope.                    |
| `server/src/services/`                  | Coordinate campaign, application, scheduling, assessment and result operations and define transaction boundaries.                     |
| `server/src/db/`                        | Own the `pg` pool and parameterized queries. Resolve requested sort fields through a server-owned allow-list.                         |
| `server/migrations/` and `server/test/` | Version the schema and run real HTTP tests against an empty database. Test data is distinct from the classroom demo seed.             |

See the [API contract](api/README.md) for routes and response shapes, the [database design](DATABASE.md) for persistence, and the [backend guide](../BACKEND.md) for marking and run instructions.

## Access boundaries

- A signed JWT carries account identity and role and expires within 24 hours. Sign-in uses the same refusal for an unknown email and an incorrect password.
- Applicants read only their own applications, confirmed interview assignments and published results. Interviewers read only their own confirmed assignments and the CVs attached to those assignments. Screening notes appear only in the permitted Executive detail view.
- Multer caps PDF size and the API checks the file signature before persistence. The private file path comes from server-generated metadata, and downloads pass through the same application and assignment authorization as C10.

## Transaction boundaries

| Operation                                                | Proposed behavior                                                                                                                                                                                           |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publish or update an intake                              | Serialize writes that affect Published intake windows. Check overlapping inclusive date ranges and the publication gate in the same transaction as the write.                                               |
| Save campaign, setup, application, screening or schedule | Take the campaign row lock before checking confirmation state. Apply changes atomically and refresh draft validity against the current data.                                                                |
| Submit application and CV                                | Validate all input, then create the application, selected slots and CV metadata together. Stage the file, link the finished path before committing and clean up the staged or final file on a failed write. |
| Confirm schedule                                         | Take the same campaign row lock, recompute all blockers and write `confirmed_at` only after the gates pass.                                                                                                 |
| Submit assessment                                        | Verify the caller's confirmed assignment and insert one assessment. A unique key protects against simultaneous duplicate submissions.                                                                       |
| Record or publish results                                | Serialize result writes within the campaign. Update publication timestamps and insert notifications in the same transaction.                                                                                |

Draft assignment validity comes from the current application, configuration and other assignments. An overlap can persist in a Draft and is exposed on both affected rows. The scheduler iterates shortlisted application IDs, start times, interviewer IDs and room IDs in the contract order. Candidate availability slots remain separate from the appointment intervals.

## Replay and deployment

The React app uses relative `/api` calls; the static host or Vite proxy forwards them to Express. Same-origin mode needs no CORS middleware. Before each contract file or backend check, the marking workflow restores the demo seed and restarts Express. A normal server restart uses existing records and uploads. This distinction lets the marker verify both deterministic replay and persistence.
