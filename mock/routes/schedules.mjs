const timeZone = 'Asia/Ho_Chi_Minh';
const defaultMockDate = '2026-11-06';
const durationOptions = new Set([15, 20, 30]);
const shortlistedStatus = 'Shortlisted';
const reviewedStatuses = new Set(['Shortlisted', 'Rejected']);

function error(status, code, message, fieldErrors = {}, applicationIds = []) {
  return {
    status,
    body: {
      error: {
        code,
        message,
        fieldErrors: { ...fieldErrors },
        applicationIds: [...applicationIds],
      },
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

function timeMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

function compare(a, b) {
  return a === b ? 0 : a < b ? -1 : 1;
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

function checkKeys(record, allowed, path, fieldErrors) {
  for (const key of Object.keys(record)) {
    if (!allowed.includes(key))
      fieldErrors[`${path}${key}`] = 'This field cannot be written.';
  }
}

function currentDate() {
  const date = process.env.MOCK_DATE ?? defaultMockDate;
  return isDate(date) ? date : defaultMockDate;
}

function applicationsFor(store, campaignId) {
  return store.applications
    .filter((application) => application.campaignId === campaignId)
    .sort((a, b) => compare(a.id, b.id));
}

function shortlistedApplications(store, campaignId) {
  return applicationsFor(store, campaignId).filter(
    (application) => application.status === shortlistedStatus,
  );
}

function validateSetup(campaign) {
  const fieldErrors = Object.create(null);
  if (!isDate(campaign.interviewDate)) {
    fieldErrors.interviewDate =
      'Choose a valid interview date in Interview Setup.';
  } else if (
    campaign.closesOn &&
    isDate(campaign.closesOn) &&
    campaign.interviewDate <= campaign.closesOn
  ) {
    fieldErrors.interviewDate =
      'Choose an interview date after applications close.';
  }

  const window = campaign.interviewWindow;
  let validWindow =
    isRecord(window) &&
    isTime(window.start) &&
    isTime(window.end) &&
    timeMinutes(window.start) < timeMinutes(window.end);
  if (!validWindow) {
    fieldErrors.interviewWindow =
      'Choose a valid same-day interview window in Interview Setup.';
  }

  if (!durationOptions.has(campaign.durationMinutes)) {
    fieldErrors.durationMinutes =
      'Choose 15, 20 or 30 minutes in Interview Setup.';
  } else if (
    validWindow &&
    timeMinutes(window.end) - timeMinutes(window.start) <
      campaign.durationMinutes
  ) {
    fieldErrors.interviewWindow =
      'The interview window must fit at least one full interview.';
    validWindow = false;
  }

  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}

function scheduleMatchesSetup(schedule, campaign) {
  return Boolean(
    schedule &&
    schedule.date === campaign.interviewDate &&
    isRecord(schedule.window) &&
    isRecord(campaign.interviewWindow) &&
    schedule.window.start === campaign.interviewWindow.start &&
    schedule.window.end === campaign.interviewWindow.end &&
    schedule.durationMinutes === campaign.durationMinutes,
  );
}

function covers(ranges, start, end) {
  if (
    !Array.isArray(ranges) ||
    !isTime(start) ||
    !isTime(end) ||
    timeMinutes(start) >= timeMinutes(end)
  )
    return false;
  const targetStart = timeMinutes(start);
  const targetEnd = timeMinutes(end);
  const validRanges = ranges
    .filter(
      (range) =>
        isRecord(range) &&
        isTime(range.start) &&
        isTime(range.end) &&
        timeMinutes(range.start) < timeMinutes(range.end),
    )
    .map((range) => ({
      start: timeMinutes(range.start),
      end: timeMinutes(range.end),
    }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  let coveredUntil = targetStart;
  for (const range of validRanges) {
    if (range.end <= coveredUntil) continue;
    if (range.start > coveredUntil) return false;
    coveredUntil = Math.max(coveredUntil, range.end);
    if (coveredUntil >= targetEnd) return true;
  }
  return false;
}

function availabilityForApplication(campaign, application) {
  const selected = new Set(application.availabilitySlotIds ?? []);
  return (campaign.availabilitySlots ?? [])
    .filter((slot) => selected.has(slot.id))
    .map(({ start, end }) => ({ start, end }));
}

function campaignPositions(campaign) {
  return new Map(
    (campaign.departments ?? []).flatMap((department) =>
      (department.positions ?? []).map((position) => [position.id, position]),
    ),
  );
}

function interviewerAssignments(campaign) {
  return new Map(
    (campaign.interviewers ?? []).map((interviewer) => [
      interviewer.id,
      interviewer,
    ]),
  );
}

function catalogueMap(records) {
  return new Map((records ?? []).map((record) => [record.id, record]));
}

function rangesLabel(ranges) {
  if (!ranges.length) return 'no available time ranges';
  return ranges.map((range) => `${range.start}–${range.end}`).join(', ');
}

function hasCompleteAssignment(row) {
  return (
    row?.time !== null &&
    row?.time !== undefined &&
    row.interviewerId !== null &&
    row.interviewerId !== undefined &&
    row.roomId !== null &&
    row.roomId !== undefined
  );
}

function hasNoAssignment(row) {
  return (
    (row?.time === null || row?.time === undefined) &&
    (row?.interviewerId === null || row?.interviewerId === undefined) &&
    (row?.roomId === null || row?.roomId === undefined)
  );
}

function validInterval(row) {
  return (
    isRecord(row?.time) &&
    isTime(row.time.start) &&
    isTime(row.time.end) &&
    timeMinutes(row.time.start) < timeMinutes(row.time.end)
  );
}

function overlaps(a, b) {
  return (
    timeMinutes(a.start) < timeMinutes(b.end) &&
    timeMinutes(b.start) < timeMinutes(a.end)
  );
}

function assignmentView(store, campaign, application, storedRow) {
  const applicants = catalogueMap(store.applicants);
  const positions = campaignPositions(campaign);
  const interviewers = catalogueMap(store.interviewers);
  const rooms = catalogueMap(store.rooms);
  const applicant = applicants.get(application.applicantId);
  const position = positions.get(application.positionId);
  const interviewer = storedRow.interviewerId
    ? interviewers.get(storedRow.interviewerId)
    : null;
  const room = storedRow.roomId ? rooms.get(storedRow.roomId) : null;

  return {
    applicationId: application.id,
    applicantId: application.applicantId,
    applicantName: applicant?.name ?? '',
    positionId: application.positionId,
    positionTitle: position?.title ?? '',
    availabilitySlotIds: [...(application.availabilitySlotIds ?? [])],
    time: storedRow.time ? { ...storedRow.time } : null,
    interviewerId: storedRow.interviewerId ?? null,
    interviewerName: interviewer?.name ?? null,
    roomId: storedRow.roomId ?? null,
    roomName: room?.name ?? null,
    status: 'Unassigned',
    conflictingApplicationIds: [],
    reason: null,
    _application: application,
    _interviewer: interviewer,
    _room: room,
  };
}

function assignedRowErrors(store, campaign, schedule, row, application) {
  const reasons = [];
  const { valid: setupValid } = validateSetup(campaign);
  const assignments = interviewerAssignments(campaign);
  const assignment = assignments.get(row.interviewerId);
  const intervalIsValid = validInterval(row);
  const window = campaign.interviewWindow;
  const scheduleWindow = schedule.window;
  const position = campaignPositions(campaign).get(application.positionId);
  const applicantAvailability = availabilityForApplication(
    campaign,
    application,
  );
  const room = catalogueMap(store.rooms).get(row.roomId);

  if (!setupValid) reasons.push('Interview setup is incomplete.');
  if (schedule.date !== campaign.interviewDate)
    reasons.push('The schedule date no longer matches Interview Setup.');
  if (
    !scheduleMatchesSetup(schedule, campaign) &&
    (scheduleWindow?.start !== window?.start ||
      scheduleWindow?.end !== window?.end)
  ) {
    reasons.push('The schedule window no longer matches Interview Setup.');
  }
  if (schedule.durationMinutes !== campaign.durationMinutes)
    reasons.push('The schedule duration no longer matches Interview Setup.');
  if (!intervalIsValid) reasons.push('Enter a valid assigned time range.');

  if (intervalIsValid) {
    if (
      !isRecord(scheduleWindow) ||
      !isTime(scheduleWindow.start) ||
      !isTime(scheduleWindow.end) ||
      timeMinutes(row.time.start) < timeMinutes(scheduleWindow.start) ||
      timeMinutes(row.time.end) > timeMinutes(scheduleWindow.end)
    ) {
      reasons.push('The assignment is outside the schedule window.');
    }
    if (
      !isRecord(window) ||
      !isTime(window.start) ||
      !isTime(window.end) ||
      timeMinutes(row.time.start) < timeMinutes(window.start) ||
      timeMinutes(row.time.end) > timeMinutes(window.end)
    ) {
      reasons.push(
        'The assignment is outside the configured interview window.',
      );
    }
    if (
      durationOptions.has(campaign.durationMinutes) &&
      timeMinutes(row.time.end) - timeMinutes(row.time.start) !==
        campaign.durationMinutes
    ) {
      reasons.push(
        `The assignment must last ${campaign.durationMinutes} minutes.`,
      );
    }
    if (
      applicantAvailability.length &&
      !covers(applicantAvailability, row.time.start, row.time.end)
    ) {
      reasons.push(
        `The applicant is unavailable at this time; selected availability is ${rangesLabel(applicantAvailability)}.`,
      );
    } else if (!applicantAvailability.length) {
      reasons.push(
        'The applicant has no matching availability for this assignment.',
      );
    }
  }

  if (!assignment) {
    reasons.push(
      'The assigned interviewer is not in the catalogue or campaign setup.',
    );
  } else {
    if (!assignment.positionIds.includes(application.positionId)) {
      reasons.push(
        `The interviewer is not qualified for ${position?.title || application.positionId}.`,
      );
    }
    if (
      intervalIsValid &&
      !covers(assignment.availability ?? [], row.time.start, row.time.end)
    ) {
      reasons.push(
        `The interviewer is unavailable at this time; available ranges are ${rangesLabel(assignment.availability ?? [])}.`,
      );
    }
  }

  if (!room) {
    reasons.push('The assigned room is not in the room catalogue.');
  } else {
    if (!(campaign.roomIds ?? []).includes(row.roomId)) {
      reasons.push(`${room.name} is no longer selected for this campaign.`);
    }
    if (
      intervalIsValid &&
      !covers(room.availability ?? [], row.time.start, row.time.end)
    ) {
      reasons.push(`${room.name} is unavailable at this time.`);
    }
  }

  return reasons;
}

function unassignedReason(store, campaign, schedule, row, assignedRows) {
  const application = row._application;
  const position = campaignPositions(campaign).get(application.positionId);
  const eligible = [...interviewerAssignments(campaign).values()]
    .filter((interviewer) =>
      interviewer.positionIds.includes(application.positionId),
    )
    .sort((a, b) => compare(a.id, b.id));
  if (!eligible.length)
    return `No interviewer is qualified for ${position?.title || application.positionId}.`;

  const setup = validateSetup(campaign);
  const window = schedule.window;
  if (
    !setup.valid ||
    !isRecord(window) ||
    !isTime(window.start) ||
    !isTime(window.end) ||
    !durationOptions.has(schedule.durationMinutes)
  ) {
    return 'A valid interview date, window and duration are required before this application can be assigned.';
  }

  const applicantRanges = availabilityForApplication(campaign, application);
  const candidates = [];
  for (
    let start = timeMinutes(window.start);
    start + schedule.durationMinutes <= timeMinutes(window.end);
    start += schedule.durationMinutes
  ) {
    const time = {
      start: formatTime(start),
      end: formatTime(start + schedule.durationMinutes),
    };
    if (!covers(applicantRanges, time.start, time.end)) continue;
    for (const interviewer of eligible) {
      if (covers(interviewer.availability ?? [], time.start, time.end))
        candidates.push({ time, interviewer });
    }
  }

  if (!candidates.length) {
    const qualifiedAvailabilities = eligible.map((interviewer) => {
      const catalogue = catalogueMap(store.interviewers).get(interviewer.id);
      return `${catalogue?.name ?? interviewer.id}: ${rangesLabel(interviewer.availability ?? [])}`;
    });
    return `No duration-aligned time is shared by the applicant (${rangesLabel(applicantRanges)}) and a qualified interviewer (${qualifiedAvailabilities.join('; ')}).`;
  }

  const freeCandidates = [];
  const blockedIds = new Set();
  const blockedApplicantNames = new Set();
  const blockedInterviewerNames = new Set();
  const applicants = catalogueMap(store.applicants);
  const interviewerCatalogue = catalogueMap(store.interviewers);

  for (const candidate of candidates) {
    const applicantBlockers = assignedRows.filter(
      (other) =>
        other.applicationId !== row.applicationId &&
        other.applicantId === row.applicantId &&
        validInterval(other) &&
        overlaps(candidate.time, other.time),
    );
    const interviewerBlockers = assignedRows.filter(
      (other) =>
        other.applicationId !== row.applicationId &&
        other.interviewerId === candidate.interviewer.id &&
        validInterval(other) &&
        overlaps(candidate.time, other.time),
    );
    applicantBlockers.forEach((other) => {
      blockedIds.add(other.applicationId);
      blockedApplicantNames.add(
        applicants.get(other.applicantId)?.name ?? other.applicantName,
      );
    });
    interviewerBlockers.forEach((other) => {
      blockedIds.add(other.applicationId);
      blockedInterviewerNames.add(
        interviewerCatalogue.get(candidate.interviewer.id)?.name ??
          candidate.interviewer.id,
      );
    });
    if (!applicantBlockers.length && !interviewerBlockers.length)
      freeCandidates.push(candidate);
  }

  if (!freeCandidates.length) {
    const who = [];
    if (blockedApplicantNames.size)
      who.push(`the applicant ${[...blockedApplicantNames].join(', ')}`);
    if (blockedInterviewerNames.size)
      who.push(
        `qualified interviewer ${[...blockedInterviewerNames].join(', ')}`,
      );
    const ids = [...blockedIds].sort(compare);
    const references = ids.length
      ? ` Blocking applications: ${ids.join(', ')}.`
      : '';
    return `Every shared time is blocked by ${who.join(' and ') || 'another assignment'}.${references}`;
  }

  const selectedRooms = [...new Set(campaign.roomIds ?? [])]
    .map((id) => catalogueMap(store.rooms).get(id))
    .filter(Boolean)
    .sort((a, b) => compare(a.id, b.id));
  const roomAvailable = freeCandidates.some((candidate) =>
    selectedRooms.some((room) => {
      if (
        !covers(
          room.availability ?? [],
          candidate.time.start,
          candidate.time.end,
        )
      )
        return false;
      return !assignedRows.some(
        (other) =>
          other.applicationId !== row.applicationId &&
          other.roomId === room.id &&
          validInterval(other) &&
          overlaps(candidate.time, other.time),
      );
    }),
  );
  if (!roomAvailable) {
    return selectedRooms.length
      ? 'A free applicant and qualified interviewer are available, but no selected room is both available and free for that time.'
      : 'A free applicant and qualified interviewer are available, but no rooms are selected for this campaign.';
  }

  return 'A valid placement exists; this application has not yet been assigned.';
}

function inspectStoredRows(storedSchedule, shortlisted) {
  const storedRows = Array.isArray(storedSchedule?.rows)
    ? storedSchedule.rows
    : [];
  const rowCounts = new Map();
  for (const row of storedRows) {
    if (!isRecord(row) || !isId(row.applicationId)) continue;
    rowCounts.set(
      row.applicationId,
      (rowCounts.get(row.applicationId) ?? 0) + 1,
    );
  }

  const invalidRowCountIds = shortlisted
    .filter((application) => rowCounts.get(application.id) !== 1)
    .map((application) => application.id)
    .sort(compare);
  const storedByApplication = new Map();
  for (const row of storedRows) {
    if (
      !isRecord(row) ||
      !isId(row.applicationId) ||
      storedByApplication.has(row.applicationId)
    )
      continue;
    storedByApplication.set(row.applicationId, row);
  }
  return { rowCounts, invalidRowCountIds, storedByApplication };
}

function deriveSchedule(
  store,
  campaign,
  storedSchedule,
  storedRowsState = inspectStoredRows(
    storedSchedule,
    shortlistedApplications(store, campaign.id),
  ),
) {
  const allApplications = applicationsFor(store, campaign.id);
  const shortlisted = allApplications.filter(
    (application) => application.status === shortlistedStatus,
  );
  const { rowCounts, storedByApplication } = storedRowsState;
  const rows = shortlisted.map((application) => {
    const stored = storedByApplication.get(application.id) ?? {
      applicationId: application.id,
      time: null,
      interviewerId: null,
      roomId: null,
    };
    return assignmentView(store, campaign, application, stored);
  });

  const overlapPairs = new Map(rows.map((row) => [row.applicationId, []]));
  for (let leftIndex = 0; leftIndex < rows.length; leftIndex += 1) {
    const left = rows[leftIndex];
    const storedLeft = storedByApplication.get(left.applicationId);
    if (
      !storedLeft ||
      !hasCompleteAssignment(storedLeft) ||
      !validInterval(storedLeft)
    )
      continue;
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < rows.length;
      rightIndex += 1
    ) {
      const right = rows[rightIndex];
      const storedRight = storedByApplication.get(right.applicationId);
      if (
        !storedRight ||
        !hasCompleteAssignment(storedRight) ||
        !validInterval(storedRight) ||
        !overlaps(storedLeft.time, storedRight.time)
      )
        continue;
      const reasons = [];
      if (left.applicantId === right.applicantId)
        reasons.push(
          `Applicant ${left.applicantName} has overlapping interviews with ${right.applicationId}.`,
        );
      if (left.interviewerId === right.interviewerId)
        reasons.push(
          `Interviewer ${left.interviewerName || left.interviewerId} is also assigned to ${right.applicationId} at this time.`,
        );
      if (left.roomId === right.roomId)
        reasons.push(
          `Room ${left.roomName || left.roomId} is also assigned to ${right.applicationId} at this time.`,
        );
      if (reasons.length) {
        overlapPairs
          .get(left.applicationId)
          .push({ applicationId: right.applicationId, reasons });
        overlapPairs.get(right.applicationId).push({
          applicationId: left.applicationId,
          reasons: reasons.map((reason) =>
            reason
              .replaceAll(right.applicationId, left.applicationId)
              .replace(
                `Applicant ${left.applicantName}`,
                `Applicant ${right.applicantName}`,
              ),
          ),
        });
      }
    }
  }

  for (const row of rows) {
    const stored = storedByApplication.get(row.applicationId);
    if (!stored || hasNoAssignment(stored)) {
      row.status = 'Unassigned';
      const reasons = [
        unassignedReason(
          store,
          campaign,
          storedSchedule ?? {
            date: campaign.interviewDate,
            window: campaign.interviewWindow,
            durationMinutes: campaign.durationMinutes,
          },
          row,
          rows.filter((other) =>
            hasCompleteAssignment(
              storedByApplication.get(other.applicationId) ?? {},
            ),
          ),
        ),
      ];
      if ((rowCounts.get(row.applicationId) ?? 0) > 1) {
        reasons.push(
          `The saved Draft contains ${rowCounts.get(row.applicationId)} rows for this application; it must contain exactly one.`,
        );
      }
      row.reason = reasons.join(' ');
      continue;
    }

    const reasons = assignedRowErrors(
      store,
      campaign,
      storedSchedule,
      stored,
      row._application,
    );
    if ((rowCounts.get(row.applicationId) ?? 0) > 1) {
      reasons.push(
        `The saved Draft contains ${rowCounts.get(row.applicationId)} rows for this application; it must contain exactly one.`,
      );
    }
    const overlapDetails = overlapPairs.get(row.applicationId);
    overlapDetails.forEach((detail) => reasons.push(...detail.reasons));
    row.conflictingApplicationIds = [
      ...new Set(overlapDetails.map((detail) => detail.applicationId)),
    ].sort(compare);
    row.status = reasons.length ? 'Conflict' : 'Proposed';
    row.reason = reasons.length ? [...new Set(reasons)].join(' ') : null;
  }

  for (const row of rows) {
    delete row._application;
    delete row._interviewer;
    delete row._room;
  }
  return rows.sort((a, b) => compare(a.applicationId, b.applicationId));
}

function unassignedRow(applicationId) {
  return { applicationId, time: null, interviewerId: null, roomId: null };
}

function buildSummary(
  store,
  campaign,
  schedule,
  rows,
  mode = 'normal',
  invalidRowCountIds = [],
) {
  const allApplications = applicationsFor(store, campaign.id);
  const reviewedApplications = allApplications.filter((application) =>
    reviewedStatuses.has(application.status),
  ).length;
  const shortlisted = allApplications.filter(
    (application) => application.status === shortlistedStatus,
  );
  const applicationsClosed =
    isDate(campaign.closesOn) && currentDate() > campaign.closesOn;
  const allApplicationsReviewed =
    reviewedApplications === allApplications.length;
  const setupValid = validateSetup(campaign).valid;
  const blocking = new Set(
    allApplications
      .filter((application) => !reviewedStatuses.has(application.status))
      .map((application) => application.id),
  );
  invalidRowCountIds.forEach((applicationId) => blocking.add(applicationId));
  const rowsById = new Map(rows.map((row) => [row.applicationId, row]));
  for (const application of shortlisted) {
    const row = rowsById.get(application.id);
    if (!row || row.status !== 'Proposed') blocking.add(application.id);
  }

  const summary = {
    totalApplications: allApplications.length,
    reviewedApplications,
    shortlistedApplications: shortlisted.length,
    proposed: rows.filter((row) => row.status === 'Proposed').length,
    conflict: rows.filter((row) => row.status === 'Conflict').length,
    unassigned: schedule
      ? rows.filter((row) => row.status === 'Unassigned').length
      : shortlisted.length,
    applicationsClosed,
    allApplicationsReviewed,
    canConfirm: Boolean(
      schedule &&
      schedule.status === 'Draft' &&
      campaign.status === 'Published' &&
      scheduleMatchesSetup(schedule, campaign) &&
      applicationsClosed &&
      allApplicationsReviewed &&
      setupValid &&
      invalidRowCountIds.length === 0 &&
      rows.length === shortlisted.length &&
      rows.every((row) => row.status === 'Proposed'),
    ),
    blockingApplicationIds: [...blocking].sort(compare),
  };

  if (mode === 'empty') {
    for (const field of [
      'totalApplications',
      'reviewedApplications',
      'shortlistedApplications',
      'proposed',
      'conflict',
      'unassigned',
    ]) {
      summary[field] = 0;
    }
  }
  return summary;
}

function recheckStoredSchedule(store, campaign, storedSchedule) {
  if (!storedSchedule) return null;
  const storedRowsState = inspectStoredRows(
    storedSchedule,
    shortlistedApplications(store, campaign.id),
  );
  const rows = deriveSchedule(store, campaign, storedSchedule, storedRowsState);
  return {
    schedule: {
      campaignId: campaign.id,
      date: storedSchedule.date,
      window: storedSchedule.window ? { ...storedSchedule.window } : null,
      durationMinutes: storedSchedule.durationMinutes,
      status: storedSchedule.status,
      confirmedAt: storedSchedule.confirmedAt ?? null,
      rows,
    },
    summary: buildSummary(
      store,
      campaign,
      storedSchedule,
      rows,
      'normal',
      storedRowsState.invalidRowCountIds,
    ),
    invalidRowCountIds: storedRowsState.invalidRowCountIds,
  };
}

function scheduleResponse(store, campaign, storedSchedule, mode = 'normal') {
  const checked = recheckStoredSchedule(store, campaign, storedSchedule);
  const schedule = checked?.schedule ?? null;
  const rows = schedule?.rows ?? [];
  return {
    status: 200,
    body: {
      schedule,
      summary: buildSummary(
        store,
        campaign,
        storedSchedule,
        rows,
        mode,
        checked?.invalidRowCountIds ?? [],
      ),
    },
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
    const schedule = store.schedules.find(
      (item) => item.campaignId === campaignId,
    );
    if (write && schedule?.status === 'Confirmed') {
      return error(
        409,
        'CAMPAIGN_LOCKED',
        'The confirmed campaign is read-only.',
      );
    }
    return handle(context, campaign, schedule);
  });
}

function listCandidateTimes(window, durationMinutes) {
  const times = [];
  if (
    !isRecord(window) ||
    !isTime(window.start) ||
    !isTime(window.end) ||
    !durationOptions.has(durationMinutes)
  )
    return times;
  for (
    let start = timeMinutes(window.start);
    start + durationMinutes <= timeMinutes(window.end);
    start += durationMinutes
  ) {
    times.push({
      start: formatTime(start),
      end: formatTime(start + durationMinutes),
    });
  }
  return times;
}

function unassignedFromContext(
  store,
  campaign,
  schedule,
  application,
  assignedRows,
) {
  return unassignedReason(
    store,
    campaign,
    schedule,
    {
      applicationId: application.id,
      applicantId: application.applicantId,
      applicantName:
        catalogueMap(store.applicants).get(application.applicantId)?.name ?? '',
      _application: application,
    },
    assignedRows,
  );
}

function generateAssignments(store, campaign, schedule) {
  const applications = shortlistedApplications(store, campaign.id);
  const interviewerCatalogue = catalogueMap(store.interviewers);
  const roomCatalogue = catalogueMap(store.rooms);
  const qualified = interviewerAssignments(campaign);
  const rooms = [...new Set(campaign.roomIds ?? [])]
    .map((id) => roomCatalogue.get(id))
    .filter(Boolean)
    .sort((a, b) => compare(a.id, b.id));
  const generated = [];
  const starts = listCandidateTimes(
    campaign.interviewWindow,
    campaign.durationMinutes,
  );

  for (const application of applications) {
    const applicantRanges = availabilityForApplication(campaign, application);
    const interviewers = [...qualified.values()]
      .filter((interviewer) =>
        interviewer.positionIds.includes(application.positionId),
      )
      .sort((a, b) => compare(a.id, b.id));
    let placement = null;

    for (const time of starts) {
      if (!covers(applicantRanges, time.start, time.end)) continue;
      for (const interviewer of interviewers) {
        if (!covers(interviewer.availability ?? [], time.start, time.end))
          continue;
        const busyApplicant = generated.some(
          (row) =>
            row.applicantId === application.applicantId &&
            validInterval(row) &&
            overlaps(time, row.time),
        );
        const busyInterviewer = generated.some(
          (row) =>
            row.interviewerId === interviewer.id &&
            validInterval(row) &&
            overlaps(time, row.time),
        );
        if (busyApplicant || busyInterviewer) continue;

        for (const room of rooms) {
          if (!covers(room.availability ?? [], time.start, time.end)) continue;
          const busyRoom = generated.some(
            (row) =>
              row.roomId === room.id &&
              validInterval(row) &&
              overlaps(time, row.time),
          );
          if (!busyRoom) {
            placement = {
              applicationId: application.id,
              time: { ...time },
              interviewerId: interviewer.id,
              roomId: room.id,
            };
            break;
          }
        }
        if (placement) break;
      }
      if (placement) break;
    }

    const row = placement ?? unassignedRow(application.id);
    const joined = assignmentView(store, campaign, application, row);
    generated.push({
      ...row,
      applicantId: application.applicantId,
      applicantName: joined.applicantName,
    });
    if (!placement)
      row.reason = unassignedFromContext(
        store,
        campaign,
        schedule,
        application,
        generated.slice(0, -1),
      );
  }
  return generated.map(({ applicationId, time, interviewerId, roomId }) => ({
    applicationId,
    time,
    interviewerId,
    roomId,
  }));
}

function incompleteSetupError(campaign) {
  const setup = validateSetup(campaign);
  return setup.valid
    ? undefined
    : error(
        409,
        'INTERVIEW_SETUP_INCOMPLETE',
        'Configure a valid interview date, window and duration first.',
        setup.fieldErrors,
      );
}

function validateTimeObject(value, path, fieldErrors) {
  if (!isRecord(value)) {
    fieldErrors[path] = 'Enter a time object or null.';
    return;
  }
  checkKeys(value, ['start', 'end'], `${path}.`, fieldErrors);
  for (const field of ['start', 'end']) {
    if (!isTime(value[field]))
      fieldErrors[`${path}.${field}`] = 'Enter a time in 24-hour HH:mm format.';
  }
  if (
    isTime(value.start) &&
    isTime(value.end) &&
    timeMinutes(value.start) >= timeMinutes(value.end)
  ) {
    fieldErrors[`${path}.end`] = 'End time must be after start time.';
  }
}

function validateRows(body, store, campaign) {
  if (!isRecord(body)) return invalid({ body: 'Enter a JSON object.' });
  const fieldErrors = Object.create(null);
  checkKeys(body, ['rows'], '', fieldErrors);
  if (!Object.hasOwn(body, 'rows'))
    fieldErrors.rows = 'This field is required.';
  if (!Array.isArray(body.rows))
    fieldErrors.rows = 'Enter a list of schedule rows.';
  if (!Array.isArray(body.rows)) return invalid(fieldErrors);

  const applications = shortlistedApplications(store, campaign.id);
  const byId = new Map(
    applications.map((application) => [application.id, application]),
  );
  const used = new Set();
  for (const [index, row] of body.rows.entries()) {
    const path = `rows.${index}`;
    if (!isRecord(row)) {
      fieldErrors[path] = 'Enter a schedule row object.';
      continue;
    }
    checkKeys(
      row,
      ['applicationId', 'time', 'interviewerId', 'roomId'],
      `${path}.`,
      fieldErrors,
    );
    for (const field of ['applicationId', 'time', 'interviewerId', 'roomId']) {
      if (!Object.hasOwn(row, field))
        fieldErrors[`${path}.${field}`] = 'This field is required.';
    }

    if (!isId(row.applicationId))
      fieldErrors[`${path}.applicationId`] =
        'Enter a non-empty application ID.';
    else if (used.has(row.applicationId))
      fieldErrors[`${path}.applicationId`] = 'Use each application once.';
    else if (!byId.has(row.applicationId))
      fieldErrors[`${path}.applicationId`] =
        'Choose a Shortlisted application in this campaign.';
    used.add(row.applicationId);

    if (row.time !== null)
      validateTimeObject(row.time, `${path}.time`, fieldErrors);
    if (
      row.interviewerId !== null &&
      (!isId(row.interviewerId) ||
        !store.interviewers.some((item) => item.id === row.interviewerId))
    ) {
      fieldErrors[`${path}.interviewerId`] =
        'Choose an existing interviewer or leave this field empty.';
    }
    if (
      row.roomId !== null &&
      (!isId(row.roomId) || !store.rooms.some((item) => item.id === row.roomId))
    ) {
      fieldErrors[`${path}.roomId`] =
        'Choose an existing room or leave this field empty.';
    }

    const allEmpty =
      row.time === null && row.interviewerId === null && row.roomId === null;
    const allSet =
      row.time !== null && row.interviewerId !== null && row.roomId !== null;
    if (!allEmpty && !allSet) {
      const message =
        'Provide time, interviewer and room together, or leave all assignment fields empty.';
      if (row.time === null) fieldErrors[`${path}.time`] = message;
      if (row.interviewerId === null)
        fieldErrors[`${path}.interviewerId`] = message;
      if (row.roomId === null) fieldErrors[`${path}.roomId`] = message;
    }
  }

  for (const application of applications) {
    if (!used.has(application.id))
      fieldErrors.rows =
        'Include exactly one row for every Shortlisted application.';
  }
  if (body.rows.length !== applications.length)
    fieldErrors.rows =
      'Include exactly one row for every Shortlisted application.';

  if (Object.keys(fieldErrors).length) return invalid(fieldErrors);
}

function getSchedule(context, campaign, schedule) {
  const refusal = validateBodylessRequest(context);
  if (refusal) return refusal;
  return scheduleResponse(context.store, campaign, schedule, context.mode);
}

function saveSchedule(context, campaign) {
  const refusal = validateQuery(context.query);
  if (refusal) return refusal;
  const rowsError = validateRows(context.body, context.store, campaign);
  if (rowsError) return rowsError;
  const setupError = incompleteSetupError(campaign);
  if (setupError) return setupError;

  const schedule = {
    campaignId: campaign.id,
    date: campaign.interviewDate,
    window: { ...campaign.interviewWindow },
    durationMinutes: campaign.durationMinutes,
    status: 'Draft',
    confirmedAt: null,
    rows: context.body.rows.map(
      ({ applicationId, time, interviewerId, roomId }) => ({
        applicationId,
        time: time === null ? null : { start: time.start, end: time.end },
        interviewerId,
        roomId,
      }),
    ),
  };
  const index = context.store.schedules.findIndex(
    (item) => item.campaignId === campaign.id,
  );
  if (index < 0) context.store.schedules.push(schedule);
  else context.store.schedules[index] = schedule;
  return scheduleResponse(context.store, campaign, schedule, context.mode);
}

function generateSchedule(context, campaign) {
  const refusal = validateBodylessRequest(context);
  if (refusal) return refusal;
  const setupError = incompleteSetupError(campaign);
  if (setupError) return setupError;

  const schedule = {
    campaignId: campaign.id,
    date: campaign.interviewDate,
    window: { ...campaign.interviewWindow },
    durationMinutes: campaign.durationMinutes,
    status: 'Draft',
    confirmedAt: null,
    rows: [],
  };
  schedule.rows = generateAssignments(context.store, campaign, schedule);
  const index = context.store.schedules.findIndex(
    (item) => item.campaignId === campaign.id,
  );
  if (index < 0) context.store.schedules.push(schedule);
  else context.store.schedules[index] = schedule;
  return scheduleResponse(context.store, campaign, schedule, context.mode);
}

function csvCell(value) {
  const cell = value == null ? '' : String(value);
  return /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
}

function exportSchedule(context, campaign, schedule) {
  const refusal = validateBodylessRequest(context);
  if (refusal) return refusal;
  if (!schedule)
    return error(
      404,
      'SCHEDULE_NOT_FOUND',
      'Save or generate a Draft schedule first.',
    );

  const { rows } = recheckStoredSchedule(
    context.store,
    campaign,
    schedule,
  ).schedule;
  const headings = [
    'applicationId',
    'applicantName',
    'positionTitle',
    'date',
    'start',
    'end',
    'interviewerName',
    'roomName',
    'status',
    'reason',
  ];
  const lines = [headings.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.applicationId,
        row.applicantName,
        row.positionTitle,
        schedule.date,
        row.time?.start ?? '',
        row.time?.end ?? '',
        row.interviewerName ?? '',
        row.roomName ?? '',
        row.status,
        row.reason ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  }
  const filename = `${campaign.id.replace(/[^A-Za-z0-9_-]/g, '_')}-schedule.csv`;
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
    body: `${lines.join('\r\n')}\r\n`,
  };
}

function confirmationTimestamp() {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());
  return `${currentDate()}T${time}+07:00`;
}

function confirmSchedule(context, campaign, schedule) {
  const refusal = validateBodylessRequest(context);
  if (refusal) return refusal;

  const checked = recheckStoredSchedule(context.store, campaign, schedule);
  const currentSchedule = checked?.schedule ?? null;
  const summary =
    checked?.summary ??
    buildSummary(context.store, campaign, null, [], 'normal');
  const fieldErrors = Object.create(null);
  if (campaign.status !== 'Published')
    fieldErrors.campaignStatus =
      'Publish the campaign before confirming its schedule.';
  if (!summary.applicationsClosed)
    fieldErrors.closesOn =
      'Applications must be closed before confirming the schedule.';
  if (!summary.allApplicationsReviewed)
    fieldErrors.applications =
      'Review every application before confirming the schedule.';
  Object.assign(fieldErrors, validateSetup(campaign).fieldErrors);
  if (!currentSchedule || currentSchedule.status !== 'Draft')
    fieldErrors.schedule = 'Save or generate a Draft schedule first.';
  else if (!scheduleMatchesSetup(schedule, campaign))
    fieldErrors.schedule =
      'Update the Draft schedule to match current Interview Setup.';

  if (
    Object.keys(fieldErrors).length ||
    summary.blockingApplicationIds.length ||
    !summary.canConfirm
  ) {
    return error(
      409,
      'SCHEDULE_CONFIRMATION_BLOCKED',
      'Resolve the campaign and schedule blockers before confirmation.',
      fieldErrors,
      summary.blockingApplicationIds,
    );
  }

  schedule.status = 'Confirmed';
  schedule.confirmedAt = confirmationTimestamp();
  return scheduleResponse(context.store, campaign, schedule, context.mode);
}

export function registerRoutes(register) {
  const campaignSchedule = '/api/executive/campaigns/:campaignId/schedule';
  register('GET', campaignSchedule, withCampaign(getSchedule));
  register('PUT', campaignSchedule, withCampaign(saveSchedule, true));
  register(
    'POST',
    `${campaignSchedule}/generate`,
    withCampaign(generateSchedule, true),
  );
  register('GET', `${campaignSchedule}/export`, withCampaign(exportSchedule));
  register(
    'POST',
    `${campaignSchedule}/confirm`,
    withCampaign(confirmSchedule, true),
  );
}
