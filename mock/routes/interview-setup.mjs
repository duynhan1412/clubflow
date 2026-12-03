import { validatePublication } from './campaigns.mjs';

const supportedDurations = new Set([15, 20, 30]);

function error(status, code, message, fieldErrors = {}, applicationIds = []) {
  return {
    status,
    body: {
      error: { code, message, fieldErrors: { ...fieldErrors }, applicationIds },
    },
  };
}

function invalid(fieldErrors) {
  return error(
    400,
    'VALIDATION_FAILED',
    'Check the highlighted fields.',
    fieldErrors,
  );
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value) {
  return (
    typeof value === 'string' && value.length > 0 && value === value.trim()
  );
}

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isTime(value) {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function minutes(time) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function validateQuery(query) {
  const keys =
    query instanceof URLSearchParams
      ? [...query.keys()]
      : Object.keys(query ?? {});
  if (keys.length) {
    return invalid(
      Object.fromEntries(
        keys.map((key) => [
          `query.${key}`,
          'This query parameter is not supported.',
        ]),
      ),
    );
  }
}

function validateBodylessRequest({ query, body }) {
  return (
    validateQuery(query) ??
    (body !== undefined
      ? invalid({ body: 'Omit the request body.' })
      : undefined)
  );
}

function checkKeys(value, allowedKeys, path, fieldErrors) {
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key))
      fieldErrors[`${path}${key}`] = 'This field cannot be written.';
  }
}

function checkTimeRange(range, path, fieldErrors) {
  if (!isRecord(range)) {
    fieldErrors[path] = 'Enter a time range object.';
    return false;
  }

  checkKeys(range, ['start', 'end'], `${path}.`, fieldErrors);
  let valid = true;
  for (const field of ['start', 'end']) {
    if (!isTime(range[field])) {
      fieldErrors[`${path}.${field}`] = 'Enter a time in 24-hour HH:mm format.';
      valid = false;
    }
  }
  if (
    isTime(range.start) &&
    isTime(range.end) &&
    minutes(range.start) >= minutes(range.end)
  ) {
    fieldErrors[`${path}.end`] = 'End time must be after start time.';
    valid = false;
  }
  return valid;
}

function validateSetup(body, campaign, store) {
  if (!isRecord(body)) return invalid({ body: 'Enter a JSON object.' });

  const fieldErrors = Object.create(null);
  const requiredFields = [
    'interviewDate',
    'interviewWindow',
    'durationMinutes',
    'roomIds',
    'interviewers',
  ];
  checkKeys(body, requiredFields, '', fieldErrors);
  for (const field of requiredFields) {
    if (!Object.hasOwn(body, field))
      fieldErrors[field] = 'This field is required.';
  }

  if (Object.hasOwn(body, 'interviewDate')) {
    if (!isDate(body.interviewDate))
      fieldErrors.interviewDate = 'Choose a real date in YYYY-MM-DD format.';
    else if (campaign.closesOn && body.interviewDate <= campaign.closesOn) {
      fieldErrors.interviewDate =
        'Choose an interview date after applications close.';
    }
  }

  if (
    Object.hasOwn(body, 'durationMinutes') &&
    !supportedDurations.has(body.durationMinutes)
  ) {
    fieldErrors.durationMinutes = 'Choose 15, 20 or 30 minutes.';
  }

  let windowValid = false;
  if (Object.hasOwn(body, 'interviewWindow')) {
    windowValid = checkTimeRange(
      body.interviewWindow,
      'interviewWindow',
      fieldErrors,
    );
    if (
      windowValid &&
      Number.isInteger(body.durationMinutes) &&
      minutes(body.interviewWindow.end) - minutes(body.interviewWindow.start) <
        body.durationMinutes
    ) {
      fieldErrors['interviewWindow.end'] =
        'The interview window must fit at least one full interview.';
    }
  }

  const roomsById = new Map(store.rooms.map((room) => [room.id, room]));
  if (Object.hasOwn(body, 'roomIds')) {
    if (!Array.isArray(body.roomIds)) {
      fieldErrors.roomIds = 'Choose a list of room IDs.';
    } else {
      const usedRooms = new Set();
      for (const [index, id] of body.roomIds.entries()) {
        const path = `roomIds.${index}`;
        if (!isId(id))
          fieldErrors[path] =
            'Enter a non-empty ID without surrounding whitespace.';
        else if (usedRooms.has(id)) fieldErrors[path] = 'Use a unique room ID.';
        else if (!roomsById.has(id))
          fieldErrors[path] = 'Choose an existing room.';
        usedRooms.add(id);
      }
    }
  }

  const interviewersById = new Map(
    store.interviewers.map((interviewer) => [interviewer.id, interviewer]),
  );
  const positionIds = new Set(
    campaign.departments.flatMap((department) =>
      department.positions.map((position) => position.id),
    ),
  );
  if (Object.hasOwn(body, 'interviewers')) {
    if (!Array.isArray(body.interviewers)) {
      fieldErrors.interviewers = 'Enter a list of interviewer assignments.';
    } else {
      const usedInterviewers = new Set();
      for (const [index, interviewer] of body.interviewers.entries()) {
        const path = `interviewers.${index}`;
        if (!isRecord(interviewer)) {
          fieldErrors[path] = 'Enter an interviewer assignment object.';
          continue;
        }
        checkKeys(
          interviewer,
          ['id', 'positionIds', 'availability'],
          `${path}.`,
          fieldErrors,
        );

        if (!isId(interviewer.id))
          fieldErrors[`${path}.id`] = 'Choose an interviewer.';
        else if (usedInterviewers.has(interviewer.id))
          fieldErrors[`${path}.id`] = 'Use each interviewer once.';
        else if (!interviewersById.has(interviewer.id))
          fieldErrors[`${path}.id`] = 'Choose an existing interviewer.';
        usedInterviewers.add(interviewer.id);

        if (!Array.isArray(interviewer.positionIds)) {
          fieldErrors[`${path}.positionIds`] = 'Choose a list of position IDs.';
        } else {
          const usedPositions = new Set();
          for (const [positionIndex, id] of interviewer.positionIds.entries()) {
            const positionPath = `${path}.positionIds.${positionIndex}`;
            if (!isId(id))
              fieldErrors[positionPath] =
                'Enter a non-empty ID without surrounding whitespace.';
            else if (usedPositions.has(id))
              fieldErrors[positionPath] = 'Use a unique position ID.';
            else if (!positionIds.has(id))
              fieldErrors[positionPath] = 'Choose a position in this campaign.';
            usedPositions.add(id);
          }
        }

        if (!Array.isArray(interviewer.availability)) {
          fieldErrors[`${path}.availability`] =
            'Enter a list of availability ranges.';
        } else {
          const validRanges = [];
          for (const [
            rangeIndex,
            range,
          ] of interviewer.availability.entries()) {
            const rangePath = `${path}.availability.${rangeIndex}`;
            if (checkTimeRange(range, rangePath, fieldErrors))
              validRanges.push({ ...range, index: rangeIndex });
          }
          validRanges.sort(
            (a, b) =>
              minutes(a.start) - minutes(b.start) ||
              minutes(a.end) - minutes(b.end),
          );
          for (
            let rangeIndex = 1;
            rangeIndex < validRanges.length;
            rangeIndex += 1
          ) {
            const previous = validRanges[rangeIndex - 1];
            const current = validRanges[rangeIndex];
            if (minutes(current.start) < minutes(previous.end)) {
              fieldErrors[`${path}.availability.${current.index}.start`] =
                'Availability ranges cannot overlap.';
            }
          }
        }
      }
    }
  }

  if (Object.keys(fieldErrors).length) return invalid(fieldErrors);
}

function setupView(campaign, store) {
  const interviewerAssignments = new Map(
    (campaign.interviewers ?? []).map((item) => [item.id, item]),
  );
  const positions = campaign.departments.flatMap((department) =>
    department.positions.map((position) => ({
      id: position.id,
      title: position.title,
    })),
  );

  return {
    campaignId: campaign.id,
    interviewDate: campaign.interviewDate ?? null,
    interviewWindow: campaign.interviewWindow
      ? { ...campaign.interviewWindow }
      : null,
    durationMinutes: campaign.durationMinutes ?? 20,
    roomIds: [...(campaign.roomIds ?? [])],
    interviewers: store.interviewers
      .slice()
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map(({ id, name }) => {
        const assignment = interviewerAssignments.get(id);
        return {
          id,
          name,
          positionIds: assignment ? [...assignment.positionIds] : [],
          availability: assignment
            ? assignment.availability.map((range) => ({ ...range }))
            : [],
        };
      }),
    rooms: store.rooms
      .slice()
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map(({ id, name, availability }) => ({
        id,
        name,
        availability: availability.map((range) => ({ ...range })),
      })),
    positions,
  };
}

function executiveOnly(handle) {
  return (context) => {
    if (!context.user)
      return error(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    if (context.user.role !== 'Executive')
      return error(403, 'FORBIDDEN', 'Executive access is required.');
    return handle(context);
  };
}

function withCampaign(handle, write = false) {
  return executiveOnly((context) => {
    const {
      store,
      params: { campaignId },
    } = context;
    if (!isId(campaignId))
      return invalid({ campaignId: 'Enter a campaign ID.' });
    const campaign = store.campaigns.find((item) => item.id === campaignId);
    if (!campaign)
      return error(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
    if (
      write &&
      store.schedules.some(
        (schedule) =>
          schedule.campaignId === campaignId && schedule.status === 'Confirmed',
      )
    ) {
      return error(
        409,
        'CAMPAIGN_LOCKED',
        'The confirmed campaign is read-only.',
      );
    }
    return handle(context, campaign);
  });
}

function getSetup(context, campaign) {
  const refusal = validateBodylessRequest(context);
  if (refusal) return refusal;
  return {
    status: 200,
    body: { interviewSetup: setupView(campaign, context.store) },
  };
}

function makeAvailabilitySlots(window, durationMinutes) {
  const slots = [];
  const windowStart = minutes(window.start);
  const windowEnd = minutes(window.end);
  for (
    let start = windowStart;
    start + durationMinutes <= windowEnd;
    start += durationMinutes
  ) {
    const end = start + durationMinutes;
    const format = (value) =>
      `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
    slots.push({
      id: `slot-${slots.length + 1}`,
      start: format(start),
      end: format(end),
    });
  }
  return slots;
}

function saveSetup(context, campaign) {
  const refusal = validateQuery(context.query);
  if (refusal) return refusal;

  const { body, store } = context;
  const invalidBody = validateSetup(body, campaign, store);
  if (invalidBody) return invalidBody;

  const applications = store.applications.filter(
    (application) => application.campaignId === campaign.id,
  );
  if (applications.length && body.interviewDate !== campaign.interviewDate) {
    return error(
      409,
      'REFERENCED_DATA_LOCKED',
      'Applicants chose their availability for the current interview date.',
      {
        interviewDate:
          'The interview date cannot change after applications are submitted.',
      },
      applications.map((application) => application.id).sort(),
    );
  }

  const nextCampaign = {
    ...campaign,
    interviewDate: body.interviewDate,
    interviewWindow: { ...body.interviewWindow },
    durationMinutes: body.durationMinutes,
    roomIds: [...body.roomIds],
    interviewers: body.interviewers.map(
      ({ id, positionIds, availability }) => ({
        id,
        positionIds: [...positionIds],
        availability: availability.map((range) => ({
          start: range.start,
          end: range.end,
        })),
      }),
    ),
  };

  if (campaign.status === 'Published') {
    const publicationRefusal = validatePublication(nextCampaign);
    if (publicationRefusal) return publicationRefusal;
  }

  const schedules = store.schedules.filter(
    (schedule) =>
      schedule.campaignId === campaign.id && schedule.status === 'Draft',
  );
  Object.assign(campaign, {
    interviewDate: nextCampaign.interviewDate,
    interviewWindow: nextCampaign.interviewWindow,
    durationMinutes: nextCampaign.durationMinutes,
    roomIds: nextCampaign.roomIds,
    interviewers: nextCampaign.interviewers,
  });

  if (applications.length === 0) {
    campaign.availabilitySlots = makeAvailabilitySlots(
      campaign.interviewWindow,
      campaign.durationMinutes,
    );
  }

  for (const schedule of schedules) {
    schedule.date = campaign.interviewDate;
    schedule.window = { ...campaign.interviewWindow };
    schedule.durationMinutes = campaign.durationMinutes;
  }

  return { status: 200, body: { interviewSetup: setupView(campaign, store) } };
}

export function registerRoutes(register) {
  const route = '/api/executive/campaigns/:campaignId/interview-setup';
  register('GET', route, withCampaign(getSetup));
  register('PUT', route, withCampaign(saveSetup, true));
}
