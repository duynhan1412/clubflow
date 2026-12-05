# ClubFlow PA#4 database design

Status as of 2026-12-03. The PA#4 PostgreSQL 17 design has 17 business tables plus `schema_migrations`. The migrations and demo seed are available. The API data access layer is pending. [The API contract](api/README.md) defines the external response shapes and [the backend guide](../BACKEND.md) describes verification.

## Entity relationships

Each section starts with the original relationship diagram and follows it with the ERD for the proposed schema. Each ERD relationship label lists the foreign-key columns on the child table. A plus sign joins columns in one composite foreign key. The original application diagram shows a separate `application_cvs` table. The proposed schema stores the CV metadata on `applications`. `schema_migrations` stands alone and has no foreign keys.

ERD attributes use `PK` for primary keys, `FK` for foreign-key columns and `UK` for single-column unique keys. The schema reference lists composite unique constraints and other checks.

### Campaigns and interview setup

#### ER — original relationship diagram

```mermaid
erDiagram
    direction LR
    campaigns ||--o{ departments : contains
    departments ||--o{ positions : contains
    campaigns ||--o{ campaign_slots : provides
    campaigns ||--o{ campaign_rooms : selects
    rooms ||--o{ campaign_rooms : appears_in
    rooms ||--o{ room_availability : has
    positions ||--o{ interviewer_qualifications : accepts
    accounts ||--o{ interviewer_qualifications : has
    campaigns ||--o{ interviewer_availability : scopes
    accounts ||--o{ interviewer_availability : provides
```

#### ERD — tables and foreign keys

```mermaid
erDiagram
    direction LR
    campaigns ||--o{ departments : campaign_id
    departments ||..o{ positions : "campaign_id + department_id"
    campaigns ||--o{ campaign_slots : campaign_id
    campaigns ||--o{ campaign_rooms : campaign_id
    rooms ||--o{ campaign_rooms : room_id
    rooms ||--o{ room_availability : room_id
    positions ||--o{ interviewer_qualifications : "campaign_id + position_id"
    accounts ||--o{ interviewer_qualifications : interviewer_id
    campaigns ||--o{ interviewer_availability : campaign_id
    accounts ||--o{ interviewer_availability : interviewer_id

    accounts {
        text id PK
        text email UK
        text name
        text role
        text password_hash
    }

    campaigns {
        text id PK
        text name
        text host_club
        text description
        text instructions
        text status
        date opens_on "Nullable"
        date closes_on "Nullable"
        date interview_date "Nullable"
        time(0) window_start "Nullable"
        time(0) window_end "Nullable"
        smallint duration_minutes
    }

    departments {
        text campaign_id PK, FK
        text id PK
        text name
        integer ordinal
    }

    positions {
        text campaign_id PK, FK
        text id PK
        text department_id FK
        text title
        text description
        text requirements
        integer quota "Nullable"
        integer ordinal
    }

    campaign_slots {
        text campaign_id PK, FK
        text id PK
        time(0) starts_at
        time(0) ends_at
        integer ordinal
    }

    rooms {
        text id PK
        text name
    }

    room_availability {
        text room_id PK, FK
        time(0) starts_at PK
        time(0) ends_at PK
    }

    campaign_rooms {
        text campaign_id PK, FK
        text room_id PK, FK
    }

    interviewer_qualifications {
        text campaign_id PK, FK
        text interviewer_id PK, FK
        text position_id PK, FK
    }

    interviewer_availability {
        text campaign_id PK, FK
        text interviewer_id PK, FK
        time(0) starts_at PK
        time(0) ends_at PK
    }
```

### Applications, schedules and results

#### ER — original relationship diagram

```mermaid
erDiagram
    direction LR
    accounts ||--o{ applications : submits
    positions ||--o{ applications : receives
    applications ||--o{ application_slots : selects
    campaign_slots ||--o{ application_slots : appears_in
    applications ||--o| application_cvs : attaches
    campaigns ||--o| schedules : has
    schedules ||--o{ schedule_assignments : contains
    applications ||--o| schedule_assignments : receives
    accounts o|..o{ schedule_assignments : interviews
    rooms o|..o{ schedule_assignments : hosts
    schedule_assignments ||--o| assessments : receives
    applications ||--o| application_results : receives
    application_results ||--o| notifications : creates
```

#### ERD — tables and foreign keys

Tables already defined in the first ERD show only the referenced primary-key columns here.

```mermaid
erDiagram
    direction LR
    accounts ||..o{ applications : applicant_id
    positions ||..o{ applications : "campaign_id + position_id"
    applications ||--o{ application_slots : "campaign_id + application_id"
    campaign_slots ||..o{ application_slots : "campaign_id + slot_id"
    campaigns ||--o| schedules : campaign_id
    schedules ||..o{ schedule_assignments : campaign_id
    applications ||--o| schedule_assignments : "campaign_id + application_id"
    accounts o|..o{ schedule_assignments : interviewer_id
    rooms o|..o{ schedule_assignments : room_id
    schedule_assignments ||--o| assessments : "application_id + interviewer_id"
    applications ||--o| application_results : application_id
    application_results ||..o| notifications : application_id

    accounts {
        text id PK
    }

    positions {
        text campaign_id PK
        text id PK
    }

    campaign_slots {
        text campaign_id PK
        text id PK
    }

    campaigns {
        text id PK
    }

    rooms {
        text id PK
    }

    applications {
        text id PK
        text campaign_id FK
        text position_id FK
        text applicant_id FK
        text student_id
        text major
        smallint year
        text phone
        text experience
        text skills
        text statement
        text status
        text internal_note
        timestamptz submitted_at
        text cv_original_filename
        text cv_storage_key UK
        integer cv_size_bytes
    }

    application_slots {
        text application_id PK, FK
        text campaign_id FK
        text slot_id PK, FK
        integer ordinal
    }

    schedules {
        text campaign_id PK, FK
        timestamptz confirmed_at "Nullable"
    }

    schedule_assignments {
        text application_id PK, FK
        text campaign_id FK
        time(0) starts_at "Nullable"
        time(0) ends_at "Nullable"
        text interviewer_id FK "Nullable"
        text room_id FK "Nullable"
    }

    assessments {
        text application_id PK, FK
        text interviewer_id FK
        smallint rating
        text recommendation
        text comments
        timestamptz submitted_at
    }

    application_results {
        text application_id PK, FK
        text value
        timestamptz published_at "Nullable"
    }

    notifications {
        bigint id PK "Identity"
        text application_id FK, UK
        text message
        timestamptz created_at
    }
```

### Composite foreign keys

| Child table and columns                                | Referenced table and columns                           |
| ------------------------------------------------------ | ------------------------------------------------------ |
| `positions(campaign_id, department_id)`                | `departments(campaign_id, id)`                         |
| `interviewer_qualifications(campaign_id, position_id)` | `positions(campaign_id, id)`                           |
| `applications(campaign_id, position_id)`               | `positions(campaign_id, id)`                           |
| `application_slots(campaign_id, application_id)`       | `applications(campaign_id, id)`                        |
| `application_slots(campaign_id, slot_id)`              | `campaign_slots(campaign_id, id)`                      |
| `schedule_assignments(campaign_id, application_id)`    | `applications(campaign_id, id)`                        |
| `assessments(application_id, interviewer_id)`          | `schedule_assignments(application_id, interviewer_id)` |

## Table overview

| Table                        | What one row represents                                                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts`                   | A sign-in identity with a display name and one role. Applicant and interviewer records reference these identities.                                             |
| `campaigns`                  | A recruitment intake with its application dates, published content and interview settings.                                                                     |
| `departments`                | A department within an intake, such as Content, that groups related positions.                                                                                 |
| `positions`                  | A role students can apply for, with a description, requirements and a quota.                                                                                   |
| `campaign_slots`             | An availability option offered to applicants, such as 09:00–09:20. Selecting it records when the applicant is free.                                            |
| `rooms`                      | A room in the shared catalogue, such as Lab 1.                                                                                                                 |
| `room_availability`          | A time range during which a room is available for an interview.                                                                                                |
| `campaign_rooms`             | A room selected by the Executive for a particular intake.                                                                                                      |
| `interviewer_qualifications` | An interviewer authorized to interview for a specific position within the intake.                                                                              |
| `interviewer_availability`   | A time range when an interviewer is free for a particular intake.                                                                                              |
| `applications`               | One applicant's submission for one position, with its own student details, screening decision, note and CV metadata. A01 and A02 therefore remain independent. |
| `application_slots`          | One availability option selected on a specific application. An application can select several options.                                                         |
| `schedules`                  | The saved schedule for an intake, including whether and when it was confirmed.                                                                                 |
| `schedule_assignments`       | An application's proposed appointment, with a time, interviewer and room. An unassigned row has these fields empty.                                            |
| `assessments`                | The assigned interviewer's rating, recommendation and comments for one confirmed interview.                                                                    |
| `application_results`        | The Executive's Pass or Fail decision for one application, with the publication time when available.                                                           |
| `notifications`              | An in-app message created for an applicant when the result of one application is published.                                                                    |
| `schema_migrations`          | An applied schema version and its application time, used by the migration runner to identify pending versions.                                                 |

## Tables and keys

Columns are required unless marked nullable with `?`. Business IDs use `text`, calendar dates use `date`, and local appointment times use `time(0)` with minute-aligned inputs. Event timestamps use `timestamptz`; format them in `Asia/Ho_Chi_Minh` where the contract requires `+07:00`. `ordinal` preserves API array order, with the row ID as a deterministic tiebreaker where needed.

### Accounts and interview setup

| Table                        | Purpose and columns                                                                                                                                                                                                                                                                | Keys and constraints                                                                                                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts`                   | Sign-in and role identity. `id text`, `email text`, `name text`, `role text`, `password_hash text`.                                                                                                                                                                                | PK `id`. Unique normalized `email`. Role is Executive, Applicant or Interviewer.                                                                                                                                |
| `campaigns`                  | Intake content and interview settings. `id text`, `name text`, `host_club text`, `description text`, `instructions text`, `status text`, `opens_on date?`, `closes_on date?`, `interview_date date?`, `window_start time(0)?`, `window_end time(0)?`, `duration_minutes smallint`. | PK `id`. Draft/Published status. Duration 15, 20 or 30, default 20. Window endpoints are both null or both present in order. Published dates are required and satisfy `opens_on <= closes_on < interview_date`. |
| `departments`                | Groups positions within an intake. `campaign_id text`, `id text`, `name text`, `ordinal integer`.                                                                                                                                                                                  | PK `(campaign_id, id)`. FK `campaign_id → campaigns(id)`.                                                                                                                                                       |
| `positions`                  | Role description and quota. `campaign_id text`, `id text`, `department_id text`, `title text`, `description text`, `requirements text`, `quota integer?`, `ordinal integer`.                                                                                                       | PK `(campaign_id, id)`. FK `(campaign_id, department_id) → departments(campaign_id, id)`. The publication operation requires positive quotas.                                                                   |
| `campaign_slots`             | Availability windows offered to applicants. `campaign_id text`, `id text`, `starts_at time(0)`, `ends_at time(0)`, `ordinal integer`.                                                                                                                                              | PK `(campaign_id, id)`. FK `campaign_id → campaigns(id)`. Start precedes end. Once an application exists, preserve slot IDs, ranges and the interview date.                                                     |
| `rooms`                      | Shared room catalogue. `id text`, `name text`.                                                                                                                                                                                                                                     | PK `id`.                                                                                                                                                                                                        |
| `room_availability`          | Times a room can host interviews. `room_id text`, `starts_at time(0)`, `ends_at time(0)`.                                                                                                                                                                                          | PK `(room_id, starts_at, ends_at)`. FK `room_id → rooms(id)`. Start precedes end.                                                                                                                               |
| `campaign_rooms`             | Rooms selected for a campaign. `campaign_id text`, `room_id text`.                                                                                                                                                                                                                 | PK `(campaign_id, room_id)`. FKs `campaign_id → campaigns(id)` and `room_id → rooms(id)`.                                                                                                                       |
| `interviewer_qualifications` | Positions an interviewer may interview for. `campaign_id text`, `interviewer_id text`, `position_id text`.                                                                                                                                                                         | PK `(campaign_id, interviewer_id, position_id)`. FKs `(campaign_id, position_id) → positions(campaign_id, id)` and `interviewer_id → accounts(id)`.                                                             |
| `interviewer_availability`   | An interviewer's available times for an intake. `campaign_id text`, `interviewer_id text`, `starts_at time(0)`, `ends_at time(0)`.                                                                                                                                                 | PK `(campaign_id, interviewer_id, starts_at, ends_at)`. FKs `campaign_id → campaigns(id)` and `interviewer_id → accounts(id)`. Start precedes end. C4 checks for duplicate or overlapping ranges.               |

### Applications and CVs

| Table               | Purpose and columns                                                                                                                                                                                                                                                                                                                                                                                   | Keys and constraints                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `applications`      | Individual submission, screening decision and student data. `id text`, `campaign_id text`, `position_id text`, `applicant_id text`, `student_id text`, `major text`, `year smallint`, `phone text`, `experience text`, `skills text`, `statement text`, `status text`, `internal_note text`, `submitted_at timestamptz`, `cv_original_filename text`, `cv_storage_key text`, `cv_size_bytes integer`. | PK `id`. FKs `(campaign_id, position_id) → positions(campaign_id, id)` and `applicant_id → accounts(id)`. Unique `(campaign_id, position_id, applicant_id)` for R3. Unique `(campaign_id, id)` supports same-campaign FKs. Unique `cv_storage_key`. CV size is 5–5,242,880 bytes. Screening starts at Submitted and moves to Shortlisted or Rejected. |
| `application_slots` | A specific application's selected windows. `application_id text`, `campaign_id text`, `slot_id text`, `ordinal integer`.                                                                                                                                                                                                                                                                              | PK `(application_id, slot_id)`. FKs `(campaign_id, application_id) → applications(campaign_id, id)` and `(campaign_id, slot_id) → campaign_slots(campaign_id, id)`.                                                                                                                                                                                   |

The application ID allocator preserves the external `A01` style. A01 and A02 share the same `applicant_id` and have separate positions, notes and screening decisions. Student ID and phone stay as text to preserve leading zeros. The application name is read from the account.

Migration `002` creates `applications` with all three CV columns required. Enforce `UNIQUE (cv_storage_key)` and `CHECK (cv_size_bytes BETWEEN 5 AND 5242880)`. The API uses `cv_original_filename` as `cvFilename`, and the server uses `cv_storage_key` to find the PDF under `UPLOAD_DIR`. Create the application with its CV metadata and at least one availability selection in the same transaction.

### Schedules, assessment and publication

| Table                  | Purpose and columns                                                                                                                                                                       | Keys and constraints                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schedules`            | A campaign's saved schedule and lock state. `campaign_id text`, `confirmed_at timestamptz?`.                                                                                              | PK and FK `campaign_id → campaigns(id)`. Missing row means no saved schedule. A row with a null timestamp is Draft.                                                                                                                                                                                                                                                  |
| `schedule_assignments` | Stored time, interviewer and room for each application. `application_id text`, `campaign_id text`, `starts_at time(0)?`, `ends_at time(0)?`, `interviewer_id text?`, `room_id text?`.     | PK `application_id`. FKs `campaign_id → schedules(campaign_id)`, `(campaign_id, application_id) → applications(campaign_id, id)`, `interviewer_id → accounts(id)` and `room_id → rooms(id)`. Unique `(application_id, interviewer_id)` supports the assessment FK. Both times, interviewer and room are all null or all present, with start before end when present. |
| `assessments`          | The assigned interviewer's one assessment. `application_id text`, `interviewer_id text`, `rating smallint`, `recommendation text`, `comments text`, `submitted_at timestamptz`.           | PK `application_id`. FK `(application_id, interviewer_id) → schedule_assignments(application_id, interviewer_id)`. Rating 1–5. Recommendations are Recommend, Consider or Do not recommend.                                                                                                                                                                          |
| `application_results`  | Pass/Fail and visibility after publication. `application_id text`, `value text`, `published_at timestamptz?`, `recorded_at timestamptz` (migration `004`: when the value was last saved). | PK and FK `application_id → applications(id)`. Value is Pass or Fail.                                                                                                                                                                                                                                                                                                |
| `notifications`        | One in-app message per published application. `id bigint identity`, `application_id text`, `message text`, `created_at timestamptz`.                                                      | PK `id`, exposed in `N1` format. Unique FK `application_id → application_results(application_id)`. Read ownership through the application.                                                                                                                                                                                                                           |

Assignments reference the room catalogue so a Draft can retain a room after C4 deselects it. Draft validity, conflict IDs and reasons are calculated from current data. Recheck applicant, interviewer and room overlaps using half-open time ranges. Confirm in a transaction after rechecking the gates. Read confirmed date, window and duration from the locked campaign configuration.

## Indexes

PK and unique constraints supply their own indexes. The initial secondary B-tree indexes below support named access paths.

| Table                        | Columns or predicate                                                          | Main use                                                          |
| ---------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `campaigns`                  | `(opens_on, closes_on, id)` where status is Published                         | Public intake selection and publication window lookups.           |
| `departments`                | `(campaign_id, ordinal, id)`                                                  | Ordered campaign departments.                                     |
| `positions`                  | `(campaign_id, department_id, ordinal, id)`                                   | Ordered department positions and referenced department lookup.    |
| `campaign_slots`             | `(campaign_id, ordinal, id)`                                                  | Ordered availability options.                                     |
| `interviewer_qualifications` | `(campaign_id, position_id, interviewer_id)`                                  | Qualified interviewers in ID order and position reference checks. |
| `applications`               | `(applicant_id, submitted_at, id)`                                            | C6 application history and ownership lookup.                      |
| `applications`               | `(campaign_id, submitted_at, id)`                                             | Default C7 list and CSV order.                                    |
| `applications`               | `(campaign_id, status, id)`                                                   | Find shortlisted or unreviewed applications in ID order.          |
| `application_slots`          | `(campaign_id, slot_id, application_id)`                                      | Find applications that reference a slot.                          |
| `schedule_assignments`       | `(campaign_id, application_id)`                                               | Campaign schedule reads, replacements and confirmation.           |
| `schedule_assignments`       | `(interviewer_id, starts_at, application_id)` where interviewer ID is present | C10 interview list.                                               |

The existing duplicate check index also supports C7 filters by campaign and position. Start with case- and diacritic-insensitive substring search over the campaign-scoped rows and measure before adding a specialized index.

## Migration and seed

| Order | Migration scope                                                                           |
| ----- | ----------------------------------------------------------------------------------------- |
| `000` | Migration history.                                                                        |
| `001` | Accounts, campaigns, departments, positions, rooms, candidate slots and C4 configuration. |
| `002` | Applications, the ID allocator, selected slots and CV metadata.                           |
| `003` | Schedules, assignments, assessments, results and notifications.                           |

The runner tracks migration versions in `schema_migrations(version text PK, applied_at timestamptz)`. It applies pending versions in order in a transaction and uses a PostgreSQL advisory lock to serialize migration and seed runs. `npm run migrate` prepares an empty schema for tests to create their own data. Position and slot references stay restrictive. Migration `002` supplies `application_id_seq`; format its values with an `A` prefix and at least two digits when allocating application IDs.

The demo seed runs migrations first and restores the marking database using the [PA#3 mock fixture](../mock/data/seed.mjs).

- Published `fall-2026` accepts applications from 2026-10-20 through 2026-11-05. Interviews are on 2026-11-10 in a 09:00–11:00 window with 20-minute appointments.
- A01 and A02 belong to `studentA`. A03 belongs to `studentB` using the existing `applicant-2` account. A01–A04 are Shortlisted, A05 is Rejected and A01 retains the screening note documented in the [backend guide](../BACKEND.md#3-demo-accounts).
- The Draft produces A01/A02 Conflict, A03 Proposed and A04 Unassigned. Assessment, results and notifications start empty. The next application ID after each demo seed is A06.
- The seed clears the 17 ClubFlow business tables in one transaction. It explicitly lists those tables so PostgreSQL refuses the reset if a table outside that list references them. The reset preserves migration history and restores both ID counters.
- The seed stores bcrypt hashes with fresh salts and generates five one-page fictional PDFs offline. Each PDF key is derived from its contents, and the seed installs the files before committing their metadata. A retry can safely reuse identical files. After commit, the seed removes obsolete PDF files referenced by the previous database state.
