import { today, toLocalIso } from './config/clock.mjs';
import { isDate, isTime, minutes } from './http/campaign-validation.mjs';

function scheduleSetupErrors(campaign) {
  const { interviewDate, interviewWindow, durationMinutes, closesOn } =
    campaign;
  const errors = {};
  if (!isDate(interviewDate))
    errors.interviewDate = 'Choose a valid interview date in Interview Setup.';
  else if (isDate(closesOn) && interviewDate <= closesOn)
    errors.interviewDate = 'Choose an interview date after applications close.';

  const validDuration = [15, 20, 30].includes(durationMinutes);
  if (!validDuration)
    errors.durationMinutes = 'Choose 15, 20 or 30 minutes in Interview Setup.';
  const { start, end } = interviewWindow ?? {};
  if (!isTime(start) || !isTime(end) || start >= end)
    errors.interviewWindow =
      'Choose a valid same-day interview window in Interview Setup.';
  else if (validDuration && minutes(end) - minutes(start) < durationMinutes)
    errors.interviewWindow =
      'The interview window must fit at least one full interview.';
  return errors;
}

function formatTime(total) {
  const hours = String(Math.floor(total / 60)).padStart(2, '0');
  const mins = String(total % 60).padStart(2, '0');
  return `${hours}:${mins}`;
}

function candidateTimes({ interviewWindow, durationMinutes }) {
  const times = [];
  const end = minutes(interviewWindow.end);
  for (
    let start = minutes(interviewWindow.start);
    start + durationMinutes <= end;
    start += durationMinutes
  ) {
    times.push({
      start: formatTime(start),
      end: formatTime(start + durationMinutes),
    });
  }
  return times;
}

function mergeRanges(ranges) {
  const merged = [];
  for (const { start, end } of [...ranges].sort((a, b) =>
    a.start.localeCompare(b.start),
  )) {
    const last = merged.at(-1);
    if (!last || start > last.end) merged.push({ start, end });
    else if (end > last.end) last.end = end;
  }
  return merged;
}

function covers(ranges, time) {
  return ranges.some(
    ({ start, end }) => start <= time.start && time.end <= end,
  );
}

function overlaps(a, b) {
  return a.start < b.end && b.start < a.end;
}

const blankAssignment = { time: null, interviewerId: null, roomId: null };

export function schedulingContext(campaign, setup, applications) {
  const setupErrors = scheduleSetupErrors(campaign);
  const setupValid = !Object.keys(setupErrors).length;
  const slots = new Map(
    campaign.availabilitySlots.map((slot) => [slot.id, slot]),
  );
  const shortlisted = applications.filter(
    ({ status }) => status === 'Shortlisted',
  );
  const applicantRanges = new Map(
    shortlisted.map(({ applicationId, availabilitySlotIds }) => [
      applicationId,
      mergeRanges(
        availabilitySlotIds.map((id) => slots.get(id)).filter(Boolean),
      ),
    ]),
  );
  const interviewerRanges = setup.interviewers.map((person) => ({
    ...person,
    availability: mergeRanges(person.availability),
  }));
  const roomRanges = setup.rooms.map((room) => ({
    ...room,
    availability: mergeRanges(room.availability),
  }));
  const selectedRooms = roomRanges.filter(({ id }) =>
    setup.roomIds.includes(id),
  );

  return {
    campaign,
    setupErrors,
    setupValid,
    applications,
    shortlisted,
    applicantRanges,
    selectedRooms,
    times: setupValid ? candidateTimes(campaign) : [],
    interviewers: new Map(
      interviewerRanges.map((person) => [person.id, person]),
    ),
    rooms: new Map(roomRanges.map((room) => [room.id, room])),
    selectedRoomIds: new Set(setup.roomIds),
  };
}

function availabilityDescription(ranges) {
  if (!ranges.length) return 'has no declared availability';
  return `is available ${ranges.map(({ start, end }) => `from ${start} to ${end}`).join(' and ')}`;
}

function findPlacement(context, application, assigned) {
  const qualified = [...context.interviewers.values()].filter(
    ({ positionIds }) => positionIds.includes(application.positionId),
  );
  if (!qualified.length)
    return {
      reason: `No interviewer is qualified for ${application.positionTitle}.`,
    };
  if (!context.setupValid)
    return {
      reason:
        'A valid interview date, window and duration are required before this application can be assigned.',
    };

  const applicantRanges = context.applicantRanges.get(
    application.applicationId,
  );
  const blockedIds = new Set();
  const bookedInterviewers = new Set();
  let applicantBooked = false;
  let sharedTime = false;
  let freePair = false;
  for (const time of context.times) {
    if (!covers(applicantRanges, time)) continue;
    const overlapping = assigned.filter((row) => overlaps(time, row.time));
    const applicantBookings = overlapping.filter(
      ({ applicantId }) => applicantId === application.applicantId,
    );
    for (const interviewer of qualified) {
      if (!covers(interviewer.availability, time)) continue;
      sharedTime = true;
      const interviewerBookings = overlapping.filter(
        ({ interviewerId }) => interviewerId === interviewer.id,
      );
      if (applicantBookings.length || interviewerBookings.length) {
        applicantBooked ||= Boolean(applicantBookings.length);
        if (interviewerBookings.length)
          bookedInterviewers.add(interviewer.name);
        for (const { applicationId } of [
          ...applicantBookings,
          ...interviewerBookings,
        ])
          blockedIds.add(applicationId);
        continue;
      }
      freePair = true;
      const room = context.selectedRooms.find(
        ({ id, availability }) =>
          covers(availability, time) &&
          !overlapping.some(({ roomId }) => roomId === id),
      );
      if (room)
        return {
          assignment: { time, interviewerId: interviewer.id, roomId: room.id },
        };
    }
  }

  if (!sharedTime) {
    const staff =
      qualified.length === 1
        ? `The qualified interviewer ${availabilityDescription(qualified[0].availability)}.`
        : `Qualified interviewers: ${qualified.map(({ name, availability }) => `${name} ${availabilityDescription(availability)}`).join('; ')}.`;
    return {
      reason: `The applicant ${availabilityDescription(applicantRanges)}. ${staff}`,
    };
  }
  if (!freePair) {
    const resources = [];
    if (applicantBooked)
      resources.push(`the applicant ${application.applicantName}`);
    if (bookedInterviewers.size)
      resources.push(
        `qualified interviewer ${[...bookedInterviewers].join(', ')}`,
      );
    return {
      reason: `Every shared time is blocked by ${resources.join(' and ')}. Blocking applications: ${[...blockedIds].sort().join(', ')}.`,
    };
  }
  return {
    reason: context.selectedRooms.length
      ? 'A free applicant and qualified interviewer are available, but no selected room is both available and free for that time.'
      : 'A free applicant and qualified interviewer are available, but no rooms are selected for this campaign.',
  };
}

export function generateDraft(context) {
  const assigned = [];
  return context.shortlisted.map((application) => {
    const { applicationId, applicantId } = application;
    const { assignment } = findPlacement(context, application, assigned);
    const row = { applicationId, ...(assignment ?? blankAssignment) };
    if (assignment) assigned.push({ ...row, applicantId });
    return row;
  });
}

function assignmentReasons(context, row) {
  const reasons = [];
  const { interviewWindow, durationMinutes } = context.campaign;
  const { time } = row;
  const interviewer = context.interviewers.get(row.interviewerId);
  const room = context.rooms.get(row.roomId);
  if (!context.setupValid) reasons.push('Interview setup is incomplete.');
  if (!interviewWindow || !covers([interviewWindow], time))
    reasons.push('The assignment is outside the configured interview window.');
  if (minutes(time.end) - minutes(time.start) !== durationMinutes)
    reasons.push(`The assignment must last ${durationMinutes} minutes.`);
  if (!covers(context.applicantRanges.get(row.applicationId), time))
    reasons.push('The applicant is unavailable at this time.');
  if (!interviewer?.positionIds.includes(row.positionId))
    reasons.push(`The interviewer is not qualified for ${row.positionTitle}.`);
  if (!covers(interviewer?.availability ?? [], time))
    reasons.push('The interviewer is unavailable at this time.');
  if (!context.selectedRoomIds.has(row.roomId))
    reasons.push(
      `${room?.name ?? row.roomId} is no longer selected for this campaign.`,
    );
  if (!covers(room?.availability ?? [], time))
    reasons.push(
      `Room ${room?.name ?? row.roomId} is unavailable at this time.`,
    );
  return reasons;
}

const overlapResources = [
  ['applicantId', 'Applicant'],
  ['interviewerId', 'Interviewer'],
  ['roomId', 'Room'],
];

function checkRows(context, storedRows) {
  const stored = new Map(storedRows.map((row) => [row.applicationId, row]));
  const rows = context.shortlisted.map(
    ({
      applicationId,
      applicantId,
      applicantName,
      positionId,
      positionTitle,
      availabilitySlotIds,
    }) => {
      const { time, interviewerId, roomId } =
        stored.get(applicationId) ?? blankAssignment;
      return {
        applicationId,
        applicantId,
        applicantName,
        positionId,
        positionTitle,
        availabilitySlotIds,
        time,
        interviewerId,
        roomId,
        interviewerName: context.interviewers.get(interviewerId)?.name ?? null,
        roomName: context.rooms.get(roomId)?.name ?? null,
      };
    },
  );
  const assigned = rows.filter(({ time }) => time !== null);
  return rows.map((row) => {
    if (row.time === null) {
      const { reason } = findPlacement(context, row, assigned);
      return {
        ...row,
        status: 'Unassigned',
        conflictingApplicationIds: [],
        reason:
          reason ??
          'A valid placement exists; this application has not yet been assigned.',
      };
    }
    const reasons = assignmentReasons(context, row);
    const conflicts = new Set();
    const overlapping = assigned.filter(
      (other) => other !== row && overlaps(row.time, other.time),
    );
    for (const [field, label] of overlapResources) {
      const ids = overlapping
        .filter((other) => other[field] === row[field])
        .map(({ applicationId }) => applicationId);
      if (ids.length) reasons.push(`${label} overlaps with ${ids.join(', ')}.`);
      for (const id of ids) conflicts.add(id);
    }
    return {
      ...row,
      status: reasons.length ? 'Conflict' : 'Proposed',
      conflictingApplicationIds: [...conflicts].sort(),
      reason: reasons.join(' ') || null,
    };
  });
}

export function scheduleView(context, saved) {
  const { campaign, applications, shortlisted, setupValid } = context;
  const rows = saved ? checkRows(context, saved.rows) : [];
  const schedule = saved
    ? {
        campaignId: campaign.id,
        date: campaign.interviewDate,
        window: campaign.interviewWindow,
        durationMinutes: campaign.durationMinutes,
        status: saved.confirmedAt ? 'Confirmed' : 'Draft',
        confirmedAt: toLocalIso(saved.confirmedAt),
        rows,
      }
    : null;
  const proposed = rows.filter(({ status }) => status === 'Proposed');
  const proposedIds = new Set(
    proposed.map(({ applicationId }) => applicationId),
  );
  const reviewedApplications = applications.filter(
    ({ status }) => status !== 'Submitted',
  ).length;
  const blockingApplicationIds = applications
    .filter(
      ({ applicationId, status }) =>
        status !== 'Rejected' && !proposedIds.has(applicationId),
    )
    .map(({ applicationId }) => applicationId);
  const applicationsClosed =
    isDate(campaign.closesOn) && today() > campaign.closesOn;
  const allApplicationsReviewed = reviewedApplications === applications.length;
  return {
    schedule,
    summary: {
      totalApplications: applications.length,
      reviewedApplications,
      shortlistedApplications: shortlisted.length,
      proposed: proposed.length,
      conflict: rows.filter(({ status }) => status === 'Conflict').length,
      unassigned: saved
        ? rows.filter(({ status }) => status === 'Unassigned').length
        : shortlisted.length,
      applicationsClosed,
      allApplicationsReviewed,
      canConfirm:
        schedule?.status === 'Draft' &&
        campaign.status === 'Published' &&
        setupValid &&
        applicationsClosed &&
        allApplicationsReviewed &&
        !blockingApplicationIds.length,
      blockingApplicationIds,
    },
  };
}
