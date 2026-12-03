// C10 handlers (docs/api/06-interviews.md): confirmed, assignment-scoped interviews and one assessment each.
import {
  accountName,
  applicationNotFound,
  checkQuery,
  confirmedRow,
  error,
  findPosition,
  invalid,
  isRecord,
  requireRole,
  roomName,
  timestamp,
} from '../lib/common.mjs';
import { assessmentView } from './applications.mjs';

const recommendations = ['Recommend', 'Consider', 'Do not recommend'];

function assignedInterviews(store, interviewerId) {
  return store.applications
    .map((application) => ({
      application,
      confirmed: confirmedRow(store, application),
    }))
    .filter(({ confirmed }) => confirmed?.row.interviewerId === interviewerId);
}

function interviewView(store, { application, confirmed }) {
  const campaign = store.campaigns.find(
    (item) => item.id === application.campaignId,
  );
  return {
    applicationId: application.id,
    campaignId: application.campaignId,
    applicantName: accountName(store, application.applicantId),
    positionId: application.positionId,
    positionTitle: findPosition(campaign, application.positionId)?.title ?? '',
    date: confirmed.schedule.date,
    start: confirmed.row.time.start,
    end: confirmed.row.time.end,
    roomName: roomName(store, confirmed.row.roomId),
    cvFilename: application.cvFilename,
    assessment: assessmentView(store, application.id),
  };
}

function listInterviews({ store, user, query }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const interviews = assignedInterviews(store, user.id)
    .map((item) => interviewView(store, item))
    .sort(
      (a, b) =>
        a.start.localeCompare(b.start) ||
        a.applicationId.localeCompare(b.applicationId),
    );
  return { status: 200, body: { interviews } };
}

function submitAssessment({ store, user, params, query, body }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const assigned = assignedInterviews(store, user.id).find(
    ({ application }) => application.id === params.applicationId,
  );
  if (!assigned) return applicationNotFound();
  if (
    store.assessments.some(
      (item) => item.applicationId === params.applicationId,
    )
  ) {
    return error(
      409,
      'ASSESSMENT_ALREADY_SUBMITTED',
      'This interview already has an assessment.',
      {},
      [params.applicationId],
    );
  }
  if (!isRecord(body)) return invalid({ body: 'Send a JSON object.' });
  const errors = {};
  for (const key of Object.keys(body)) {
    if (!['rating', 'recommendation', 'comments'].includes(key))
      errors[key] = 'This field is not supported.';
  }
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5)
    errors.rating = 'Choose a whole number from 1 to 5.';
  if (!recommendations.includes(body.recommendation))
    errors.recommendation = 'Choose Recommend, Consider or Do not recommend.';
  const comments =
    typeof body.comments === 'string' ? body.comments.trim() : '';
  if (!comments || comments.length > 1000)
    errors.comments = 'Write comments of 1 to 1000 characters.';
  if (Object.keys(errors).length) return invalid(errors);

  store.assessments.push({
    applicationId: params.applicationId,
    interviewerId: user.id,
    rating: body.rating,
    recommendation: body.recommendation,
    comments,
    submittedAt: timestamp(),
  });
  return {
    status: 200,
    body: { assessment: assessmentView(store, params.applicationId) },
  };
}

export function registerRoutes(register) {
  register(
    'GET',
    '/api/me/interviews',
    requireRole('Interviewer', listInterviews),
  );
  register(
    'PUT',
    '/api/me/interviews/:applicationId/assessment',
    requireRole('Interviewer', submitAssessment),
  );
}
