// C11 — docs/api/07-results.md and 08-notifications.md: Pass/Fail per application, publication, notifications.
import { Router } from 'express';
import { timestamp, toLocalIso } from '../config/clock.mjs';
import {
  findApplication,
  findCampaign,
  isCampaignConfirmed,
} from '../db/applications.mjs';
import {
  findResult,
  listApplicantNotifications,
  publishResults,
  saveResult,
} from '../db/outcomes.mjs';
import { transaction } from '../db/pool.mjs';
import { ApiError, notFound } from '../http/errors.mjs';
import {
  readObjectBody,
  readQuery,
  requireNoBody,
  throwIfAny,
} from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';
import { applicationNotFound } from './applications.mjs';

const notConfirmed = () =>
  new ApiError(
    409,
    'SCHEDULE_NOT_CONFIRMED',
    'Confirm the interview schedule before publishing results.',
  );
const alreadyPublished = (id) =>
  new ApiError(
    409,
    'RESULT_ALREADY_PUBLISHED',
    'This result has already been published.',
    {},
    [id],
  );

function resultView(row) {
  return {
    applicationId: row.application_id,
    value: row.value,
    recordedAt: toLocalIso(row.recorded_at),
    publishedAt: toLocalIso(row.published_at),
  };
}

export const resultsRouter = Router();
const executive = [authenticate, requireRole('Executive')];

resultsRouter.put(
  '/executive/applications/:applicationId/result',
  ...executive,
  async (req, res) => {
    readQuery(req);
    const application = await findApplication(req.params.applicationId);
    if (!application) throw applicationNotFound();
    if (!(await isCampaignConfirmed(application.campaign_id)))
      throw notConfirmed();
    if (application.status !== 'Shortlisted') {
      throw new ApiError(
        409,
        'APPLICATION_NOT_SHORTLISTED',
        'Only Shortlisted applications receive a result.',
        {},
        [application.id],
      );
    }
    if ((await findResult(application.id))?.published_at)
      throw alreadyPublished(application.id);

    const fieldErrors = {};
    const body = readObjectBody(req, ['result'], fieldErrors);
    if (body.result !== 'Pass' && body.result !== 'Fail')
      fieldErrors.result = 'Choose Pass or Fail.';
    throwIfAny(fieldErrors);

    // R8: the result row is keyed by this application only; A01 and A02 never share one.
    const saved = await saveResult(application.id, body.result, timestamp());
    if (!saved) throw alreadyPublished(application.id);
    res.json({ result: resultView(saved) });
  },
);

resultsRouter.post(
  '/executive/campaigns/:campaignId/results/publish',
  ...executive,
  async (req, res) => {
    readQuery(req);
    requireNoBody(req);
    const campaign = await findCampaign(req.params.campaignId);
    if (!campaign) throw notFound('CAMPAIGN_NOT_FOUND', 'Campaign not found.');
    if (!(await isCampaignConfirmed(campaign.id))) throw notConfirmed();
    const published = await transaction((client) =>
      publishResults(client, campaign.id, timestamp()),
    );
    res.json({
      publishedApplicationIds: published,
      notificationsCreated: published.length,
    });
  },
);

resultsRouter.get(
  '/me/notifications',
  authenticate,
  requireRole('Applicant'),
  async (req, res) => {
    readQuery(req);
    const rows = await listApplicantNotifications(req.user.id);
    res.json({
      notifications: rows.map((row) => ({
        id: `N${row.id}`,
        applicationId: row.application_id,
        positionTitle: row.position_title,
        message: row.message,
        createdAt: toLocalIso(row.created_at),
      })),
    });
  },
);
