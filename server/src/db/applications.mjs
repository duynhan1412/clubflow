// Data access for applications, their CV metadata, confirmed interviews, assessments and results.
// Every value from a request is passed as a $n parameter.
import { query } from './pool.mjs';

const applicationColumns = `
  a.id, a.campaign_id, c.name AS campaign_name, a.position_id, p.title AS position_title,
  a.applicant_id, acc.name AS applicant_name, a.student_id, a.major, a.year, a.phone,
  a.experience, a.skills, a.statement, a.status, a.internal_note, a.submitted_at,
  a.cv_original_filename, a.cv_storage_key,
  COALESCE((SELECT array_agg(s.slot_id ORDER BY s.ordinal) FROM application_slots s
            WHERE s.application_id = a.id), '{}') AS slot_ids,
  r.value AS result_value, r.recorded_at AS result_recorded_at, r.published_at AS result_published_at,
  c.interview_date, sch.confirmed_at, sa.starts_at, sa.ends_at, sa.interviewer_id, rm.name AS room_name`;

const applicationJoins = `
  FROM applications a
  JOIN campaigns c ON c.id = a.campaign_id
  JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
  JOIN accounts acc ON acc.id = a.applicant_id
  LEFT JOIN application_results r ON r.application_id = a.id
  LEFT JOIN schedules sch ON sch.campaign_id = a.campaign_id
  LEFT JOIN schedule_assignments sa ON sa.application_id = a.id
  LEFT JOIN rooms rm ON rm.id = sa.room_id`;

export async function findApplication(id, client = { query }) {
  const { rows } = await client.query(
    `SELECT ${applicationColumns} ${applicationJoins} WHERE a.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listApplicantApplications(applicantId) {
  const { rows } = await query(
    `SELECT ${applicationColumns} ${applicationJoins} WHERE a.applicant_id = $1 ORDER BY a.submitted_at, a.id`,
    [applicantId],
  );
  return rows;
}

export async function listCampaignApplications(campaignId) {
  const { rows } = await query(
    `SELECT ${applicationColumns} ${applicationJoins} WHERE a.campaign_id = $1 ORDER BY a.submitted_at, a.id`,
    [campaignId],
  );
  return rows;
}

export async function otherApplicationIds(application) {
  const { rows } = await query(
    'SELECT id FROM applications WHERE campaign_id = $1 AND applicant_id = $2 AND id <> $3 ORDER BY id',
    [application.campaign_id, application.applicant_id, application.id],
  );
  return rows.map(({ id }) => id);
}

export async function findAssessment(applicationId) {
  const { rows } = await query(
    `SELECT s.application_id, s.interviewer_id, acc.name AS interviewer_name, s.rating, s.recommendation,
            s.comments, s.submitted_at
     FROM assessments s JOIN accounts acc ON acc.id = s.interviewer_id WHERE s.application_id = $1`,
    [applicationId],
  );
  return rows[0] ?? null;
}

// The campaign an application is submitted to: Published only, with its positions and slots.
export async function findPublishedCampaign(client, campaignId) {
  const { rows } = await client.query(
    `SELECT c.id, c.opens_on, c.closes_on,
            (SELECT array_agg(p.id) FROM positions p WHERE p.campaign_id = c.id) AS position_ids,
            COALESCE((SELECT array_agg(s.id) FROM campaign_slots s WHERE s.campaign_id = c.id), '{}') AS slot_ids,
            EXISTS (SELECT 1 FROM schedules sch WHERE sch.campaign_id = c.id AND sch.confirmed_at IS NOT NULL)
              AS confirmed
     FROM campaigns c WHERE c.id = $1 AND c.status = 'Published'`,
    [campaignId],
  );
  return rows[0] ?? null;
}

export async function findCampaign(campaignId) {
  const { rows } = await query('SELECT id FROM campaigns WHERE id = $1', [
    campaignId,
  ]);
  return rows[0] ?? null;
}

export async function campaignPositionExists(campaignId, positionId) {
  const { rows } = await query(
    'SELECT 1 FROM positions WHERE campaign_id = $1 AND id = $2',
    [campaignId, positionId],
  );
  return rows.length > 0;
}

export async function existingApplicationId(
  client,
  campaignId,
  positionId,
  applicantId,
) {
  const { rows } = await client.query(
    'SELECT id FROM applications WHERE campaign_id = $1 AND position_id = $2 AND applicant_id = $3',
    [campaignId, positionId, applicantId],
  );
  return rows[0]?.id ?? null;
}

export async function insertApplication(client, application) {
  const { rows } = await client.query(
    "SELECT 'A' || lpad(nextval('application_id_seq')::text, 2, '0') AS id",
  );
  const id = rows[0].id;
  await client.query(
    `INSERT INTO applications (id, campaign_id, position_id, applicant_id, student_id, major, year, phone,
                               experience, skills, statement, submitted_at, cv_original_filename,
                               cv_storage_key, cv_size_bytes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
    [
      id,
      application.campaignId,
      application.positionId,
      application.applicantId,
      application.studentId,
      application.major,
      application.year,
      application.phone,
      application.experience,
      application.skills,
      application.statement,
      application.submittedAt,
      application.cvFilename,
      application.cvStorageKey,
      application.cvSize,
    ],
  );
  for (const [ordinal, slotId] of application.slotIds.entries()) {
    await client.query(
      'INSERT INTO application_slots (application_id, campaign_id, slot_id, ordinal) VALUES ($1, $2, $3, $4)',
      [id, application.campaignId, slotId, ordinal],
    );
  }
  return id;
}

export async function updateScreening(client, id, { status, internalNote }) {
  await client.query(
    `UPDATE applications SET status = COALESCE($2, status), internal_note = COALESCE($3, internal_note)
     WHERE id = $1`,
    [id, status ?? null, internalNote ?? null],
  );
}

export async function isCampaignConfirmed(campaignId) {
  const { rows } = await query(
    'SELECT 1 FROM schedules WHERE campaign_id = $1 AND confirmed_at IS NOT NULL',
    [campaignId],
  );
  return rows.length > 0;
}
