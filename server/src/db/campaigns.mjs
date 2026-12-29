import { query } from './pool.mjs';

// Read the campaign and its ordered collections in one PostgreSQL snapshot.
const campaignColumns = `
  c.id, c.name, c.host_club AS "hostClub", c.description, c.instructions, c.status,
  c.opens_on AS "opensOn", c.closes_on AS "closesOn", c.interview_date AS "interviewDate",
  CASE WHEN c.window_start IS NOT NULL THEN
    jsonb_build_object('start', left(c.window_start::text, 5), 'end', left(c.window_end::text, 5))
  END AS "interviewWindow",
  c.duration_minutes AS "durationMinutes",
  ARRAY(SELECT room_id FROM campaign_rooms WHERE campaign_id = c.id ORDER BY room_id COLLATE "C") AS "roomIds",
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'positions', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title, 'quota', p.quota,
        'description', p.description, 'requirements', p.requirements) ORDER BY p.ordinal, p.id)
      FROM positions p WHERE p.campaign_id = d.campaign_id AND p.department_id = d.id
    ), '[]'::jsonb)) ORDER BY d.ordinal, d.id)
    FROM departments d WHERE d.campaign_id = c.id
  ), '[]'::jsonb) AS departments,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id', s.id, 'start', left(s.starts_at::text, 5),
      'end', left(s.ends_at::text, 5)) ORDER BY s.ordinal, s.id)
    FROM campaign_slots s WHERE s.campaign_id = c.id
  ), '[]'::jsonb) AS "availabilitySlots"`;

export async function findCampaignById(
  id,
  { client = { query }, publishedOnly = false } = {},
) {
  const { rows } = await client.query(
    `SELECT ${campaignColumns} FROM campaigns c
     WHERE c.id = $1 AND (NOT $2::boolean OR c.status = 'Published')`,
    [id, publishedOnly],
  );
  return rows[0] ?? null;
}

export async function selectPublicCampaign(date) {
  const { rows } = await query(
    `SELECT ${campaignColumns} FROM campaigns c
     WHERE c.status = 'Published'
     ORDER BY CASE WHEN $1::date BETWEEN c.opens_on AND c.closes_on THEN 0
                   WHEN c.opens_on > $1::date THEN 1 ELSE 2 END,
              CASE WHEN c.closes_on >= $1::date THEN c.opens_on END,
              CASE WHEN c.closes_on < $1::date THEN c.closes_on END DESC,
              c.id COLLATE "C"
     LIMIT 1`,
    [date],
  );
  return rows[0] ?? null;
}

/** Every campaign for the Executive home, Drafts first. */
export async function listCampaignSummaries() {
  const { rows } = await query(
    `SELECT id, name, host_club AS "hostClub", status,
            opens_on AS "opensOn", closes_on AS "closesOn"
     FROM campaigns
     ORDER BY status = 'Draft' DESC, opens_on DESC NULLS FIRST, id COLLATE "C"`,
  );
  return rows;
}

export async function lockCampaign(client, id) {
  const { rowCount } = await client.query(
    'SELECT id FROM campaigns WHERE id = $1 FOR UPDATE',
    [id],
  );
  return rowCount > 0;
}

export async function isScheduleConfirmed(client, id) {
  const { rows } = await client.query(
    'SELECT confirmed_at FROM schedules WHERE campaign_id = $1 FOR UPDATE',
    [id],
  );
  return Boolean(rows[0]?.confirmed_at);
}

// Serialize checks that span multiple campaigns, including when none are Published yet.
export async function lockPublication(client) {
  await client.query('SELECT pg_advisory_xact_lock(773831, 2)');
}

export async function findIntakeConflict(client, campaign, date) {
  const { rows } = await client.query(
    `SELECT id, (opens_on <= $3::date AND $2::date <= closes_on) AS has_overlap
     FROM campaigns WHERE id <> $1 AND status = 'Published'
       AND ((opens_on <= $3::date AND $2::date <= closes_on)
            OR $4::date BETWEEN opens_on AND closes_on)
     ORDER BY has_overlap DESC, id COLLATE "C" LIMIT 1`,
    [campaign.id, campaign.opensOn, campaign.closesOn, date],
  );
  return rows[0] ?? null;
}

export async function insertDraft(client, campaign) {
  const { rowCount } = await client.query(
    `INSERT INTO campaigns (id, name, host_club, description, instructions, opens_on, closes_on, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'Draft') ON CONFLICT (id) DO NOTHING`,
    [
      campaign.id,
      campaign.name,
      campaign.hostClub,
      campaign.description,
      campaign.instructions,
      campaign.opensOn,
      campaign.closesOn,
    ],
  );
  return rowCount > 0;
}

export async function updateCampaignContent(client, campaign) {
  await client.query(
    `UPDATE campaigns SET name = $2, host_club = $3, description = $4,
       instructions = $5, opens_on = $6, closes_on = $7 WHERE id = $1`,
    [
      campaign.id,
      campaign.name,
      campaign.hostClub,
      campaign.description,
      campaign.instructions,
      campaign.opensOn,
      campaign.closesOn,
    ],
  );
}

export async function publishDraft(client, id) {
  await client.query(
    "UPDATE campaigns SET status = 'Published' WHERE id = $1",
    [id],
  );
}

// Application inserts take a foreign-key lock on their position. Check references
// after taking this lock so any in-flight inserts are visible before we write.
export async function lockCampaignPositions(client, id) {
  await client.query(
    'SELECT id FROM positions WHERE campaign_id = $1 ORDER BY id FOR UPDATE',
    [id],
  );
}

export async function listCampaignApplicationIds(
  client,
  id,
  retainedPositionIds = null,
) {
  const { rows } = await client.query(
    `SELECT id FROM applications WHERE campaign_id = $1
       AND ($2::text[] IS NULL OR NOT (position_id = ANY($2))) ORDER BY id COLLATE "C"`,
    [id, retainedPositionIds],
  );
  return rows.map(({ id }) => id);
}

export async function findRemovedQualifications(
  client,
  id,
  retainedPositionIds,
) {
  const { rows } = await client.query(
    `SELECT position_id FROM interviewer_qualifications WHERE campaign_id = $1
       AND NOT (position_id = ANY($2::text[])) GROUP BY position_id ORDER BY position_id COLLATE "C"`,
    [id, retainedPositionIds],
  );
  return rows.map(({ position_id }) => position_id);
}

export async function replaceDepartments(client, id, departments) {
  const departmentRows = departments.map(({ id, name }, ordinal) => ({
    id,
    name,
    ordinal,
  }));
  const positionRows = departments.flatMap(({ id, positions }) =>
    positions.map((position, ordinal) => ({
      ...position,
      department_id: id,
      ordinal,
    })),
  );
  await client.query(
    `INSERT INTO departments (campaign_id, id, name, ordinal)
     SELECT $1, id, name, ordinal FROM jsonb_to_recordset($2::jsonb) AS d(id text, name text, ordinal integer)
     ON CONFLICT (campaign_id, id) DO UPDATE SET name = EXCLUDED.name, ordinal = EXCLUDED.ordinal`,
    [id, JSON.stringify(departmentRows)],
  );
  // Upsert retained IDs in place so applicant and interviewer references survive edits and reordering.
  await client.query(
    `INSERT INTO positions (campaign_id, id, department_id, title, description, requirements, quota, ordinal)
     SELECT $1, id, department_id, title, description, requirements, quota, ordinal
     FROM jsonb_to_recordset($2::jsonb) AS p(id text, department_id text, title text,
       description text, requirements text, quota numeric, ordinal integer)
     ON CONFLICT (campaign_id, id) DO UPDATE SET department_id = EXCLUDED.department_id,
       title = EXCLUDED.title, description = EXCLUDED.description, requirements = EXCLUDED.requirements,
       quota = EXCLUDED.quota, ordinal = EXCLUDED.ordinal`,
    [id, JSON.stringify(positionRows)],
  );
  await client.query(
    'DELETE FROM positions WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))',
    [id, positionRows.map((row) => row.id)],
  );
  await client.query(
    'DELETE FROM departments WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))',
    [id, departmentRows.map((row) => row.id)],
  );
}
