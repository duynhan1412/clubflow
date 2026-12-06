import { Router, json } from 'express';
import {
  findCampaignById,
  isScheduleConfirmed,
  lockCampaign,
} from '../db/campaigns.mjs';
import { findInterviewSetup } from '../db/interview-setup.mjs';
import { transaction } from '../db/pool.mjs';
import {
  confirmDraft,
  findSavedSchedule,
  listSchedulingApplications,
  replaceDraft,
} from '../db/schedules.mjs';
import { readCampaignId } from '../http/campaign-validation.mjs';
import { ApiError, notFound, validationError } from '../http/errors.mjs';
import { readDraftRows } from '../http/schedule-validation.mjs';
import { readQuery } from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';
import {
  generateDraft,
  scheduleView,
  schedulingContext,
} from '../scheduling.mjs';

const campaignNotFound = () =>
  notFound('CAMPAIGN_NOT_FOUND', 'Campaign not found.');
const parseJson = json({ limit: '100kb', strict: false });
const parseError = Symbol('schedule JSON parse error');

function captureJson(req, res, next) {
  parseJson(req, res, (error) => {
    req[parseError] = error;
    next();
  });
}

function checkBodylessRequest(req) {
  if (Number(req.get('content-length')) > 0 || req.get('transfer-encoding'))
    throw validationError({ body: 'Omit the request body.' });
}

async function loadContext(client, campaign) {
  const setup = await findInterviewSetup(campaign.id, client);
  const applications = await listSchedulingApplications(client, campaign.id);
  return schedulingContext(campaign, setup, applications);
}

function readSchedule(req) {
  const id = readCampaignId(req);
  return transaction(async (client) => {
    // All parts of a read, including the stored rows and live setup, use one snapshot.
    await client.query(
      'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY',
    );
    const campaign = await findCampaignById(id, { client });
    if (!campaign) throw campaignNotFound();
    readQuery(req);
    checkBodylessRequest(req);
    const context = await loadContext(client, campaign);
    return scheduleView(context, await findSavedSchedule(client, id));
  });
}

async function getSchedule(req, res) {
  res.json(await readSchedule(req));
}

function writeSchedule(req, checkBody, write) {
  const id = readCampaignId(req);
  return transaction(async (client) => {
    if (!(await lockCampaign(client, id))) throw campaignNotFound();
    if (await isScheduleConfirmed(client, id))
      throw new ApiError(
        409,
        'CAMPAIGN_LOCKED',
        'The confirmed campaign is read-only.',
      );

    readQuery(req);
    checkBody(req);
    // Campaign, setup, application and screening writes all take this campaign lock.
    const context = await loadContext(
      client,
      await findCampaignById(id, { client }),
    );
    return write(client, context);
  });
}

function writeDraft(req, checkBody, readRows) {
  return writeSchedule(req, checkBody, async (client, context) => {
    const suppliedRows = readRows?.(context);
    if (!context.setupValid)
      throw new ApiError(
        409,
        'INTERVIEW_SETUP_INCOMPLETE',
        'Configure a valid interview date, window and duration first.',
        context.setupErrors,
      );
    const rows = suppliedRows ?? generateDraft(context);
    await replaceDraft(client, context.campaign.id, rows);
    return scheduleView(context, { confirmedAt: null, rows });
  });
}

async function saveSchedule(req, res) {
  const view = await writeDraft(
    req,
    (request) => {
      if (request[parseError]) throw request[parseError];
    },
    (context) => readDraftRows(req, context),
  );
  res.json(view);
}

async function generateSchedule(req, res) {
  res.json(await writeDraft(req, checkBodylessRequest));
}

async function confirmSchedule(req, res) {
  const view = await writeSchedule(
    req,
    checkBodylessRequest,
    async (client, context) => {
      const { campaign, setupErrors } = context;
      const saved = await findSavedSchedule(client, campaign.id);
      const { summary } = scheduleView(context, saved);
      if (!summary.canConfirm) {
        const fieldErrors = { ...setupErrors };
        if (campaign.status !== 'Published')
          fieldErrors.campaignStatus =
            'Publish the campaign before confirming its schedule.';
        if (!summary.applicationsClosed)
          fieldErrors.closesOn =
            'Applications must be closed before confirming the schedule.';
        if (!summary.allApplicationsReviewed)
          fieldErrors.applications =
            'Review every application before confirming the schedule.';
        if (!saved)
          fieldErrors.schedule = 'Save or generate a draft schedule first.';

        const message = Object.keys(fieldErrors).length
          ? 'Resolve the highlighted conditions before confirming.'
          : 'Resolve the listed applications before confirming.';
        throw new ApiError(
          409,
          'SCHEDULE_CONFIRMATION_BLOCKED',
          message,
          fieldErrors,
          summary.blockingApplicationIds,
        );
      }

      const confirmedAt = await confirmDraft(client, campaign.id);
      return scheduleView(context, { ...saved, confirmedAt });
    },
  );
  res.json(view);
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function exportSchedule(req, res) {
  const { schedule } = await readSchedule(req);
  if (!schedule)
    throw notFound(
      'SCHEDULE_NOT_FOUND',
      'Save or generate a draft schedule first.',
    );
  const lines = [
    'applicationId,applicantName,positionTitle,date,start,end,interviewerName,roomName,status,reason',
  ];
  for (const row of schedule.rows) {
    lines.push(
      [
        row.applicationId,
        row.applicantName,
        row.positionTitle,
        schedule.date,
        row.time?.start,
        row.time?.end,
        row.interviewerName,
        row.roomName,
        row.status,
        row.reason,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  const filename = `${schedule.campaignId.replace(/[^A-Za-z0-9_-]/gu, '_')}-schedule.csv`;
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
  res.send(`${lines.join('\r\n')}\r\n`);
}

export const schedulesRouter = Router();
const path = '/executive/campaigns/:campaignId/schedule';
const executive = [authenticate, requireRole('Executive')];
schedulesRouter.get(path, executive, getSchedule);
schedulesRouter.put(path, executive, captureJson, saveSchedule);
schedulesRouter.post(`${path}/generate`, executive, generateSchedule);
schedulesRouter.post(`${path}/confirm`, executive, confirmSchedule);
schedulesRouter.get(`${path}/export`, executive, exportSchedule);
schedulesRouter.use((error, req, res, next) => {
  next(
    error instanceof URIError && error.status === 400
      ? validationError({ campaignId: 'Enter a campaign ID.' })
      : error,
  );
});
