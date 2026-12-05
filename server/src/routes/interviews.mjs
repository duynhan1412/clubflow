// C10 — docs/api/06-interviews.md: an interviewer's confirmed interviews and one assessment each.
import { Router } from 'express';
import { timestamp } from '../config/clock.mjs';
import { findAssessment } from '../db/applications.mjs';
import {
  insertAssessment,
  listAssessments,
  listInterviewerAssignments,
} from '../db/outcomes.mjs';
import { assessmentView } from '../http/application-views.mjs';
import { ApiError } from '../http/errors.mjs';
import { readObjectBody, readQuery, throwIfAny } from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';
import { applicationNotFound } from './applications.mjs';

const recommendations = ['Recommend', 'Consider', 'Do not recommend'];
const hhmm = (time) => time.slice(0, 5);

export const interviewsRouter = Router();
interviewsRouter.use(
  '/me/interviews',
  authenticate,
  requireRole('Interviewer'),
);

interviewsRouter.get('/me/interviews', async (req, res) => {
  readQuery(req);
  // S4: only rows assigned to the caller in a Confirmed schedule are read.
  const rows = await listInterviewerAssignments(req.user.id);
  const assessments = new Map(
    (await listAssessments(rows.map((row) => row.application_id))).map(
      (row) => [row.application_id, row],
    ),
  );
  res.json({
    interviews: rows.map((row) => ({
      applicationId: row.application_id,
      campaignId: row.campaign_id,
      applicantName: row.applicant_name,
      positionId: row.position_id,
      positionTitle: row.position_title,
      date: row.interview_date,
      start: hhmm(row.starts_at),
      end: hhmm(row.ends_at),
      roomName: row.room_name,
      cvFilename: row.cv_original_filename,
      assessment: assessmentView(assessments.get(row.application_id)),
    })),
  });
});

interviewsRouter.put(
  '/me/interviews/:applicationId/assessment',
  async (req, res) => {
    readQuery(req);
    // R8: the interview must be assigned to the caller in a Confirmed schedule.
    const assigned = (await listInterviewerAssignments(req.user.id)).some(
      (row) => row.application_id === req.params.applicationId,
    );
    if (!assigned) throw applicationNotFound();
    const conflict = () =>
      new ApiError(
        409,
        'ASSESSMENT_ALREADY_SUBMITTED',
        'This interview already has an assessment.',
        {},
        [req.params.applicationId],
      );
    if (await findAssessment(req.params.applicationId)) throw conflict();

    const fieldErrors = {};
    const body = readObjectBody(
      req,
      ['rating', 'recommendation', 'comments'],
      fieldErrors,
    );
    if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
      fieldErrors.rating = 'Choose a whole number from 1 to 5.';
    }
    if (!recommendations.includes(body.recommendation)) {
      fieldErrors.recommendation =
        'Choose Recommend, Consider or Do not recommend.';
    }
    const comments =
      typeof body.comments === 'string' ? body.comments.trim() : '';
    if (!comments || comments.length > 1000)
      fieldErrors.comments = 'Write comments of 1 to 1000 characters.';
    throwIfAny(fieldErrors);

    const inserted = await insertAssessment({
      applicationId: req.params.applicationId,
      interviewerId: req.user.id,
      rating: body.rating,
      recommendation: body.recommendation,
      comments,
      submittedAt: timestamp(),
    });
    // A simultaneous second submission loses the insert and gets the same 409.
    if (!inserted) throw conflict();
    res.json({
      assessment: assessmentView(
        await findAssessment(req.params.applicationId),
      ),
    });
  },
);
