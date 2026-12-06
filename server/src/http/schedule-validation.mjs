import { isTime } from './campaign-validation.mjs';
import { isRecord, readObjectBody, throwIfAny } from './validate.mjs';

const assignmentFields = ['time', 'interviewerId', 'roomId'];
const rowFields = ['applicationId', ...assignmentFields];

function checkKeys(value, fields, path, errors) {
  for (const key of Object.keys(value)) {
    if (!fields.includes(key))
      errors[`${path}.${key}`] = 'This field is not supported.';
  }
}

function checkTime(time, path, errors) {
  if (!isRecord(time)) {
    errors[path] = 'Enter a time object or null.';
    return;
  }
  checkKeys(time, ['start', 'end'], path, errors);
  for (const field of ['start', 'end']) {
    if (!isTime(time[field]))
      errors[`${path}.${field}`] = 'Enter a time in 24-hour HH:mm format.';
  }
  if (isTime(time.start) && isTime(time.end) && time.start >= time.end)
    errors[`${path}.end`] = 'End time must be after start time.';
}

export function readDraftRows(req, { shortlisted, interviewers, rooms }) {
  const errors = Object.create(null);
  const { rows } = readObjectBody(req, ['rows'], errors);
  if (!Array.isArray(rows)) {
    errors.rows = 'Enter a list of schedule rows.';
    throwIfAny(errors);
  }
  const remaining = new Set(
    shortlisted.map(({ applicationId }) => applicationId),
  );
  const used = new Set();
  for (const [index, row] of rows.entries()) {
    const path = `rows.${index}`;
    if (!isRecord(row)) {
      errors[path] = 'Enter a schedule row object.';
      continue;
    }
    checkKeys(row, rowFields, path, errors);
    for (const field of rowFields) {
      if (!Object.hasOwn(row, field))
        errors[`${path}.${field}`] = 'This field is required.';
    }
    if (Object.hasOwn(row, 'applicationId')) {
      if (used.has(row.applicationId))
        errors[`${path}.applicationId`] = 'Use each application once.';
      else if (!remaining.delete(row.applicationId))
        errors[`${path}.applicationId`] =
          'Choose a Shortlisted application in this campaign.';
      used.add(row.applicationId);
    }
    if (Object.hasOwn(row, 'time') && row.time !== null)
      checkTime(row.time, `${path}.time`, errors);
    if (
      Object.hasOwn(row, 'interviewerId') &&
      row.interviewerId !== null &&
      !interviewers.has(row.interviewerId)
    )
      errors[`${path}.interviewerId`] =
        'Choose an existing interviewer or leave this field empty.';
    if (
      Object.hasOwn(row, 'roomId') &&
      row.roomId !== null &&
      !rooms.has(row.roomId)
    )
      errors[`${path}.roomId`] =
        'Choose an existing room or leave this field empty.';

    if (assignmentFields.every((field) => Object.hasOwn(row, field))) {
      const empty = assignmentFields.filter((field) => row[field] === null);
      if (empty.length && empty.length < assignmentFields.length) {
        for (const field of empty)
          errors[`${path}.${field}`] =
            'Provide time, interviewer and room together, or clear all three fields.';
      }
    }
  }
  if (remaining.size || rows.length !== shortlisted.length)
    errors.rows = 'Include exactly one row for every Shortlisted application.';
  throwIfAny(errors);
  return rows;
}
