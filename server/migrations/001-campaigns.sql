CREATE TABLE accounts (
    id text PRIMARY KEY,
    email text NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
    name text NOT NULL,
    role text NOT NULL CHECK (role IN ('Executive', 'Applicant', 'Interviewer')),
    password_hash text NOT NULL
);

CREATE TABLE campaigns (
    id text PRIMARY KEY,
    name text NOT NULL,
    host_club text NOT NULL,
    description text NOT NULL,
    instructions text NOT NULL,
    status text NOT NULL CHECK (status IN ('Draft', 'Published')),
    opens_on date,
    closes_on date,
    interview_date date,
    window_start time(0),
    window_end time(0),
    duration_minutes smallint NOT NULL DEFAULT 20 CHECK (duration_minutes IN (15, 20, 30)),
    CHECK (
        (window_start IS NULL AND window_end IS NULL)
        OR (window_start IS NOT NULL AND window_end IS NOT NULL AND window_start < window_end
            AND extract(second FROM window_start) = 0 AND extract(second FROM window_end) = 0)
    ),
    CHECK (
        status <> 'Published'
        OR (opens_on IS NOT NULL AND closes_on IS NOT NULL AND interview_date IS NOT NULL
            AND opens_on <= closes_on AND closes_on < interview_date)
    )
);

CREATE TABLE departments (
    campaign_id text REFERENCES campaigns (id),
    id text,
    name text NOT NULL,
    ordinal integer NOT NULL,
    PRIMARY KEY (campaign_id, id)
);

CREATE TABLE positions (
    campaign_id text,
    id text,
    department_id text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    requirements text NOT NULL,
    quota integer,
    ordinal integer NOT NULL,
    PRIMARY KEY (campaign_id, id),
    FOREIGN KEY (campaign_id, department_id) REFERENCES departments (campaign_id, id)
);

CREATE TABLE campaign_slots (
    campaign_id text REFERENCES campaigns (id),
    id text,
    starts_at time(0) NOT NULL,
    ends_at time(0) NOT NULL,
    ordinal integer NOT NULL,
    PRIMARY KEY (campaign_id, id),
    CHECK (starts_at < ends_at AND extract(second FROM starts_at) = 0 AND extract(second FROM ends_at) = 0)
);

CREATE TABLE rooms (
    id text PRIMARY KEY,
    name text NOT NULL
);

CREATE TABLE room_availability (
    room_id text REFERENCES rooms (id),
    starts_at time(0),
    ends_at time(0),
    PRIMARY KEY (room_id, starts_at, ends_at),
    CHECK (starts_at < ends_at AND extract(second FROM starts_at) = 0 AND extract(second FROM ends_at) = 0)
);

CREATE TABLE campaign_rooms (
    campaign_id text REFERENCES campaigns (id),
    room_id text REFERENCES rooms (id),
    PRIMARY KEY (campaign_id, room_id)
);

CREATE TABLE interviewer_qualifications (
    campaign_id text,
    interviewer_id text REFERENCES accounts (id),
    position_id text,
    PRIMARY KEY (campaign_id, interviewer_id, position_id),
    FOREIGN KEY (campaign_id, position_id) REFERENCES positions (campaign_id, id)
);

CREATE TABLE interviewer_availability (
    campaign_id text REFERENCES campaigns (id),
    interviewer_id text REFERENCES accounts (id),
    starts_at time(0),
    ends_at time(0),
    PRIMARY KEY (campaign_id, interviewer_id, starts_at, ends_at),
    CHECK (starts_at < ends_at AND extract(second FROM starts_at) = 0 AND extract(second FROM ends_at) = 0)
);

CREATE INDEX campaigns_published_dates_idx ON campaigns (opens_on, closes_on, id) WHERE status = 'Published';
CREATE INDEX departments_order_idx ON departments (campaign_id, ordinal, id);
CREATE INDEX positions_order_idx ON positions (campaign_id, department_id, ordinal, id);
CREATE INDEX campaign_slots_order_idx ON campaign_slots (campaign_id, ordinal, id);
CREATE INDEX interviewer_qualifications_position_idx ON interviewer_qualifications (campaign_id, position_id, interviewer_id);
