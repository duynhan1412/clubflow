CREATE SEQUENCE application_id_seq AS bigint;

CREATE TABLE applications (
    id text PRIMARY KEY,
    campaign_id text NOT NULL,
    position_id text NOT NULL,
    applicant_id text NOT NULL REFERENCES accounts (id),
    student_id text NOT NULL,
    major text NOT NULL,
    year smallint NOT NULL,
    phone text NOT NULL,
    experience text NOT NULL,
    skills text NOT NULL,
    statement text NOT NULL,
    status text NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Shortlisted', 'Rejected')),
    internal_note text NOT NULL DEFAULT '',
    submitted_at timestamptz NOT NULL,
    cv_original_filename text NOT NULL,
    cv_storage_key text NOT NULL UNIQUE,
    cv_size_bytes integer NOT NULL CHECK (cv_size_bytes BETWEEN 5 AND 5242880),
    UNIQUE (campaign_id, id),
    UNIQUE (campaign_id, position_id, applicant_id),
    FOREIGN KEY (campaign_id, position_id) REFERENCES positions (campaign_id, id)
);

CREATE TABLE application_slots (
    application_id text,
    campaign_id text NOT NULL,
    slot_id text,
    ordinal integer NOT NULL,
    PRIMARY KEY (application_id, slot_id),
    FOREIGN KEY (campaign_id, application_id) REFERENCES applications (campaign_id, id),
    FOREIGN KEY (campaign_id, slot_id) REFERENCES campaign_slots (campaign_id, id)
);

CREATE INDEX applications_owner_idx ON applications (applicant_id, submitted_at, id);
CREATE INDEX applications_campaign_idx ON applications (campaign_id, submitted_at, id);
CREATE INDEX applications_screening_idx ON applications (campaign_id, status, id);
CREATE INDEX application_slots_campaign_slot_idx ON application_slots (campaign_id, slot_id, application_id);
