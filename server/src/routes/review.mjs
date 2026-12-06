// C7 — Executive application review (docs/api/04-applications.md): list, CSV, detail, decision and note.
import { Router } from 'express';
import {
  campaignPositionExists,
  findApplication,
  findAssessment,
  findCampaign,
  listCampaignApplications,
  otherApplicationIds,
  updateScreening,
} from '../db/applications.mjs';
import { isScheduleConfirmed, lockCampaign } from '../db/campaigns.mjs';
import { transaction } from '../db/pool.mjs';
import { executiveDetail, executiveRow } from '../http/application-views.mjs';
import { ApiError, notFound } from '../http/errors.mjs';
import { readObjectBody, readQuery, throwIfAny } from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';
import { applicationNotFound } from './applications.mjs';

const statuses = ['Submitted', 'Shortlisted', 'Rejected'];
const decisions = ['Shortlisted', 'Rejected'];
const parseError = Symbol('screening JSON parse error');
// S1: sorting is chosen from this list; a sort value is never placed in a query.
const sorts = {
  submittedAt: (a, b) => a.submittedAt.localeCompare(b.submittedAt),
  applicantName: (a, b) => collator.compare(a.applicantName, b.applicantName),
};
const collator = new Intl.Collator('vi');
const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

async function readFilters(query, campaignId, paged) {
  const fieldErrors = {};
  const search = query.search ?? '';
  if (search.length > 100)
    fieldErrors['query.search'] = 'Use at most 100 characters.';
  const { status, positionId } = query;
  if (status !== undefined && !statuses.includes(status)) {
    fieldErrors['query.status'] =
      'Filter by Submitted, Shortlisted or Rejected.';
  }
  if (
    positionId !== undefined &&
    !(await campaignPositionExists(campaignId, positionId))
  ) {
    fieldErrors['query.positionId'] = 'Choose a position in this campaign.';
  }
  const sort = query.sort ?? 'submittedAt';
  if (!Object.hasOwn(sorts, sort.replace(/^-/, ''))) {
    fieldErrors['query.sort'] =
      'Sort by submittedAt, -submittedAt, applicantName or -applicantName.';
  }
  let page = 1;
  let pageSize = 10;
  if (paged) {
    if (query.page !== undefined) {
      if (/^\d+$/.test(query.page) && Number(query.page) >= 1)
        page = Number(query.page);
      else fieldErrors['query.page'] = 'Use a whole number from 1.';
    }
    if (query.pageSize !== undefined) {
      const size = Number(query.pageSize);
      if (/^\d+$/.test(query.pageSize) && size >= 1 && size <= 50)
        pageSize = size;
      else fieldErrors['query.pageSize'] = 'Use a whole number from 1 to 50.';
    }
  }
  throwIfAny(fieldErrors);
  return {
    search: fold(search.trim()),
    status,
    positionId,
    sort,
    page,
    pageSize,
  };
}

function filterAndSort(rows, filters) {
  const direction = filters.sort.startsWith('-') ? -1 : 1;
  const compare = sorts[filters.sort.replace(/^-/, '')];
  return rows
    .map(executiveRow)
    .filter((row) => !filters.status || row.status === filters.status)
    .filter(
      (row) => !filters.positionId || row.positionId === filters.positionId,
    )
    .filter(
      (row) =>
        !filters.search ||
        fold(row.applicantName).includes(filters.search) ||
        fold(row.id).includes(filters.search),
    )
    .sort((a, b) => compare(a, b) * direction || a.id.localeCompare(b.id));
}

async function campaignFrom(req) {
  const campaign = await findCampaign(req.params.campaignId);
  if (!campaign) throw notFound('CAMPAIGN_NOT_FOUND', 'Campaign not found.');
  return campaign;
}

async function list(req, res) {
  const query = readQuery(req, [
    'search',
    'status',
    'positionId',
    'sort',
    'page',
    'pageSize',
  ]);
  const campaign = await campaignFrom(req);
  const filters = await readFilters(query, campaign.id, true);
  const all = await listCampaignApplications(campaign.id);
  const rows = filterAndSort(all, filters);
  const start = (filters.page - 1) * filters.pageSize;
  res.json({
    applications: rows.slice(start, start + filters.pageSize),
    statistics: {
      totalApplications: all.length,
      applicants: new Set(all.map((row) => row.applicant_id)).size,
      submitted: all.filter((row) => row.status === 'Submitted').length,
      shortlisted: all.filter((row) => row.status === 'Shortlisted').length,
      rejected: all.filter((row) => row.status === 'Rejected').length,
    },
    pagination: {
      page: filters.page,
      pageSize: filters.pageSize,
      totalItems: rows.length,
      totalPages: Math.ceil(rows.length / filters.pageSize),
    },
  });
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function exportCsv(req, res) {
  const query = readQuery(req, ['search', 'status', 'positionId', 'sort']);
  const campaign = await campaignFrom(req);
  const filters = await readFilters(query, campaign.id, false);
  const all = await listCampaignApplications(campaign.id);
  const studentIds = new Map(all.map((row) => [row.id, row.student_id]));
  const lines = [
    [
      'applicationId',
      'applicantName',
      'studentId',
      'positionTitle',
      'submittedAt',
      'status',
    ].join(','),
  ];
  for (const row of filterAndSort(all, filters)) {
    lines.push(
      [
        row.id,
        row.applicantName,
        studentIds.get(row.id),
        row.positionTitle,
        row.submittedAt,
        row.status,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  const filename = `${campaign.id.replace(/[^A-Za-z0-9_-]/g, '_')}-applications.csv`;
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
  res.send(`${lines.join('\r\n')}\r\n`);
}

async function detailOf(row) {
  return executiveDetail(row, {
    otherApplicationIds: await otherApplicationIds(row),
    assessment: await findAssessment(row.id),
  });
}

async function detail(req, res) {
  readQuery(req);
  const row = await findApplication(req.params.applicationId);
  if (!row) throw applicationNotFound();
  res.json({ application: await detailOf(row) });
}

async function decide(req, res) {
  const saved = await transaction(async (client) => {
    const row = await findApplication(req.params.applicationId, client);
    if (!row || !(await lockCampaign(client, row.campaign_id)))
      throw applicationNotFound();
    if (await isScheduleConfirmed(client, row.campaign_id))
      throw new ApiError(
        409,
        'CAMPAIGN_LOCKED',
        'The confirmed campaign is read-only.',
      );

    readQuery(req);
    if (req[parseError]) throw req[parseError];
    const fieldErrors = {};
    const body = readObjectBody(req, ['status', 'internalNote'], fieldErrors);
    if ('status' in body && !decisions.includes(body.status))
      fieldErrors.status = 'Choose Shortlisted or Rejected.';
    if (
      'internalNote' in body &&
      (typeof body.internalNote !== 'string' || body.internalNote.length > 2000)
    ) {
      fieldErrors.internalNote = 'Write a note of at most 2000 characters.';
    }
    throwIfAny(fieldErrors);
    // R4: the update names one application id, so A01 and A02 change independently.
    await updateScreening(client, row.id, {
      status: body.status,
      internalNote: body.internalNote,
    });
    return findApplication(row.id, client);
  });
  res.json({ application: await detailOf(saved) });
}

export function createReviewRouter(parseJson) {
  const router = Router();
  const executive = [authenticate, requireRole('Executive')];
  function captureJson(req, res, next) {
    parseJson(req, res, (error) => {
      req[parseError] = error;
      next();
    });
  }
  router.get('/executive/campaigns/:campaignId/applications', executive, list);
  router.get(
    '/executive/campaigns/:campaignId/applications/export',
    executive,
    exportCsv,
  );
  router.get('/executive/applications/:applicationId', executive, detail);
  router.patch(
    '/executive/applications/:applicationId',
    executive,
    captureJson,
    decide,
  );
  return router;
}
