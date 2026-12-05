// C5/C6/C7 and CV handlers (docs/api/04-applications.md).
import {
  accountName,
  applicationNotFound,
  campaignLocked,
  campaignNotFound,
  checkQuery,
  compareText,
  confirmedRow,
  confirmedSchedule,
  csvCell,
  demoPdf,
  error,
  findPosition,
  invalid,
  isDate,
  isRecord,
  mockDate,
  publishedResult,
  requireRole,
  roomName,
  timestamp,
} from '../lib/common.mjs';

const maxCvBytes = 5 * 1024 * 1024;
const decisions = ['Shortlisted', 'Rejected'];
const statuses = ['Submitted', ...decisions];
const sorts = [
  'submittedAt',
  '-submittedAt',
  'applicantName',
  '-applicantName',
];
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

const findCampaign = (store, id) =>
  store.campaigns.find((campaign) => campaign.id === id);
const findApplication = (store, id) =>
  store.applications.find((application) => application.id === id);
const positionTitle = (store, application) =>
  findPosition(
    findCampaign(store, application.campaignId),
    application.positionId,
  )?.title ?? '';

function interviewView(store, application) {
  const confirmed = confirmedRow(store, application);
  if (!confirmed) return null;
  const { schedule, row } = confirmed;
  return {
    date: schedule.date,
    start: row.time.start,
    end: row.time.end,
    roomName: roomName(store, row.roomId),
  };
}

function studentView(store, application) {
  const { studentId, major, year, phone } = application.student;
  return {
    name: accountName(store, application.applicantId),
    studentId,
    major,
    year,
    phone,
  };
}

function applicantSummary(store, application) {
  return {
    id: application.id,
    campaignId: application.campaignId,
    campaignName: findCampaign(store, application.campaignId)?.name ?? '',
    positionId: application.positionId,
    positionTitle: positionTitle(store, application),
    submittedAt: application.submittedAt,
    status: application.status,
    interview: interviewView(store, application),
    result: publishedResult(store, application.id),
  };
}

function applicantDetail(store, application) {
  return {
    ...applicantSummary(store, application),
    student: studentView(store, application),
    experience: application.experience,
    skills: application.skills,
    statement: application.statement,
    availabilitySlotIds: [...application.availabilitySlotIds],
    cvFilename: application.cvFilename,
  };
}

function executiveResult(store, applicationId) {
  const result = store.results.find(
    (item) => item.applicationId === applicationId,
  );
  return result
    ? { value: result.value, publishedAt: result.publishedAt }
    : null;
}

export function assessmentView(store, applicationId) {
  const assessment = store.assessments.find(
    (item) => item.applicationId === applicationId,
  );
  if (!assessment) return null;
  const { interviewerId, rating, recommendation, comments, submittedAt } =
    assessment;
  return {
    applicationId,
    interviewerId,
    interviewerName: accountName(store, interviewerId),
    rating,
    recommendation,
    comments,
    submittedAt,
  };
}

function executiveRow(store, application) {
  return {
    id: application.id,
    applicantId: application.applicantId,
    applicantName: accountName(store, application.applicantId),
    positionId: application.positionId,
    positionTitle: positionTitle(store, application),
    submittedAt: application.submittedAt,
    status: application.status,
    result: executiveResult(store, application.id),
  };
}

function executiveDetail(store, application) {
  const assessment = assessmentView(store, application.id);
  if (assessment) delete assessment.applicationId;
  return {
    id: application.id,
    campaignId: application.campaignId,
    applicantId: application.applicantId,
    student: studentView(store, application),
    positionId: application.positionId,
    positionTitle: positionTitle(store, application),
    submittedAt: application.submittedAt,
    status: application.status,
    availabilitySlotIds: [...application.availabilitySlotIds],
    cvFilename: application.cvFilename,
    experience: application.experience,
    skills: application.skills,
    statement: application.statement,
    internalNote: application.internalNote,
    otherApplicationIds: store.applications
      .filter(
        (other) =>
          other.campaignId === application.campaignId &&
          other.applicantId === application.applicantId &&
          other.id !== application.id,
      )
      .map((other) => other.id)
      .sort(),
    assessment,
    result: executiveResult(store, application.id),
  };
}

// ---- C5 apply -------------------------------------------------------------------------------

const single = (fields, name) =>
  fields[name]?.length ? fields[name][0] : undefined;
const countWords = (text) =>
  text.trim() ? text.trim().split(/\s+/u).length : 0;

function nextApplicationId(store) {
  const max = Math.max(
    0,
    ...store.applications.map((item) =>
      Number(/^A(\d+)$/.exec(item.id)?.[1] ?? 0),
    ),
  );
  return `A${String(max + 1).padStart(2, '0')}`;
}

function cvFilename(name) {
  const base = String(name ?? '')
    .split(/[\\/]/)
    .pop()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base) return 'cv.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

function validateApplication(fields, files, campaign) {
  const errors = {};
  for (const name of Object.keys(fields)) {
    if (!applyFields.includes(name))
      errors[name] = 'This field is not supported.';
  }
  for (const name of Object.keys(files)) {
    if (name !== 'cv') errors[name] = 'This file field is not supported.';
  }
  for (const name of applyFields) {
    if (name !== 'availabilitySlotIds' && (fields[name]?.length ?? 0) > 1)
      errors[name] = 'Send this field once.';
  }

  const positionId = single(fields, 'positionId');
  if (!positionId || !findPosition(campaign, positionId))
    errors.positionId = 'Choose a position in this campaign.';
  if (!/^\d{8}$/.test(single(fields, 'studentId') ?? ''))
    errors.studentId = 'Enter an 8-digit student ID.';
  const major = (single(fields, 'major') ?? '').trim();
  if (!major || major.length > 100)
    errors.major = 'Enter your major (up to 100 characters).';
  const year = single(fields, 'year') ?? '';
  if (!/^[1-6]$/.test(year.trim())) errors.year = 'Choose a year from 1 to 6.';
  if (!/^0\d{9}$/.test(single(fields, 'phone') ?? ''))
    errors.phone = 'Enter a 10-digit phone number starting with 0.';
  if ((single(fields, 'experience') ?? '').length > 1000)
    errors.experience = 'Use at most 1000 characters.';
  if ((single(fields, 'skills') ?? '').length > 500)
    errors.skills = 'Use at most 500 characters.';
  const words = countWords(single(fields, 'statement') ?? '');
  if (words < 1 || words > 300)
    errors.statement = 'Write a motivation statement of 1 to 300 words.';

  const slotIds = fields.availabilitySlotIds ?? [];
  const known = new Set(campaign.availabilitySlots.map((slot) => slot.id));
  if (!slotIds.length)
    errors.availabilitySlotIds = 'Choose at least one available time slot.';
  else if (
    new Set(slotIds).size !== slotIds.length ||
    slotIds.some((id) => !known.has(id))
  ) {
    errors.availabilitySlotIds =
      'Choose each time slot once from the campaign list.';
  }

  const cv = files.cv;
  if (!cv || !cv.data?.length) errors.cv = 'Attach your CV as a PDF file.';
  else if (cv.data.length > maxCvBytes)
    errors.cv = 'The CV must be at most 5 MB.';
  else if (cv.data.subarray(0, 5).toString('latin1') !== '%PDF-')
    errors.cv = 'The CV must be a PDF file.';
  return errors;
}

function apply({ store, user, params, query, body, headers }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const campaign = store.campaigns.find(
    (item) => item.id === params.campaignId && item.status === 'Published',
  );
  if (!campaign) return campaignNotFound();
  if (!isRecord(body) || !isRecord(body.fields) || !isRecord(body.files)) {
    return invalid({ body: 'Send the application as multipart/form-data.' });
  }
  const { fields, files } = body;

  const positionId = single(fields, 'positionId');
  const existing = store.applications.find(
    (item) =>
      item.campaignId === campaign.id &&
      item.applicantId === user.id &&
      item.positionId === positionId,
  );
  if (existing)
    return error(
      409,
      'APPLICATION_ALREADY_EXISTS',
      'The Applicant already has an application for this position.',
      {},
      [existing.id],
    );

  const override = headers?.['x-clubflow-mock-date'];
  const today = isDate(override) ? override : mockDate();
  const open =
    campaign.opensOn <= today &&
    today <= campaign.closesOn &&
    !confirmedSchedule(store, campaign.id);
  if (!open)
    return error(
      409,
      'CAMPAIGN_CLOSED',
      'This campaign is not accepting applications.',
    );

  const errors = validateApplication(fields, files, campaign);
  if (Object.keys(errors).length) return invalid(errors);

  const application = {
    id: nextApplicationId(store),
    campaignId: campaign.id,
    applicantId: user.id,
    positionId,
    status: 'Submitted',
    submittedAt: timestamp(today),
    availabilitySlotIds: [...fields.availabilitySlotIds],
    cvFilename: cvFilename(files.cv.filename),
    experience: single(fields, 'experience') ?? '',
    skills: single(fields, 'skills') ?? '',
    statement: single(fields, 'statement'),
    internalNote: '',
    student: {
      studentId: single(fields, 'studentId'),
      major: single(fields, 'major').trim(),
      year: Number(single(fields, 'year')),
      phone: single(fields, 'phone'),
    },
  };
  store.applications.push(application);
  store.cvUploads ??= {};
  store.cvUploads[application.id] = Buffer.from(files.cv.data);
  return {
    status: 201,
    body: { application: applicantDetail(store, application) },
  };
}

// ---- C6 applicant views ---------------------------------------------------------------------

function listMine({ store, user, query }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const applications = store.applications
    .filter((application) => application.applicantId === user.id)
    .sort(
      (a, b) =>
        a.submittedAt.localeCompare(b.submittedAt) || a.id.localeCompare(b.id),
    )
    .map((application) => applicantSummary(store, application));
  return { status: 200, body: { applications } };
}

function getMine({ store, user, params, query }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const application = findApplication(store, params.applicationId);
  if (!application || application.applicantId !== user.id)
    return applicationNotFound();
  return {
    status: 200,
    body: { application: applicantDetail(store, application) },
  };
}

// ---- C7 executive review --------------------------------------------------------------------

const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

function readFilters(query, campaign, paged) {
  const allowed = [
    'search',
    'status',
    'positionId',
    'sort',
    ...(paged ? ['page', 'pageSize'] : []),
  ];
  const refusal = checkQuery(query, allowed);
  if (refusal) return { refusal };
  const errors = {};
  const get = (name) => {
    const values = query.getAll(name);
    if (values.length > 1)
      errors[`query.${name}`] = 'Send this parameter once.';
    return values[0];
  };
  const search = get('search') ?? '';
  if (search.length > 100)
    errors['query.search'] = 'Use at most 100 characters.';
  const status = get('status');
  if (status !== undefined && !statuses.includes(status))
    errors['query.status'] = 'Filter by Submitted, Shortlisted or Rejected.';
  const positionId = get('positionId');
  if (positionId !== undefined && !findPosition(campaign, positionId))
    errors['query.positionId'] = 'Choose a position in this campaign.';
  const sort = get('sort') ?? 'submittedAt';
  if (!sorts.includes(sort))
    errors['query.sort'] =
      'Sort by submittedAt, -submittedAt, applicantName or -applicantName.';
  let page = 1;
  let pageSize = 10;
  if (paged) {
    const rawPage = get('page');
    if (rawPage !== undefined) {
      if (/^\d+$/.test(rawPage) && Number(rawPage) >= 1) page = Number(rawPage);
      else errors['query.page'] = 'Use a whole number from 1.';
    }
    const rawSize = get('pageSize');
    if (rawSize !== undefined) {
      if (
        /^\d+$/.test(rawSize) &&
        Number(rawSize) >= 1 &&
        Number(rawSize) <= 50
      )
        pageSize = Number(rawSize);
      else errors['query.pageSize'] = 'Use a whole number from 1 to 50.';
    }
  }
  if (Object.keys(errors).length) return { refusal: invalid(errors) };
  return {
    search: fold(search.trim()),
    status,
    positionId,
    sort,
    page,
    pageSize,
  };
}

function filteredRows(store, campaign, filters) {
  const direction = filters.sort.startsWith('-') ? -1 : 1;
  const key = filters.sort.replace('-', '');
  return store.applications
    .filter((application) => application.campaignId === campaign.id)
    .map((application) => executiveRow(store, application))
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
    .sort((a, b) => {
      const order =
        key === 'applicantName'
          ? compareText(a.applicantName, b.applicantName)
          : a.submittedAt.localeCompare(b.submittedAt);
      return order * direction || a.id.localeCompare(b.id);
    });
}

function withExecutiveCampaign(handle) {
  return requireRole('Executive', (context) => {
    const campaign = findCampaign(context.store, context.params.campaignId);
    return campaign ? handle(context, campaign) : campaignNotFound();
  });
}

function listForReview(context, campaign) {
  const filters = readFilters(context.query, campaign, true);
  if (filters.refusal) return filters.refusal;
  const all = context.store.applications.filter(
    (application) => application.campaignId === campaign.id,
  );
  const rows = filteredRows(context.store, campaign, filters);
  const empty = context.mode === 'empty';
  const statistics = {
    totalApplications: all.length,
    applicants: new Set(all.map((application) => application.applicantId)).size,
    submitted: all.filter((application) => application.status === 'Submitted')
      .length,
    shortlisted: all.filter(
      (application) => application.status === 'Shortlisted',
    ).length,
    rejected: all.filter((application) => application.status === 'Rejected')
      .length,
  };
  if (empty) for (const key of Object.keys(statistics)) statistics[key] = 0;
  const totalItems = empty ? 0 : rows.length;
  const start = (filters.page - 1) * filters.pageSize;
  return {
    status: 200,
    body: {
      applications: rows.slice(start, start + filters.pageSize),
      statistics,
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / filters.pageSize),
      },
    },
  };
}

function exportForReview(context, campaign) {
  const filters = readFilters(context.query, campaign, false);
  if (filters.refusal) return filters.refusal;
  const rows = filteredRows(context.store, campaign, filters);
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
  if (context.mode !== 'empty') {
    for (const row of rows) {
      const studentId = findApplication(context.store, row.id).student
        .studentId;
      lines.push(
        [
          row.id,
          row.applicantName,
          studentId,
          row.positionTitle,
          row.submittedAt,
          row.status,
        ]
          .map(csvCell)
          .join(','),
      );
    }
  }
  const filename = `${campaign.id.replace(/[^A-Za-z0-9_-]/g, '_')}-applications.csv`;
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
    body: `${lines.join('\r\n')}\r\n`,
  };
}

function getForReview({ store, params, query }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const application = findApplication(store, params.applicationId);
  if (!application) return applicationNotFound();
  return {
    status: 200,
    body: { application: executiveDetail(store, application) },
  };
}

function decide({ store, params, query, body }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const application = findApplication(store, params.applicationId);
  if (!application) return applicationNotFound();
  if (confirmedSchedule(store, application.campaignId)) return campaignLocked();
  if (!isRecord(body)) return invalid({ body: 'Send a JSON object.' });
  const errors = {};
  for (const key of Object.keys(body)) {
    if (key !== 'status' && key !== 'internalNote')
      errors[key] = 'This field is not supported.';
  }
  if ('status' in body && !decisions.includes(body.status))
    errors.status = 'Choose Shortlisted or Rejected.';
  if (
    'internalNote' in body &&
    (typeof body.internalNote !== 'string' || body.internalNote.length > 2000)
  ) {
    errors.internalNote = 'Write a note of at most 2000 characters.';
  }
  if (Object.keys(errors).length) return invalid(errors);
  if ('status' in body) application.status = body.status;
  if ('internalNote' in body) application.internalNote = body.internalNote;
  return {
    status: 200,
    body: { application: executiveDetail(store, application) },
  };
}

// ---- CV -------------------------------------------------------------------------------------

function cv({ store, user, params, query }) {
  const refusal = checkQuery(query);
  if (refusal) return refusal;
  const application = findApplication(store, params.applicationId);
  if (!application) return applicationNotFound();
  if (
    user.role === 'Interviewer' &&
    confirmedRow(store, application)?.row.interviewerId !== user.id
  )
    return applicationNotFound();
  const data =
    store.cvUploads?.[application.id] ??
    demoPdf(
      `${accountName(store, application.applicantId)} - ${application.id} - ${application.cvFilename}`,
    );
  return {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${application.cvFilename}"`,
    },
    body: data,
  };
}

export function registerRoutes(register) {
  register(
    'POST',
    '/api/campaigns/:campaignId/applications',
    requireRole('Applicant', apply),
  );
  register('GET', '/api/me/applications', requireRole('Applicant', listMine));
  register(
    'GET',
    '/api/me/applications/:applicationId',
    requireRole('Applicant', getMine),
  );
  register(
    'GET',
    '/api/executive/campaigns/:campaignId/applications',
    withExecutiveCampaign(listForReview),
  );
  register(
    'GET',
    '/api/executive/campaigns/:campaignId/applications/export',
    withExecutiveCampaign(exportForReview),
  );
  register(
    'GET',
    '/api/executive/applications/:applicationId',
    requireRole('Executive', getForReview),
  );
  register(
    'PATCH',
    '/api/executive/applications/:applicationId',
    requireRole('Executive', decide),
  );
  register(
    'GET',
    '/api/applications/:applicationId/cv',
    requireRole(['Executive', 'Interviewer'], cv),
  );
}
