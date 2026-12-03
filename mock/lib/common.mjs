// Helpers shared by the C2/C5-C7/C10/C11 mock handlers.
export const timeZone = 'Asia/Ho_Chi_Minh';
const defaultMockDate = '2026-11-06';

export function error(
  status,
  code,
  message,
  fieldErrors = {},
  applicationIds = [],
) {
  return {
    status,
    body: {
      error: { code, message, fieldErrors: { ...fieldErrors }, applicationIds },
    },
  };
}

export const invalid = (fieldErrors) =>
  error(400, 'VALIDATION_FAILED', 'Check the highlighted fields.', fieldErrors);
export const applicationNotFound = () =>
  error(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
export const campaignNotFound = () =>
  error(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
export const campaignLocked = () =>
  error(409, 'CAMPAIGN_LOCKED', 'The confirmed campaign is read-only.');

const roleMessages = {
  Executive: 'Executive access is required.',
  Applicant: 'Applicant access is required.',
  Interviewer: 'Interviewer access is required.',
};

// Wraps a handler so it runs only for a signed-in user with one of the given roles.
export function requireRole(roles, handle) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return (context) => {
    if (!context.user)
      return error(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    if (!allowed.includes(context.user.role))
      return error(403, 'FORBIDDEN', roleMessages[allowed[0]]);
    return handle(context);
  };
}

// Refuses query parameters outside `allowed`; returns an error response or undefined.
export function checkQuery(query, allowed = []) {
  const unknown = [...new Set(query?.keys?.() ?? [])].filter(
    (key) => !allowed.includes(key),
  );
  if (unknown.length) {
    return invalid(
      Object.fromEntries(
        unknown.map((key) => [
          `query.${key}`,
          'This query parameter is not supported.',
        ]),
      ),
    );
  }
}

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function mockDate() {
  const date = process.env.MOCK_DATE;
  return isDate(date) ? date : defaultMockDate;
}

// Campaign-local timestamp: the given date with the current wall-clock time in Asia/Ho_Chi_Minh.
export function timestamp(date = mockDate()) {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());
  return `${date}T${time}+07:00`;
}

export function accountName(store, accountId) {
  return store.accounts.find((account) => account.id === accountId)?.name ?? '';
}

export function findPosition(campaign, positionId) {
  for (const department of campaign?.departments ?? []) {
    const position = department.positions.find(
      (item) => item.id === positionId,
    );
    if (position) return position;
  }
  return null;
}

export function confirmedSchedule(store, campaignId) {
  return (
    store.schedules.find(
      (schedule) =>
        schedule.campaignId === campaignId && schedule.status === 'Confirmed',
    ) ?? null
  );
}

// The confirmed assignment row for an application, or null while the schedule is a Draft.
export function confirmedRow(store, application) {
  const schedule = confirmedSchedule(store, application.campaignId);
  const row = schedule?.rows.find(
    (item) => item.applicationId === application.id && item.time,
  );
  return row ? { schedule, row } : null;
}

export function roomName(store, roomId) {
  return store.rooms.find((room) => room.id === roomId)?.name ?? '';
}

export function publishedResult(store, applicationId) {
  const result = store.results.find(
    (item) => item.applicationId === applicationId,
  );
  return result?.publishedAt ? result.value : null;
}

const collator = new Intl.Collator('vi');
export const compareText = (a, b) => collator.compare(a, b);

// Minimal valid one-page PDF used for seeded CVs, which exist only as filenames in the fixture.
export function demoPdf(title) {
  const text = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^\x20-\x7e]/g, '?')
    .replace(/[()\\]/g, '');
  const stream = `BT /F1 18 Tf 72 720 Td (ClubFlow demo CV) Tj 0 -28 Td /F1 12 Tf (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

export function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
