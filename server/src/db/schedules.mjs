export async function listSchedulingApplications(client, campaignId) {
  const { rows } = await client.query(
    `SELECT a.id AS "applicationId", a.applicant_id AS "applicantId",
       acc.name AS "applicantName", a.position_id AS "positionId", p.title AS "positionTitle", a.status,
       ARRAY(SELECT s.slot_id FROM application_slots s WHERE s.application_id = a.id
         ORDER BY s.ordinal, s.slot_id) AS "availabilitySlotIds"
     FROM applications a
     JOIN accounts acc ON acc.id = a.applicant_id
     JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
     WHERE a.campaign_id = $1 ORDER BY a.id COLLATE "C"`,
    [campaignId],
  );
  return rows;
}

export async function findSavedSchedule(client, campaignId) {
  const {
    rows: [schedule],
  } = await client.query(
    'SELECT confirmed_at AS "confirmedAt" FROM schedules WHERE campaign_id = $1',
    [campaignId],
  );
  if (!schedule) return null;

  const { rows } = await client.query(
    `SELECT application_id AS "applicationId", interviewer_id AS "interviewerId", room_id AS "roomId",
       CASE WHEN starts_at IS NOT NULL THEN
         jsonb_build_object('start', left(starts_at::text, 5), 'end', left(ends_at::text, 5))
       END AS time
     FROM schedule_assignments WHERE campaign_id = $1`,
    [campaignId],
  );
  return { ...schedule, rows };
}

// The caller holds the campaign lock and has checked the saved Draft.
export async function confirmDraft(client, campaignId) {
  // A screening decision can hide a stored row from the Draft view.
  // Only the current Shortlisted assignments belong in the Confirmed snapshot.
  await client.query(
    `DELETE FROM schedule_assignments sa USING applications a
     WHERE sa.campaign_id = $1 AND a.id = sa.application_id
       AND a.status <> 'Shortlisted'`,
    [campaignId],
  );
  const { rows } = await client.query(
    `UPDATE schedules SET confirmed_at = statement_timestamp()
     WHERE campaign_id = $1 RETURNING confirmed_at`,
    [campaignId],
  );
  return rows[0].confirmed_at;
}

// The caller holds the campaign lock and has checked that its schedule is editable.
export async function replaceDraft(client, campaignId, rows) {
  await client.query(
    'INSERT INTO schedules (campaign_id) VALUES ($1) ON CONFLICT (campaign_id) DO NOTHING',
    [campaignId],
  );
  await client.query(
    'DELETE FROM schedule_assignments WHERE campaign_id = $1',
    [campaignId],
  );
  await client.query(
    `INSERT INTO schedule_assignments (application_id, campaign_id, starts_at, ends_at, interviewer_id, room_id)
     SELECT application_id, $1, starts_at, ends_at, interviewer_id, room_id
     FROM jsonb_to_recordset($2::jsonb) AS a(application_id text, starts_at time, ends_at time,
       interviewer_id text, room_id text)`,
    [
      campaignId,
      JSON.stringify(
        rows.map(({ applicationId, time, interviewerId, roomId }) => ({
          application_id: applicationId,
          starts_at: time?.start ?? null,
          ends_at: time?.end ?? null,
          interviewer_id: interviewerId,
          room_id: roomId,
        })),
      ),
    ],
  );
}
