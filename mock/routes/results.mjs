// C11 handlers (docs/api/07-results.md, docs/api/08-notifications.md).
import {
  applicationNotFound,
  campaignNotFound,
  checkQuery,
  confirmedSchedule,
  error,
  findPosition,
  invalid,
  isRecord,
  requireRole,
  timestamp,
} from '../lib/common.mjs';

const notConfirmed = () =>
  error(
    409,
    'SCHEDULE_NOT_CONFIRMED',
    'Confirm the interview schedule before publishing results.',
  );

function resultView(result) {
  const { applicationId, value, recordedAt, publishedAt } = result;
  return { applicationId, value, recordedAt, publishedAt };
}

function recordResult({ store, params, query, body }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const application = store.applications.find(
    (item) => item.id === params.applicationId,
  );
  if (!application) return applicationNotFound();
  if (!confirmedSchedule(store, application.campaignId)) return notConfirmed();
  if (application.status !== 'Shortlisted') {
    return error(
      409,
      'APPLICATION_NOT_SHORTLISTED',
      'Only Shortlisted applications receive a result.',
      {},
      [application.id],
    );
  }
  const existing = store.results.find(
    (item) => item.applicationId === application.id,
  );
  if (existing?.publishedAt) {
    return error(
      409,
      'RESULT_ALREADY_PUBLISHED',
      'This result has already been published.',
      {},
      [application.id],
    );
  }
  if (!isRecord(body)) return invalid({ body: 'Send a JSON object.' });
  const errors = {};
  for (const key of Object.keys(body))
    if (key !== 'result') errors[key] = 'This field is not supported.';
  if (body.result !== 'Pass' && body.result !== 'Fail')
    errors.result = 'Choose Pass or Fail.';
  if (Object.keys(errors).length) return invalid(errors);

  const result = existing ?? {
    applicationId: application.id,
    publishedAt: null,
  };
  result.value = body.result;
  result.recordedAt = timestamp();
  if (!existing) store.results.push(result);
  return { status: 200, body: { result: resultView(result) } };
}

function publishResults({ store, params, query, body, mode }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  if (body !== undefined) return invalid({ body: 'Omit the request body.' });
  const campaign = store.campaigns.find(
    (item) => item.id === params.campaignId,
  );
  if (!campaign) return campaignNotFound();
  if (!confirmedSchedule(store, campaign.id)) return notConfirmed();

  const applications = new Map(
    store.applications
      .filter((item) => item.campaignId === campaign.id)
      .map((item) => [item.id, item]),
  );
  const pending = store.results
    .filter((item) => applications.has(item.applicationId) && !item.publishedAt)
    .sort((a, b) => a.applicationId.localeCompare(b.applicationId));
  const publishedAt = timestamp();
  for (const result of pending) {
    result.publishedAt = publishedAt;
    const application = applications.get(result.applicationId);
    const positionTitle =
      findPosition(campaign, application.positionId)?.title ?? '';
    store.notifications.push({
      id: `N${store.notifications.length + 1}`,
      applicantId: application.applicantId,
      applicationId: application.id,
      positionTitle,
      message: `Kết quả đơn ${application.id} (${positionTitle}) đã được công bố: ${result.value}.`,
      createdAt: publishedAt,
    });
  }
  const empty = mode === 'empty';
  return {
    status: 200,
    body: {
      publishedApplicationIds: pending.map((item) => item.applicationId),
      notificationsCreated: empty ? 0 : pending.length,
    },
  };
}

function listNotifications({ store, user, query }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const notifications = store.notifications
    .filter((item) => item.applicantId === user.id)
    .sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) ||
        a.applicationId.localeCompare(b.applicationId),
    )
    .map(({ id, applicationId, positionTitle, message, createdAt }) => ({
      id,
      applicationId,
      positionTitle,
      message,
      createdAt,
    }));
  return { status: 200, body: { notifications } };
}

export function registerRoutes(register) {
  register(
    'PUT',
    '/api/executive/applications/:applicationId/result',
    requireRole('Executive', recordResult),
  );
  register(
    'POST',
    '/api/executive/campaigns/:campaignId/results/publish',
    requireRole('Executive', publishResults),
  );
  register(
    'GET',
    '/api/me/notifications',
    requireRole('Applicant', listNotifications),
  );
}
