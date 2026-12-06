import { validationError } from './errors.mjs';
import { isRecord, readObjectBody, throwIfAny } from './validate.mjs';

const textFields = ['name', 'hostClub', 'description', 'instructions'];
const dateFields = ['opensOn', 'closesOn'];
const campaignFields = [...textFields, ...dateFields, 'departments'];
const positionTextFields = ['title', 'description', 'requirements'];
const maxCampaignWriteIdBytes = 255;
const setupFields = [
  'interviewDate',
  'interviewWindow',
  'durationMinutes',
  'roomIds',
  'interviewers',
];
const durations = [15, 20, 30];

function isText(value) {
  return (
    typeof value === 'string' && value.isWellFormed() && !value.includes('\0')
  );
}

function isId(value) {
  return isText(value) && value.length > 0 && value.trim() === value;
}

export function isDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000')
  )
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function readCampaignId(req) {
  const { campaignId } = req.params;
  if (!isId(campaignId))
    throw validationError({ campaignId: 'Enter a campaign ID.' });
  return campaignId;
}

function checkKeys(record, fields, path, errors) {
  for (const key of Object.keys(record)) {
    if (!fields.includes(key))
      errors[`${path}.${key}`] = 'This field cannot be written.';
  }
}

function checkId(id, used, path, errors, maxBytes = null) {
  if (!isId(id))
    errors[path] = 'Enter a non-empty ID without surrounding whitespace.';
  else if (maxBytes !== null && Buffer.byteLength(id, 'utf8') > maxBytes)
    errors[path] = `Use at most ${maxBytes} UTF-8 bytes.`;
  else if (used?.has(id)) errors[path] = 'Use a unique ID.';
  else {
    used?.add(id);
    return true;
  }
  return false;
}

function checkDepartments(departments, errors) {
  if (!Array.isArray(departments)) {
    errors.departments = 'Enter a list of departments.';
    return;
  }
  const departmentIds = new Set();
  const positionIds = new Set();
  for (const [index, department] of departments.entries()) {
    const path = `departments.${index}`;
    if (!isRecord(department)) {
      errors[path] = 'Enter a department object.';
      continue;
    }
    checkKeys(department, ['id', 'name', 'positions'], path, errors);
    checkId(
      department.id,
      departmentIds,
      `${path}.id`,
      errors,
      maxCampaignWriteIdBytes,
    );
    if (!isText(department.name)) errors[`${path}.name`] = 'Enter text.';
    if (!Array.isArray(department.positions)) {
      errors[`${path}.positions`] = 'Enter a list of positions.';
      continue;
    }
    for (const [positionIndex, position] of department.positions.entries()) {
      const positionPath = `${path}.positions.${positionIndex}`;
      if (!isRecord(position)) {
        errors[positionPath] = 'Enter a position object.';
        continue;
      }
      checkKeys(
        position,
        ['id', ...positionTextFields, 'quota'],
        positionPath,
        errors,
      );
      checkId(
        position.id,
        positionIds,
        `${positionPath}.id`,
        errors,
        maxCampaignWriteIdBytes,
      );
      for (const field of positionTextFields) {
        if (!isText(position[field]))
          errors[`${positionPath}.${field}`] = 'Enter text.';
      }
      if (position.quota !== null && !Number.isInteger(position.quota))
        errors[`${positionPath}.quota`] =
          'Enter a whole number or leave the quota empty.';
    }
  }
}

export function readCampaignBody(req, creating = false) {
  const errors = Object.create(null);
  const fields = creating ? ['id', ...campaignFields] : campaignFields;
  const body = readObjectBody(req, fields, errors);
  if (creating) checkId(body.id, null, 'id', errors, maxCampaignWriteIdBytes);
  for (const field of textFields) {
    if (Object.hasOwn(body, field) && !isText(body[field]))
      errors[field] = 'Enter text.';
  }
  for (const field of dateFields) {
    if (
      Object.hasOwn(body, field) &&
      body[field] !== null &&
      !isDate(body[field])
    )
      errors[field] = 'Enter a valid date in YYYY-MM-DD format.';
  }
  if (Object.hasOwn(body, 'departments'))
    checkDepartments(body.departments, errors);
  throwIfAny(errors);
  return body;
}

export function validatePublication(campaign) {
  const errors = {};
  for (const field of textFields) {
    if (!campaign[field].trim()) errors[field] = 'Enter a value.';
  }
  if (!isDate(campaign.opensOn))
    errors.opensOn = 'Choose an application opening date.';
  if (!isDate(campaign.closesOn) || campaign.closesOn < campaign.opensOn)
    errors.closesOn = 'Choose a closing date on or after applications open.';
  if (
    !isDate(campaign.interviewDate) ||
    campaign.interviewDate <= campaign.closesOn
  )
    errors.interviewDate = 'Choose an interview date after applications close.';

  if (!campaign.departments.length)
    errors.departments = 'Add at least one department.';
  for (const [index, department] of campaign.departments.entries()) {
    const path = `departments.${index}`;
    if (!department.name.trim())
      errors[`${path}.name`] = 'Enter a department name.';
    if (!department.positions.length)
      errors[`${path}.positions`] = 'Add at least one position.';
    for (const [positionIndex, position] of department.positions.entries()) {
      const positionPath = `${path}.positions.${positionIndex}`;
      for (const field of positionTextFields) {
        if (!position[field].trim())
          errors[`${positionPath}.${field}`] = 'Enter a value.';
      }
      if (!Number.isInteger(position.quota) || position.quota < 1)
        errors[`${positionPath}.quota`] = 'Enter a positive whole number.';
    }
  }
  throwIfAny(errors);
}

export function isTime(value) {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function minutes(time) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function checkTimeRange(range, path, errors) {
  if (!isRecord(range)) {
    errors[path] = 'Enter a time range object.';
    return false;
  }
  checkKeys(range, ['start', 'end'], path, errors);
  const starts = isTime(range.start);
  const ends = isTime(range.end);
  if (!starts)
    errors[`${path}.start`] = 'Enter a time in 24-hour HH:mm format.';
  if (!ends) errors[`${path}.end`] = 'Enter a time in 24-hour HH:mm format.';
  if (!starts || !ends) return false;
  if (range.start >= range.end) {
    errors[`${path}.end`] = 'End time must be after start time.';
    return false;
  }
  return true;
}

function checkReferenceIds(
  ids,
  allowed,
  path,
  errors,
  listMessage,
  unknownMessage,
) {
  if (!Array.isArray(ids)) {
    errors[path] = listMessage;
    return;
  }
  const seen = new Set();
  for (const [index, id] of ids.entries()) {
    const field = `${path}.${index}`;
    if (checkId(id, seen, field, errors) && !allowed.has(id))
      errors[field] = unknownMessage;
  }
}

function checkAvailability(availability, path, errors) {
  if (!Array.isArray(availability)) {
    errors[path] = 'Enter a list of availability ranges.';
    return;
  }
  const valid = [];
  for (const [index, range] of availability.entries()) {
    if (checkTimeRange(range, `${path}.${index}`, errors))
      valid.push({ ...range, index });
  }
  valid.sort((a, b) => minutes(a.start) - minutes(b.start));
  let furthestEnd = '';
  for (const { start, end, index } of valid) {
    if (start < furthestEnd)
      errors[`${path}.${index}.start`] = 'Availability ranges cannot overlap.';
    if (end > furthestEnd) furthestEnd = end;
  }
}

function checkInterviewers(interviewers, catalogue, errors) {
  if (!Array.isArray(interviewers)) {
    errors.interviewers = 'Enter a list of interviewer assignments.';
    return;
  }
  const allowed = new Set(catalogue.interviewers.map(({ id }) => id));
  const positionIds = new Set(catalogue.positions.map(({ id }) => id));
  const seen = new Set();
  for (const [index, interviewer] of interviewers.entries()) {
    const path = `interviewers.${index}`;
    if (!isRecord(interviewer)) {
      errors[path] = 'Enter an interviewer assignment object.';
      continue;
    }
    checkKeys(interviewer, ['id', 'positionIds', 'availability'], path, errors);
    if (
      checkId(interviewer.id, seen, `${path}.id`, errors) &&
      !allowed.has(interviewer.id)
    )
      errors[`${path}.id`] = 'Choose an existing interviewer.';
    checkReferenceIds(
      interviewer.positionIds,
      positionIds,
      `${path}.positionIds`,
      errors,
      'Choose a list of position IDs.',
      'Choose a position in this campaign.',
    );
    checkAvailability(interviewer.availability, `${path}.availability`, errors);
  }
}

export function readInterviewSetupBody(req, campaign, catalogue) {
  const errors = Object.create(null);
  const body = readObjectBody(req, setupFields, errors);
  const {
    interviewDate,
    interviewWindow,
    durationMinutes,
    roomIds,
    interviewers,
  } = body;
  if (!isDate(interviewDate))
    errors.interviewDate = 'Choose a real date in YYYY-MM-DD format.';
  else if (campaign.closesOn && interviewDate <= campaign.closesOn)
    errors.interviewDate = 'Choose an interview date after applications close.';

  const validDuration = durations.includes(durationMinutes);
  if (!validDuration) errors.durationMinutes = 'Choose 15, 20 or 30 minutes.';
  if (
    checkTimeRange(interviewWindow, 'interviewWindow', errors) &&
    validDuration &&
    minutes(interviewWindow.end) - minutes(interviewWindow.start) <
      durationMinutes
  )
    errors['interviewWindow.end'] =
      'The interview window must fit at least one full interview.';

  checkReferenceIds(
    roomIds,
    new Set(catalogue.rooms.map(({ id }) => id)),
    'roomIds',
    errors,
    'Choose a list of room IDs.',
    'Choose an existing room.',
  );
  checkInterviewers(interviewers, catalogue, errors);
  for (const field of setupFields) {
    if (!Object.hasOwn(body, field)) errors[field] = 'This field is required.';
  }
  throwIfAny(errors);
  return body;
}

export function makeAvailabilitySlots(window, duration) {
  const slots = [];
  const end = minutes(window.end);
  const format = (value) =>
    `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
  for (
    let start = minutes(window.start);
    start + duration <= end;
    start += duration
  ) {
    slots.push({
      id: `slot-${slots.length + 1}`,
      start: format(start),
      end: format(start + duration),
    });
  }
  return slots;
}
