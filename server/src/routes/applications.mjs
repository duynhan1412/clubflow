// C5 apply and the CV download — docs/api/04-applications.md.
import { Router } from 'express';
import multer from 'multer';
import { timestamp, today } from '../config/clock.mjs';
import {
  existingApplicationId,
  findApplication,
  findPublishedCampaign,
  insertApplication,
} from '../db/applications.mjs';
import { lockCampaign } from '../db/campaigns.mjs';
import { transaction } from '../db/pool.mjs';
import {
  applicantDetail,
  isConfirmedAssignment,
} from '../http/application-views.mjs';
import { ApiError, notFound, validationError } from '../http/errors.mjs';
import { isRecord, readQuery, throwIfAny } from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';
import {
  displayFilename,
  isPdf,
  readCv,
  removeCv,
  saveCv,
} from '../storage/cvs.mjs';

const maxCvBytes = 5 * 1024 * 1024;
const applyFields = [
  'positionId',
  'studentId',
  'major',
  'year',
  'phone',
  'experience',
  'skills',
  'statement',
  'availabilitySlotIds',
];

// The CV stays in memory until every check passes, so a refused file is never written to disk.
// Busboy reports the limit once a file reaches fileSize, so allow one byte more and compare below.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxCvBytes + 1, files: 1, fields: 40, fieldSize: 20_000 },
}).single('cv');

export const applicationNotFound = () =>
  notFound('APPLICATION_NOT_FOUND', 'Application not found.');

const values = (value) => (value === undefined ? [] : [].concat(value));
const countWords = (text) =>
  text.trim() ? text.trim().split(/\s+/u).length : 0;

function readApplication(body, file, campaign) {
  if (!isRecord(body))
    throw validationError({
      body: 'Send the application as multipart/form-data.',
    });
  const fieldErrors = {};
  const single = (name) => {
    const list = values(body[name]);
    if (list.length > 1) fieldErrors[name] = 'Send this field once.';
    return list[0];
  };
  for (const name of Object.keys(body)) {
    if (!applyFields.includes(name))
      fieldErrors[name] = 'This field is not supported.';
  }

  const positionId = single('positionId');
  if (!campaign.position_ids.includes(positionId))
    fieldErrors.positionId = 'Choose a position in this campaign.';
  const studentId = single('studentId') ?? '';
  if (!/^\d{8}$/.test(studentId))
    fieldErrors.studentId = 'Enter an 8-digit student ID.';
  const major = (single('major') ?? '').trim();
  if (!major || major.length > 100)
    fieldErrors.major = 'Enter your major (up to 100 characters).';
  const year = (single('year') ?? '').trim();
  if (!/^[1-6]$/.test(year)) fieldErrors.year = 'Choose a year from 1 to 6.';
  const phone = single('phone') ?? '';
  if (!/^0\d{9}$/.test(phone))
    fieldErrors.phone = 'Enter a 10-digit phone number starting with 0.';
  const experience = single('experience') ?? '';
  if (experience.length > 1000)
    fieldErrors.experience = 'Use at most 1000 characters.';
  const skills = single('skills') ?? '';
  if (skills.length > 500) fieldErrors.skills = 'Use at most 500 characters.';
  const statement = single('statement') ?? '';
  const words = countWords(statement);
  if (words < 1 || words > 300)
    fieldErrors.statement = 'Write a motivation statement of 1 to 300 words.';

  const slotIds = values(body.availabilitySlotIds);
  if (!slotIds.length)
    fieldErrors.availabilitySlotIds =
      'Choose at least one available time slot.';
  else if (
    new Set(slotIds).size !== slotIds.length ||
    slotIds.some((id) => !campaign.slot_ids.includes(id))
  ) {
    fieldErrors.availabilitySlotIds =
      'Choose each time slot once from the campaign list.';
  }

  if (!file?.buffer?.length) fieldErrors.cv = 'Attach your CV as a PDF file.';
  else if (!isPdf(file.buffer)) fieldErrors.cv = 'The CV must be a PDF file.';

  throwIfAny(fieldErrors);
  return {
    positionId,
    studentId,
    major,
    year: Number(year),
    phone,
    experience,
    skills,
    statement,
    slotIds,
  };
}

async function apply(req, res) {
  readQuery(req);
  const campaignId = req.params.campaignId;
  let cvStorageKey;
  let application;
  try {
    application = await transaction(async (client) => {
      // Re-read intake, confirmation and references after taking the same lock as C9.
      const locked = await lockCampaign(client, campaignId);
      const campaign =
        locked && (await findPublishedCampaign(client, campaignId));
      if (!campaign)
        throw notFound('CAMPAIGN_NOT_FOUND', 'Campaign not found.');

      // R3: a duplicate names the first application even after closing.
      const positionId = values(req.body?.positionId)[0];
      const existing =
        positionId &&
        (await existingApplicationId(
          client,
          campaign.id,
          positionId,
          req.user.id,
        ));
      if (existing)
        throw new ApiError(
          409,
          'APPLICATION_ALREADY_EXISTS',
          'You already applied for this position.',
          {},
          [existing],
        );

      const date = today();
      if (
        !(campaign.opens_on <= date && date <= campaign.closes_on) ||
        campaign.confirmed
      )
        throw new ApiError(
          409,
          'CAMPAIGN_CLOSED',
          'This campaign is not accepting applications.',
        );

      // R2: every field and the CV are checked before anything is stored.
      const input = readApplication(req.body, req.file, campaign);
      cvStorageKey = await saveCv(req.file.buffer);
      const id = await insertApplication(client, {
        ...input,
        campaignId: campaign.id,
        applicantId: req.user.id,
        submittedAt: timestamp(date),
        cvFilename: displayFilename(req.file.originalname),
        cvStorageKey,
        cvSize: req.file.size,
      });
      return applicantDetail(await findApplication(id, client));
    });
  } catch (error) {
    if (cvStorageKey) await removeCv(cvStorageKey);
    throw error;
  }
  res.status(201).json({ application });
}

async function downloadCv(req, res) {
  readQuery(req);
  const application = await findApplication(req.params.applicationId);
  if (!application) throw applicationNotFound();
  // S4: an interviewer opens only the CV of an interview assigned to them in a Confirmed schedule.
  if (req.user.role === 'Interviewer') {
    if (
      !isConfirmedAssignment(application) ||
      application.interviewer_id !== req.user.id
    ) {
      throw applicationNotFound();
    }
  }
  const data = await readCv(application.cv_storage_key);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="${displayFilename(application.cv_original_filename)}"`,
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(data);
}

export const applicationsRouter = Router();

applicationsRouter.post(
  '/campaigns/:campaignId/applications',
  authenticate,
  requireRole('Applicant'),
  upload,
  apply,
);
applicationsRouter.get(
  '/applications/:applicationId/cv',
  authenticate,
  requireRole('Executive', 'Interviewer'),
  downloadCv,
);
