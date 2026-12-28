import { Router } from 'express';
import { timeZone, today } from '../config/clock.mjs';
import {
  findCampaignById,
  findIntakeConflict,
  findRemovedQualifications,
  insertDraft,
  isScheduleConfirmed,
  listCampaignApplicationIds,
  listCampaignSummaries,
  lockCampaign,
  lockCampaignPositions,
  lockPublication,
  publishDraft,
  replaceDepartments,
  selectPublicCampaign,
  updateCampaignContent,
} from '../db/campaigns.mjs';
import {
  findInterviewSetup,
  replaceAvailabilitySlots,
  saveInterviewSetup,
} from '../db/interview-setup.mjs';
import { transaction } from '../db/pool.mjs';
import {
  makeAvailabilitySlots,
  readCampaignBody,
  readCampaignId,
  readInterviewSetupBody,
  validatePublication,
} from '../http/campaign-validation.mjs';
import { ApiError, notFound, validationError } from '../http/errors.mjs';
import { readQuery } from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';

const parseError = Symbol('campaign JSON parse error');
const campaignNotFound = () =>
  notFound('CAMPAIGN_NOT_FOUND', 'Campaign not found.');

function checkRequest(req) {
  readQuery(req);
  if (req[parseError]) throw req[parseError];
}

function checkBodylessRequest(req) {
  checkRequest(req);
  if (
    req.body !== undefined ||
    Number(req.get('content-length')) > 0 ||
    req.get('transfer-encoding')
  )
    throw validationError({ body: 'Omit the request body.' });
}

function publicView({
  id,
  name,
  hostClub,
  description,
  instructions,
  status,
  opensOn,
  closesOn,
  interviewDate,
  departments,
  availabilitySlots,
}) {
  return {
    id,
    name,
    hostClub,
    description,
    instructions,
    status,
    opensOn,
    closesOn,
    interviewDate,
    timeZone,
    departments,
    availabilitySlots,
  };
}

function executiveView(campaign) {
  const { interviewWindow, durationMinutes, roomIds } = campaign;
  return { ...publicView(campaign), interviewWindow, durationMinutes, roomIds };
}

async function listPublic(req, res) {
  checkBodylessRequest(req);
  const campaign = await selectPublicCampaign(today());
  res.json({ campaigns: campaign ? [publicView(campaign)] : [] });
}

async function getPublic(req, res) {
  checkBodylessRequest(req);
  const campaign = await findCampaignById(readCampaignId(req), {
    publishedOnly: true,
  });
  if (!campaign) throw campaignNotFound();
  res.json({ campaign: publicView(campaign) });
}

async function listExecutive(req, res) {
  checkBodylessRequest(req);
  res.json({ campaigns: await listCampaignSummaries() });
}

async function getExecutive(req, res) {
  const campaign = await findCampaignById(readCampaignId(req));
  if (!campaign) throw campaignNotFound();
  checkBodylessRequest(req);
  res.json({ campaign: executiveView(campaign) });
}

async function createCampaign(req, res) {
  checkRequest(req);
  const input = {
    name: '',
    hostClub: '',
    description: '',
    instructions: '',
    opensOn: null,
    closesOn: null,
    departments: [],
    ...readCampaignBody(req, true),
  };
  const campaign = await transaction(async (client) => {
    if (!(await insertDraft(client, input)))
      throw new ApiError(
        409,
        'CAMPAIGN_ID_CONFLICT',
        'The campaign ID already exists.',
      );
    await replaceDepartments(client, input.id, input.departments);
    return findCampaignById(input.id, { client });
  });
  res.status(201).json({ campaign: executiveView(campaign) });
}

async function editableCampaign(client, id) {
  if (!(await lockCampaign(client, id))) throw campaignNotFound();
  if (await isScheduleConfirmed(client, id))
    throw new ApiError(
      409,
      'CAMPAIGN_LOCKED',
      'The confirmed campaign is read-only.',
    );
  return findCampaignById(id, { client });
}

async function checkIntake(client, campaign, firstPublication) {
  const conflict = await findIntakeConflict(
    client,
    campaign,
    firstPublication ? today() : null,
  );
  if (conflict?.has_overlap) {
    const message = `Choose a period that does not overlap ${conflict.id}.`;
    throw new ApiError(
      409,
      'ACTIVE_CAMPAIGN_EXISTS',
      'The application period overlaps another published campaign.',
      {
        opensOn: message,
        closesOn: message,
      },
    );
  }
  if (conflict)
    throw new ApiError(
      409,
      'ACTIVE_CAMPAIGN_EXISTS',
      'Another published campaign is currently accepting applications.',
    );
}

async function checkDepartmentReferences(client, campaign) {
  const ids = campaign.departments.flatMap(({ positions }) =>
    positions.map(({ id }) => id),
  );
  await lockCampaignPositions(client, campaign.id);
  const applicationIds = await listCampaignApplicationIds(
    client,
    campaign.id,
    ids,
  );
  if (applicationIds.length) {
    const message = 'Keep positions that already have applications.';
    throw new ApiError(
      409,
      'REFERENCED_DATA_LOCKED',
      message,
      { departments: message },
      applicationIds,
    );
  }
  const assignedIds = await findRemovedQualifications(client, campaign.id, ids);
  if (assignedIds.length) {
    const message =
      'Remove the interviewer assignments in Interview Setup before removing these positions.';
    throw new ApiError(409, 'REFERENCED_DATA_LOCKED', message, {
      departments: `${message} Position IDs: ${assignedIds.join(', ')}.`,
    });
  }
}

async function patchCampaign(req, res) {
  const id = readCampaignId(req);
  const campaign = await transaction(async (client) => {
    await lockPublication(client);
    const previous = await editableCampaign(client, id);
    checkRequest(req);
    const edits = readCampaignBody(req);
    if (!Object.keys(edits).length) return previous;
    const updated = { ...previous, ...edits };
    const published = previous.status === 'Published';
    if (published) validatePublication(updated);
    if (edits.departments) await checkDepartmentReferences(client, updated);
    if (published) await checkIntake(client, updated, false);
    await updateCampaignContent(client, updated);
    if (edits.departments)
      await replaceDepartments(client, id, updated.departments);
    return findCampaignById(id, { client });
  });
  res.json({ campaign: executiveView(campaign) });
}

async function publishCampaign(req, res) {
  const id = readCampaignId(req);
  const campaign = await transaction(async (client) => {
    await lockPublication(client);
    const draft = await editableCampaign(client, id);
    checkBodylessRequest(req);
    if (draft.status === 'Published') return draft;
    validatePublication(draft);
    await checkIntake(client, draft, true);
    await publishDraft(client, id);
    return { ...draft, status: 'Published' };
  });
  res.json({ campaign: executiveView(campaign) });
}

async function getSetup(req, res) {
  const setup = await findInterviewSetup(readCampaignId(req));
  if (!setup) throw campaignNotFound();
  checkBodylessRequest(req);
  res.json({ interviewSetup: setup });
}

async function putSetup(req, res) {
  const id = readCampaignId(req);
  const setup = await transaction(async (client) => {
    const campaign = await editableCampaign(client, id);
    checkRequest(req);
    const input = readInterviewSetupBody(
      req,
      campaign,
      await findInterviewSetup(id, client),
    );
    await lockCampaignPositions(client, id);
    const applicationIds = await listCampaignApplicationIds(client, id);
    if (applicationIds.length && input.interviewDate !== campaign.interviewDate)
      throw new ApiError(
        409,
        'REFERENCED_DATA_LOCKED',
        'Applicants chose their availability for the current interview date.',
        {
          interviewDate:
            'The interview date cannot change after applications are submitted.',
        },
        applicationIds,
      );
    if (campaign.status === 'Published')
      validatePublication({ ...campaign, interviewDate: input.interviewDate });
    await saveInterviewSetup(client, id, input);
    if (!applicationIds.length) {
      const slots = makeAvailabilitySlots(
        input.interviewWindow,
        input.durationMinutes,
      );
      await replaceAvailabilitySlots(client, id, slots);
    }
    return findInterviewSetup(id, client);
  });
  res.json({ interviewSetup: setup });
}

export function createCampaignsRouter(parseJson) {
  const router = Router();
  const path = '/executive/campaigns/:campaignId';
  // Parse before opening a transaction, but report validation errors after the write lock check.
  const captureJson = (req, res, next) => {
    parseJson(req, res, (error) => {
      req[parseError] = error;
      next();
    });
  };
  const executive = [authenticate, requireRole('Executive'), captureJson];
  router.get('/campaigns', captureJson, listPublic);
  router.get('/campaigns/:campaignId', captureJson, getPublic);
  router.get('/executive/campaigns', executive, listExecutive);
  router.post('/executive/campaigns', executive, createCampaign);
  router.get(path, executive, getExecutive);
  router.patch(path, executive, patchCampaign);
  router.post(`${path}/publish`, executive, publishCampaign);
  router.get(`${path}/interview-setup`, executive, getSetup);
  router.put(`${path}/interview-setup`, executive, putSetup);
  router.use((error, req, res, next) => {
    next(
      error instanceof URIError && error.status === 400
        ? validationError({ campaignId: 'Enter a campaign ID.' })
        : error,
    );
  });
  return router;
}
