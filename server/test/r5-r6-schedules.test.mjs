import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  expectErrorShape,
  request,
  resetDemo,
  signIn,
  useApi,
} from './support/api.mjs';
import { applicationForm } from './support/fixtures.mjs';

useApi();
beforeEach(resetDemo);

const seedSchedule = '/api/executive/campaigns/fall-2026/schedule';
const firstSlot = { start: '09:00', end: '09:20' };
const secondSlot = { start: '09:20', end: '09:40' };
const openWindow = { start: '09:00', end: '09:40' };
const partialOverlap = { start: '09:10', end: '09:30' };
const intakeInterviewDate = '2026-11-16';
const seedRows = [
  assignment('A01', firstSlot, 'interviewer-1', 'room-1'),
  assignment('A02', secondSlot, 'interviewer-2', 'room-1'),
  assignment('A03', secondSlot, 'interviewer-3', 'room-2'),
  assignment('A04', null, null, null),
];

function assignment(applicationId, time, interviewerId, roomId) {
  return { applicationId, time, interviewerId, roomId };
}

function assignments(rows) {
  return rows.map(({ applicationId, time, interviewerId, roomId }) =>
    assignment(applicationId, time, interviewerId, roomId),
  );
}

async function generate(path, token) {
  const response = await request('POST', `${path}/generate`, { token });
  assert.equal(response.status, 200, `Generate Draft: ${response.text}`);
  assert.equal(response.body.schedule.status, 'Draft');
  return response.body;
}

async function save(path, token, rows) {
  const response = await request('PUT', path, { token, body: { rows } });
  assert.equal(response.status, 200, `Save Draft: ${response.text}`);
  assert.equal(response.body.schedule.status, 'Draft');
  assert.deepEqual(assignments(response.body.schedule.rows), rows);
  return response.body;
}

async function readSchedule(path, token) {
  const response = await request('GET', path, { token });
  assert.equal(response.status, 200, `Read saved schedule: ${response.text}`);
  return response.body;
}

function assertUnassigned(row, reason) {
  assert.equal(row.status, 'Unassigned');
  assert.equal(row.time, null);
  assert.equal(row.interviewerId, null);
  assert.equal(row.roomId, null);
  assert.deepEqual(row.conflictingApplicationIds, []);
  assert.match(row.reason, reason);
}

test('R5 generation follows the seeded placement order and explains A04 being Unassigned', async () => {
  const token = await signIn('exec');
  const { schedule, summary } = await generate(seedSchedule, token);

  assert.equal(schedule.durationMinutes, 20);
  assert.deepEqual(assignments(schedule.rows), seedRows);
  const [a01, a02, a03, a04] = schedule.rows;
  for (const row of [a01, a02, a03]) assertProposed(row);
  assertUnassigned(a04, /availab/i);
  for (const time of ['09:00', '10:00', '11:00']) {
    assert.ok(
      a04.reason.includes(time),
      `The reason describes availability at ${time}`,
    );
  }
  assert.deepEqual(
    [summary.totalApplications, summary.shortlistedApplications],
    [5, 4],
    'The rejected application has no schedule row',
  );
  assert.equal(summary.proposed, 3);
  assert.equal(summary.conflict, 0);
  assert.equal(summary.unassigned, 1);
  assert.equal(summary.applicationsClosed, true);
});

async function createOpenIntake(
  token,
  {
    interviewWindow = openWindow,
    durationMinutes = 20,
    roomIds = ['room-2', 'room-1'],
    interviewerAvailability = [interviewWindow, interviewWindow],
    availabilitySlotIds = ['slot-1', 'slot-2'],
  } = {},
) {
  const id = 'schedule-test-intake';
  const executive = `/api/executive/campaigns/${id}`;
  const positionId = 'writer';
  const draft = await request('POST', '/api/executive/campaigns', {
    token,
    body: {
      id,
      name: 'Schedule test intake',
      hostClub: 'Test club',
      description: 'Recruit content writers.',
      instructions: 'Select a position and submit a PDF CV.',
      opensOn: process.env.APP_TODAY,
      closesOn: '2026-11-12',
      departments: [
        {
          id: 'content',
          name: 'Content',
          positions: [
            {
              id: positionId,
              title: 'Writer',
              description: 'Write club news.',
              requirements: 'Clear writing and teamwork.',
              quota: 2,
            },
          ],
        },
      ],
    },
  });
  assert.equal(draft.status, 201, `Create campaign: ${draft.text}`);
  const setup = await request('PUT', `${executive}/interview-setup`, {
    token,
    body: {
      interviewDate: intakeInterviewDate,
      interviewWindow,
      durationMinutes,
      roomIds,
      interviewers: interviewerAvailability
        .map((range, index) => ({
          id: `interviewer-${index + 1}`,
          positionIds: [positionId],
          availability: [range],
        }))
        .reverse(),
    },
  });
  assert.equal(setup.status, 200, `Configure interview setup: ${setup.text}`);
  const published = await request('POST', `${executive}/publish`, { token });
  assert.equal(published.status, 200, `Publish campaign: ${published.text}`);

  const ids = [];
  for (const [account, studentId] of [
    ['studentA', '24127101'],
    ['studentB', '23127215'],
  ]) {
    const submitted = await request(
      'POST',
      `/api/campaigns/${id}/applications`,
      {
        token: await signIn(account),
        form: applicationForm({
          positionId,
          studentId,
          availabilitySlotIds,
        }),
      },
    );
    assert.equal(
      submitted.status,
      201,
      `Submit application: ${submitted.text}`,
    );
    assert.equal(submitted.body.application.status, 'Submitted');
    ids.push(submitted.body.application.id);
  }
  return { executive, path: `${executive}/schedule`, ids };
}

async function shortlist(token, id) {
  const reviewed = await request('PATCH', `/api/executive/applications/${id}`, {
    token,
    body: { status: 'Shortlisted' },
  });
  assert.equal(reviewed.status, 200, `Shortlist ${id}: ${reviewed.text}`);
  assert.equal(reviewed.body.application.status, 'Shortlisted');
}

test('R5 chooses the first time, interviewer and room by contract order and skips Submitted applications', async () => {
  const token = await signIn('exec');
  const {
    path,
    ids: [shortlisted],
  } = await createOpenIntake(token);
  await shortlist(token, shortlisted);

  const { schedule, summary } = await generate(path, token);
  assert.deepEqual(assignments(schedule.rows), [
    assignment(shortlisted, firstSlot, 'interviewer-1', 'room-1'),
  ]);
  assertProposed(schedule.rows[0]);
  assert.equal(summary.totalApplications, 2);
  assert.equal(summary.shortlistedApplications, 1);
  assert.equal(summary.applicationsClosed, false);
});

test('R5 prefers an earlier time even when its qualified interviewer has a higher ID', async () => {
  const token = await signIn('exec');
  const {
    path,
    ids: [id],
  } = await createOpenIntake(token, {
    interviewerAvailability: [secondSlot, firstSlot],
  });
  await shortlist(token, id);

  const { schedule } = await generate(path, token);
  assert.deepEqual(assignments(schedule.rows), [
    assignment(id, firstSlot, 'interviewer-2', 'room-1'),
  ]);
  assertProposed(schedule.rows[0]);
});

for (const { name, setup, reason } of [
  {
    name: 'no interviewer is qualified',
    setup: { interviewerAvailability: [], roomIds: [] },
    reason: /qualif/i,
  },
  {
    name: 'no room is selected',
    setup: { roomIds: [] },
    reason: /\brooms?\b/i,
  },
]) {
  test(`R5 explains an Unassigned application when ${name}`, async () => {
    const token = await signIn('exec');
    const {
      path,
      ids: [id],
    } = await createOpenIntake(token, setup);
    await shortlist(token, id);

    const { schedule, summary } = await generate(path, token);
    assert.equal(schedule.rows.length, 1);
    assert.equal(schedule.rows[0].applicationId, id);
    assertUnassigned(schedule.rows[0], reason);
    assert.equal(summary.shortlistedApplications, 1);
    assert.equal(summary.unassigned, 1);
  });
}

test('R5 explains a booked interviewer by naming the blocking application in the reason', async () => {
  const token = await signIn('exec');
  const {
    path,
    ids: [first, second],
  } = await createOpenIntake(token, {
    interviewerAvailability: [firstSlot],
    availabilitySlotIds: ['slot-1'],
  });
  await shortlist(token, second);
  await shortlist(token, first);

  const { schedule } = await generate(path, token);
  assert.deepEqual(assignments(schedule.rows), [
    assignment(first, firstSlot, 'interviewer-1', 'room-1'),
    assignment(second, null, null, null),
  ]);
  assertProposed(schedule.rows[0]);
  const row = schedule.rows[1];
  assertUnassigned(row, /\binterviewer\b/i);
  assert.ok(row.reason.includes(first), `The reason names ${first}`);
});

test('R5 explains an Unassigned application when its free interviewer has no free selected room', async () => {
  const token = await signIn('exec');
  const {
    path,
    ids: [first, second],
  } = await createOpenIntake(token, {
    roomIds: ['room-1'],
    availabilitySlotIds: ['slot-1'],
  });
  await shortlist(token, first);
  await shortlist(token, second);

  const { schedule } = await generate(path, token);
  assert.deepEqual(assignments(schedule.rows), [
    assignment(first, firstSlot, 'interviewer-1', 'room-1'),
    assignment(second, null, null, null),
  ]);
  assertProposed(schedule.rows[0]);
  assertUnassigned(schedule.rows[1], /\brooms?\b/i);
});

for (const [durationMinutes, middle, end, shortenedEnd] of [
  [15, '09:15', '09:30', '09:20'],
  [30, '09:30', '10:00', '09:35'],
]) {
  test(`R5 generates ${durationMinutes}-minute appointments and ignores the trailing interval`, async () => {
    const token = await signIn('exec');
    const interviewWindow = { start: '09:00', end };
    const {
      executive,
      path,
      ids: [first, second],
    } = await createOpenIntake(token, {
      durationMinutes,
      interviewWindow,
      interviewerAvailability: [interviewWindow],
    });
    await shortlist(token, first);
    await shortlist(token, second);

    const { schedule } = await generate(path, token);
    assert.equal(schedule.durationMinutes, durationMinutes);
    assert.deepEqual(assignments(schedule.rows), [
      assignment(
        first,
        { start: '09:00', end: middle },
        'interviewer-1',
        'room-1',
      ),
      assignment(second, { start: middle, end }, 'interviewer-1', 'room-1'),
    ]);
    for (const row of schedule.rows) assertProposed(row);

    const setup = await request('PUT', `${executive}/interview-setup`, {
      token,
      body: {
        interviewDate: intakeInterviewDate,
        interviewWindow: { ...interviewWindow, end: shortenedEnd },
        durationMinutes,
        roomIds: ['room-1', 'room-2'],
        interviewers: [
          {
            id: 'interviewer-1',
            positionIds: ['writer'],
            availability: [interviewWindow],
          },
        ],
      },
    });
    assert.equal(setup.status, 200, `Shorten interview window: ${setup.text}`);
    const shortened = await generate(path, token);
    assert.deepEqual(assignments(shortened.schedule.rows), [
      assignment(
        first,
        { start: '09:00', end: middle },
        'interviewer-1',
        'room-1',
      ),
      assignment(second, null, null, null),
    ]);
    assertProposed(shortened.schedule.rows[0]);
    assertUnassigned(shortened.schedule.rows[1], /\S/);
  });
}

function assertProposed(row) {
  assert.equal(row.status, 'Proposed', `${row.applicationId} is Proposed`);
  assert.deepEqual(row.conflictingApplicationIds, []);
  assert.equal(row.reason, null);
}

async function checkOverlap(
  path,
  token,
  validRows,
  first,
  second,
  edit,
  resource,
) {
  const baseline = await save(path, token, validRows);
  assert.equal(baseline.summary.conflict, 0);
  const overlappingRows = validRows.map((row) =>
    row.applicationId === second ? { ...row, ...edit } : row,
  );
  const overlap = await save(path, token, overlappingRows);
  assert.equal(overlap.summary.conflict, 2);
  assert.deepEqual(await readSchedule(path, token), overlap);
  for (const [id, otherId] of [
    [first, second],
    [second, first],
  ]) {
    const row = overlap.schedule.rows.find(
      ({ applicationId }) => applicationId === id,
    );
    assert.equal(row.status, 'Conflict', `${id} is Conflict`);
    assert.deepEqual(row.conflictingApplicationIds, [otherId]);
    assert.match(row.reason, resource);
    assert.ok(
      row.reason.includes(otherId),
      `The reason for ${id} names ${otherId}`,
    );
  }

  const repaired = await save(path, token, validRows);
  assert.equal(repaired.summary.conflict, 0);
  assert.deepEqual(await readSchedule(path, token), repaired);
  for (const row of repaired.schedule.rows.filter(({ applicationId }) =>
    [first, second].includes(applicationId),
  ))
    assertProposed(row);
}

test('R6 an applicant-only overlap names both applications and clears after moving one', async () => {
  const token = await signIn('exec');
  const rows = seedRows.map((row) =>
    row.applicationId === 'A02' ? { ...row, roomId: 'room-3' } : row,
  );
  await checkOverlap(
    seedSchedule,
    token,
    rows,
    'A01',
    'A02',
    {
      time: firstSlot,
    },
    /\bapplicant\b/i,
  );
});

test('R6 a room-only overlap names both applications and clears after changing rooms', async () => {
  const token = await signIn('exec');
  await checkOverlap(
    seedSchedule,
    token,
    seedRows,
    'A02',
    'A03',
    {
      roomId: 'room-1',
    },
    /\broom\b/i,
  );
});

test('R6 a partial interviewer-only overlap names both applications and clears at the slot boundary', async () => {
  const token = await signIn('exec');
  const {
    path,
    ids: [first, second],
  } = await createOpenIntake(token);
  await shortlist(token, first);
  await shortlist(token, second);

  const rows = [
    assignment(first, firstSlot, 'interviewer-1', 'room-1'),
    assignment(second, secondSlot, 'interviewer-1', 'room-2'),
  ];
  await checkOverlap(
    path,
    token,
    rows,
    first,
    second,
    {
      time: partialOverlap,
    },
    /\binterviewer\b/i,
  );
});

test('R6 accepts an appointment covered by two adjacent applicant availability slots', async () => {
  const token = await signIn('exec');
  const {
    path,
    ids: [id],
  } = await createOpenIntake(token);
  await shortlist(token, id);
  const { schedule } = await save(path, token, [
    assignment(id, partialOverlap, 'interviewer-1', 'room-1'),
  ]);
  assertProposed(schedule.rows[0]);
});

test('R6 reports all overlapping resources and sorted unique IDs even when a row fails qualification', async () => {
  const token = await signIn('exec');
  const rows = [
    assignment('A01', partialOverlap, 'interviewer-1', 'room-1'),
    assignment('A02', partialOverlap, 'interviewer-1', 'room-1'),
    assignment('A03', secondSlot, 'interviewer-3', 'room-1'),
    seedRows[3],
  ];
  const { schedule, summary } = await save(seedSchedule, token, rows);
  assert.equal(summary.conflict, 3);
  for (const [row, expectedIds] of [
    [schedule.rows[0], ['A02', 'A03']],
    [schedule.rows[1], ['A01', 'A03']],
    [schedule.rows[2], ['A01', 'A02']],
  ]) {
    assert.equal(row.status, 'Conflict');
    assert.deepEqual(row.conflictingApplicationIds, expectedIds);
    assert.match(row.reason, /\broom\b/i);
    for (const id of expectedIds) assert.ok(row.reason.includes(id));
  }
  for (const row of schedule.rows.slice(0, 2)) {
    assert.match(row.reason, /\bapplicant\b/i);
    assert.match(row.reason, /\binterviewer\b/i);
  }
  assert.match(schedule.rows[1].reason, /qualif/i);
});

test('R6 refuses a Rejected application in a Draft update and keeps the previous schedule', async () => {
  const token = await signIn('exec');
  const before = await save(seedSchedule, token, seedRows);
  const refused = await request('PUT', seedSchedule, {
    token,
    body: { rows: [...seedRows, assignment('A05', null, null, null)] },
  });
  assert.equal(
    refused.status,
    400,
    `Refuse Rejected application: ${refused.text}`,
  );
  assert.ok(expectErrorShape(refused.body));
  assert.equal(refused.body.error.code, 'VALIDATION_FAILED');
  assert.ok(refused.body.error.fieldErrors['rows.4.applicationId']?.trim());
  assert.deepEqual(await readSchedule(seedSchedule, token), before);
});
