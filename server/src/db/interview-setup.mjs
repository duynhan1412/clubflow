import { query } from './pool.mjs';

export async function findInterviewSetup(id, client = { query }) {
  const { rows } = await client.query(
    `SELECT c.id AS "campaignId", c.interview_date AS "interviewDate", c.duration_minutes AS "durationMinutes",
       CASE WHEN c.window_start IS NOT NULL THEN
         jsonb_build_object('start', left(c.window_start::text, 5), 'end', left(c.window_end::text, 5))
       END AS "interviewWindow",
       ARRAY(SELECT room_id FROM campaign_rooms WHERE campaign_id = c.id ORDER BY room_id COLLATE "C") AS "roomIds",
       COALESCE((
         SELECT jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name,
           'positionIds', ARRAY(SELECT q.position_id FROM interviewer_qualifications q
             WHERE q.campaign_id = c.id AND q.interviewer_id = a.id ORDER BY q.position_id COLLATE "C"),
           'availability', COALESCE((SELECT jsonb_agg(jsonb_build_object('start', left(v.starts_at::text, 5),
             'end', left(v.ends_at::text, 5)) ORDER BY v.starts_at, v.ends_at)
             FROM interviewer_availability v WHERE v.campaign_id = c.id AND v.interviewer_id = a.id), '[]'::jsonb)
         ) ORDER BY a.id COLLATE "C") FROM accounts a WHERE a.role = 'Interviewer'
       ), '[]'::jsonb) AS interviewers,
       COALESCE((
         SELECT jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'availability', COALESCE((
           SELECT jsonb_agg(jsonb_build_object('start', left(v.starts_at::text, 5),
             'end', left(v.ends_at::text, 5)) ORDER BY v.starts_at, v.ends_at)
           FROM room_availability v WHERE v.room_id = r.id
         ), '[]'::jsonb)) ORDER BY r.id COLLATE "C") FROM rooms r
       ), '[]'::jsonb) AS rooms,
       COALESCE((
         SELECT jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title) ORDER BY d.ordinal, p.ordinal, p.id)
         FROM positions p JOIN departments d ON d.campaign_id = p.campaign_id AND d.id = p.department_id
         WHERE p.campaign_id = c.id
       ), '[]'::jsonb) AS positions
     FROM campaigns c WHERE c.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function saveInterviewSetup(client, id, setup) {
  const {
    interviewDate,
    interviewWindow,
    durationMinutes,
    roomIds,
    interviewers,
  } = setup;
  await client.query(
    `UPDATE campaigns SET interview_date = $2, window_start = $3, window_end = $4,
       duration_minutes = $5 WHERE id = $1`,
    [
      id,
      interviewDate,
      interviewWindow.start,
      interviewWindow.end,
      durationMinutes,
    ],
  );
  // Draft schedules derive their date, window and duration from campaigns. Their assignments stay in place.
  await client.query('DELETE FROM campaign_rooms WHERE campaign_id = $1', [id]);
  await client.query(
    'DELETE FROM interviewer_qualifications WHERE campaign_id = $1',
    [id],
  );
  await client.query(
    'DELETE FROM interviewer_availability WHERE campaign_id = $1',
    [id],
  );
  await client.query(
    'INSERT INTO campaign_rooms (campaign_id, room_id) SELECT $1, unnest($2::text[])',
    [id, roomIds],
  );

  const qualifications = interviewers.flatMap(({ id, positionIds }) =>
    positionIds.map((positionId) => ({
      interviewer_id: id,
      position_id: positionId,
    })),
  );
  const availability = interviewers.flatMap(({ id, availability }) =>
    availability.map(({ start, end }) => ({
      interviewer_id: id,
      starts_at: start,
      ends_at: end,
    })),
  );
  await client.query(
    `INSERT INTO interviewer_qualifications (campaign_id, interviewer_id, position_id)
     SELECT $1, interviewer_id, position_id FROM jsonb_to_recordset($2::jsonb) AS q(interviewer_id text, position_id text)`,
    [id, JSON.stringify(qualifications)],
  );
  await client.query(
    `INSERT INTO interviewer_availability (campaign_id, interviewer_id, starts_at, ends_at)
     SELECT $1, interviewer_id, starts_at, ends_at
     FROM jsonb_to_recordset($2::jsonb) AS a(interviewer_id text, starts_at time, ends_at time)`,
    [id, JSON.stringify(availability)],
  );
}

export async function replaceAvailabilitySlots(client, id, slots) {
  await client.query('DELETE FROM campaign_slots WHERE campaign_id = $1', [id]);
  await client.query(
    `INSERT INTO campaign_slots (campaign_id, id, starts_at, ends_at, ordinal)
     SELECT $1, id, starts_at, ends_at, ordinal
     FROM jsonb_to_recordset($2::jsonb) AS s(id text, starts_at time, ends_at time, ordinal integer)`,
    [
      id,
      JSON.stringify(
        slots.map(({ id, start, end }, ordinal) => ({
          id,
          starts_at: start,
          ends_at: end,
          ordinal,
        })),
      ),
    ],
  );
}
