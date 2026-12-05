// Data access for C10 interviews and assessments and C11 results and notifications.
import { query } from './pool.mjs';

// Confirmed assignments of one interviewer, with any assessment already submitted.
export async function listInterviewerAssignments(interviewerId) {
  const { rows } = await query(
    `SELECT a.id AS application_id, a.campaign_id, acc.name AS applicant_name, a.position_id,
            p.title AS position_title, c.interview_date, sa.starts_at, sa.ends_at, rm.name AS room_name,
            a.cv_original_filename
     FROM schedule_assignments sa
     JOIN schedules sch ON sch.campaign_id = sa.campaign_id AND sch.confirmed_at IS NOT NULL
     JOIN applications a ON a.id = sa.application_id
     JOIN accounts acc ON acc.id = a.applicant_id
     JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
     JOIN campaigns c ON c.id = a.campaign_id
     JOIN rooms rm ON rm.id = sa.room_id
     WHERE sa.interviewer_id = $1 AND sa.starts_at IS NOT NULL
     ORDER BY sa.starts_at, a.id`,
    [interviewerId],
  );
  return rows;
}

export async function listAssessments(applicationIds) {
  const { rows } = await query(
    `SELECT s.application_id, s.interviewer_id, acc.name AS interviewer_name, s.rating, s.recommendation,
            s.comments, s.submitted_at
     FROM assessments s JOIN accounts acc ON acc.id = s.interviewer_id
     WHERE s.application_id = ANY($1::text[])`,
    [applicationIds],
  );
  return rows;
}

// Inserts the assessment unless one exists; returns false when the interview already has one.
export async function insertAssessment({
  applicationId,
  interviewerId,
  rating,
  recommendation,
  comments,
  submittedAt,
}) {
  const { rowCount } = await query(
    `INSERT INTO assessments (application_id, interviewer_id, rating, recommendation, comments, submitted_at)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (application_id) DO NOTHING`,
    [
      applicationId,
      interviewerId,
      rating,
      recommendation,
      comments,
      submittedAt,
    ],
  );
  return rowCount === 1;
}

export async function findResult(applicationId) {
  const { rows } = await query(
    'SELECT application_id, value, recorded_at, published_at FROM application_results WHERE application_id = $1',
    [applicationId],
  );
  return rows[0] ?? null;
}

export async function saveResult(applicationId, value, recordedAt) {
  const { rows } = await query(
    `INSERT INTO application_results (application_id, value, recorded_at) VALUES ($1, $2, $3)
     ON CONFLICT (application_id) DO UPDATE SET value = EXCLUDED.value, recorded_at = EXCLUDED.recorded_at
     WHERE application_results.published_at IS NULL
     RETURNING application_id, value, recorded_at, published_at`,
    [applicationId, value, recordedAt],
  );
  return rows[0] ?? null;
}

// Publishes every recorded, unpublished result of the campaign and adds one notification each.
export async function publishResults(client, campaignId, publishedAt) {
  const { rows } = await client.query(
    `UPDATE application_results r SET published_at = $2
     FROM applications a
     WHERE a.id = r.application_id AND a.campaign_id = $1 AND r.published_at IS NULL
     RETURNING r.application_id, r.value`,
    [campaignId, publishedAt],
  );
  rows.sort((a, b) => a.application_id.localeCompare(b.application_id));
  for (const { application_id: applicationId, value } of rows) {
    await client.query(
      `INSERT INTO notifications (application_id, message, created_at)
       SELECT a.id, 'Kết quả đơn ' || a.id || ' (' || p.title || ') đã được công bố: ' || $2 || '.', $3
       FROM applications a JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
       WHERE a.id = $1`,
      [applicationId, value, publishedAt],
    );
  }
  return rows.map(({ application_id: applicationId }) => applicationId);
}

export async function listApplicantNotifications(applicantId) {
  const { rows } = await query(
    `SELECT n.id, n.application_id, p.title AS position_title, n.message, n.created_at
     FROM notifications n
     JOIN applications a ON a.id = n.application_id
     JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
     WHERE a.applicant_id = $1
     ORDER BY n.created_at DESC, n.application_id`,
    [applicantId],
  );
  return rows;
}
