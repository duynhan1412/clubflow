CREATE TABLE schedules (
    campaign_id text PRIMARY KEY REFERENCES campaigns (id),
    confirmed_at timestamptz
);

CREATE TABLE schedule_assignments (
    application_id text PRIMARY KEY,
    campaign_id text NOT NULL REFERENCES schedules (campaign_id),
    starts_at time(0),
    ends_at time(0),
    interviewer_id text REFERENCES accounts (id),
    room_id text REFERENCES rooms (id),
    UNIQUE (application_id, interviewer_id),
    FOREIGN KEY (campaign_id, application_id) REFERENCES applications (campaign_id, id),
    CHECK (
        (starts_at IS NULL AND ends_at IS NULL AND interviewer_id IS NULL AND room_id IS NULL)
        OR (starts_at IS NOT NULL AND ends_at IS NOT NULL AND interviewer_id IS NOT NULL AND room_id IS NOT NULL
            AND starts_at < ends_at AND extract(second FROM starts_at) = 0 AND extract(second FROM ends_at) = 0)
    )
);

CREATE TABLE assessments (
    application_id text PRIMARY KEY,
    interviewer_id text NOT NULL,
    rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    recommendation text NOT NULL CHECK (recommendation IN ('Recommend', 'Consider', 'Do not recommend')),
    comments text NOT NULL,
    submitted_at timestamptz NOT NULL,
    FOREIGN KEY (application_id, interviewer_id) REFERENCES schedule_assignments (application_id, interviewer_id)
);

CREATE TABLE application_results (
    application_id text PRIMARY KEY REFERENCES applications (id),
    value text NOT NULL CHECK (value IN ('Pass', 'Fail')),
    published_at timestamptz
);

CREATE TABLE notifications (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id text NOT NULL UNIQUE REFERENCES application_results (application_id),
    message text NOT NULL,
    created_at timestamptz NOT NULL
);

CREATE INDEX schedule_assignments_campaign_idx ON schedule_assignments (campaign_id, application_id);
CREATE INDEX schedule_assignments_interviewer_idx
    ON schedule_assignments (interviewer_id, starts_at, application_id) WHERE interviewer_id IS NOT NULL;
