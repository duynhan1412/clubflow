import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import './support/setup.mjs';
import { query, transaction } from '../src/db/pool.mjs';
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

const campaignId = 'fall-2026';
const campaignPath = `/api/executive/campaigns/${campaignId}`;
const schedulePath = `${campaignPath}/schedule`;
const confirmPath = `${schedulePath}/confirm`;
const setupPath = `${campaignPath}/interview-setup`;
const screeningPath = '/api/executive/applications/A01';
const applicationPath = '/api/campaigns/fall-2026/applications';
const myApplicationsPath = '/api/me/applications';

async function ok(method, path, token, body) {
  const response = await request(method, path, { token, body });
  assert.equal(response.status, 200, `${method} ${path}: ${response.text}`);
  return response.body;
}

function assertConflict(response, code, applicationIds, label, fields = []) {
  assert.equal(response.status, 409, `${label}: ${response.text}`);
  assert.ok(expectErrorShape(response.body));
  assert.equal(response.body.error.code, code);
  const { fieldErrors, applicationIds: actualIds } = response.body.error;
  assert.deepEqual(Object.keys(fieldErrors).sort(), [...fields].sort());
  for (const field of fields) {
    assert.equal(typeof fieldErrors[field], 'string');
    assert.ok(fieldErrors[field].trim(), `Explain the blocker at ${field}`);
  }
  assert.deepEqual(actualIds, applicationIds);
}

function assignmentFields({ applicationId, time, interviewerId, roomId }) {
  return { applicationId, time, interviewerId, roomId };
}

async function assertConfirmationBlocked(token, draft, fields, applicationIds) {
  assert.equal(draft.schedule.status, 'Draft');
  assert.equal(draft.schedule.confirmedAt, null);
  assert.equal(draft.summary.canConfirm, false);
  assert.deepEqual(draft.summary.blockingApplicationIds, applicationIds);
  assertConflict(
    await request('POST', confirmPath, { token }),
    'SCHEDULE_CONFIRMATION_BLOCKED',
    applicationIds,
    'Confirm blocked Draft',
    fields,
  );
  assert.deepEqual(await ok('GET', schedulePath, token), draft);
}

async function repairDraft(token, draft) {
  const { interviewSetup } = await ok('GET', setupPath, token);
  const {
    interviewDate,
    interviewWindow,
    durationMinutes,
    roomIds,
    interviewers,
  } = interviewSetup;
  const repairedSetup = {
    interviewDate,
    interviewWindow,
    durationMinutes,
    roomIds,
    interviewers: interviewers.map(({ id, positionIds, availability }) => ({
      id,
      positionIds,
      availability: id === 'interviewer-1' ? [interviewWindow] : availability,
    })),
  };
  const setup = await ok('PUT', setupPath, token, repairedSetup);
  const rows = draft.schedule.rows.map(assignmentFields);
  const a02 = rows.find(({ applicationId }) => applicationId === 'A02');
  a02.time = { start: '09:20', end: '09:40' };
  const a04 = rows.find(({ applicationId }) => applicationId === 'A04');
  a04.time = { start: '10:00', end: '10:20' };
  a04.interviewerId = 'interviewer-1';
  a04.roomId = 'room-1';
  const repaired = await ok('PUT', schedulePath, token, { rows });
  assert.equal(repaired.schedule.status, 'Draft');
  assert.equal(repaired.summary.canConfirm, true);
  assert.deepEqual(repaired.summary.blockingApplicationIds, []);
  assert.deepEqual(repaired.schedule.rows.map(assignmentFields), rows);
  return { repairedSetup, setup, rows };
}

function submitAsStudentB(token) {
  return request('POST', applicationPath, {
    token,
    form: applicationForm({ positionId: 'pos-content' }),
  });
}

async function waitForCampaignQueue(holderPid, expected, response) {
  const deadline = performance.now() + 5000;
  let completion;
  response.then(
    ({ status }) => {
      completion = status;
    },
    (error) => {
      completion = error.message;
    },
  );
  do {
    if (completion !== undefined)
      assert.fail(
        `HTTP request ${expected} finished before the campaign lock was released (${completion})`,
      );
    // Count direct and indirect waiters so the test does not depend on a handler's SQL text.
    const { rows } = await query(
      `WITH RECURSIVE waiting(pid) AS (
         SELECT $1::integer
         UNION
         SELECT activity.pid
         FROM pg_stat_activity activity
         JOIN waiting ON waiting.pid = ANY(pg_blocking_pids(activity.pid))
         WHERE activity.datname = current_database()
       )
       SELECT count(*)::integer - 1 AS count FROM waiting`,
      [holderPid],
    );
    if (rows[0].count >= expected) return;
    await setTimeout(25);
  } while (performance.now() < deadline);
  assert.fail(
    `Expected ${expected} HTTP requests waiting on the campaign lock`,
  );
}

async function queueCampaignWrites(operations) {
  const responses = [];
  try {
    // The test transaction controls request order without changing any seeded data.
    await transaction(async (client) => {
      const { rows } = await client.query(
        'SELECT pg_backend_pid() AS pid FROM campaigns WHERE id = $1 FOR UPDATE',
        [campaignId],
      );
      for (const [index, operation] of operations.entries()) {
        const response = operation();
        responses.push(response);
        await waitForCampaignQueue(rows[0].pid, index + 1, response);
      }
    });
    return await Promise.all(responses);
  } finally {
    await Promise.allSettled(responses);
  }
}

function parseCsvRows(csv) {
  const source = csv.endsWith('\n') ? csv : `${csv}\n`;
  const field = /(?:"((?:[^"]|"")*)"|([^,"\r\n]*))(,|\r?\n)/uy;
  const rows = [];
  let row = [];
  for (let offset = 0; offset < source.length; offset = field.lastIndex) {
    const match = field.exec(source);
    assert.ok(match, `Invalid CSV field at offset ${offset}`);
    const [, quoted, bare, delimiter] = match;
    row.push(quoted === undefined ? bare : quoted.replaceAll('""', '"'));
    if (delimiter !== ',') {
      rows.push(row);
      row = [];
    }
  }
  return rows;
}

function assertConfirmedCsv(csv, schedule) {
  assert.equal(csv.status, 200, `Export confirmed schedule: ${csv.text}`);
  assert.match(
    csv.headers.get('content-type'),
    /^text\/csv;\s*charset=utf-8$/iu,
  );
  assert.equal(
    csv.headers.get('content-disposition'),
    'attachment; filename="fall-2026-schedule.csv"',
  );
  const header = [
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
  const rows = schedule.rows.map((row) => [
    row.applicationId,
    row.applicantName,
    row.positionTitle,
    schedule.date,
    row.time.start,
    row.time.end,
    row.interviewerName,
    row.roomName,
    row.status,
    row.reason ?? '',
  ]);
  assert.deepEqual(parseCsvRows(csv.text), [header, ...rows]);
}

test('R7 refuses confirmation on the inclusive intake closing day', async () => {
  const token = await signIn('exec');
  await repairDraft(token, await ok('GET', schedulePath, token));
  const { campaign } = await ok('PATCH', campaignPath, token, {
    closesOn: process.env.APP_TODAY,
  });
  assert.equal(campaign.closesOn, process.env.APP_TODAY);

  const draft = await ok('GET', schedulePath, token);
  assert.equal(draft.summary.applicationsClosed, false);
  assert.equal(draft.summary.allApplicationsReviewed, true);
  await assertConfirmationBlocked(token, draft, ['closesOn'], []);
});

test('R7 refuses confirmation while an application is awaiting review', async () => {
  const token = await signIn('exec');
  const { campaign } = await ok('GET', campaignPath, token);
  await repairDraft(token, await ok('GET', schedulePath, token));
  await ok('PATCH', campaignPath, token, { closesOn: process.env.APP_TODAY });
  const submission = await submitAsStudentB(await signIn('studentB'));
  assert.equal(
    submission.status,
    201,
    `Submit application: ${submission.text}`,
  );
  const { id, status } = submission.body.application;
  assert.equal(status, 'Submitted');
  await ok('PATCH', campaignPath, token, { closesOn: campaign.closesOn });

  const draft = await ok('GET', schedulePath, token);
  assert.equal(draft.summary.applicationsClosed, true);
  assert.equal(draft.summary.allApplicationsReviewed, false);
  await assertConfirmationBlocked(token, draft, ['applications'], [id]);
});

test('R7 names Shortlisted applications without valid assignments, then confirms and locks the repaired Draft', async () => {
  const token = await signIn('exec');
  const before = await ok('GET', schedulePath, token);
  assert.equal(before.summary.applicationsClosed, true);
  assert.equal(before.summary.allApplicationsReviewed, true);
  assert.equal(before.summary.conflict, 2);
  assert.equal(before.summary.unassigned, 1);
  await assertConfirmationBlocked(token, before, [], ['A01', 'A02', 'A04']);

  const titles = new Map([
    ['pos-content', 'Writer, Community'],
    ['pos-communications', 'Writer "Community"'],
    ['pos-design', 'Writer\nEvening shift'],
  ]);
  const { campaign: original } = await ok('GET', campaignPath, token);
  const departments = original.departments.map(
    ({ positions, ...department }) => ({
      ...department,
      positions: positions.map((position) => ({
        ...position,
        title: titles.get(position.id) ?? position.title,
      })),
    }),
  );
  await ok('PATCH', campaignPath, token, { departments });

  const { repairedSetup, setup, rows } = await repairDraft(token, before);
  const confirmed = await ok('POST', confirmPath, token);
  assert.equal(confirmed.schedule.status, 'Confirmed');
  assert.match(confirmed.schedule.confirmedAt, /T.*(?:Z|[+-]\d{2}:?\d{2})$/);
  assert.ok(Number.isFinite(Date.parse(confirmed.schedule.confirmedAt)));
  assert.deepEqual(confirmed.schedule.rows.map(assignmentFields), rows);
  assert.equal(confirmed.summary.canConfirm, false);
  assert.deepEqual(await ok('GET', schedulePath, token), confirmed);
  for (const [positionId, title] of titles) {
    const row = confirmed.schedule.rows.find(
      (item) => item.positionId === positionId,
    );
    assert.equal(row?.positionTitle, title);
  }
  const csv = await request('GET', `${schedulePath}/export`, { token });
  assertConfirmedCsv(csv, confirmed.schedule);

  const campaign = await ok('GET', campaignPath, token);
  const screening = await ok('GET', screeningPath, token);
  const student = await signIn('studentB');
  const applications = await ok('GET', myApplicationsPath, student);
  const declined = await submitAsStudentB(student);
  assertConflict(declined, 'CAMPAIGN_CLOSED', [], 'Apply after confirmation');

  const writes = [
    ['PATCH', campaignPath, { name: 'Attempted edit after confirmation' }],
    ['POST', `${campaignPath}/publish`],
    ['PUT', setupPath, { ...repairedSetup, roomIds: [] }],
    ['PATCH', screeningPath, { status: 'Rejected' }],
    ['PUT', schedulePath, { rows: before.schedule.rows.map(assignmentFields) }],
    ['POST', `${schedulePath}/generate`],
    ['POST', confirmPath],
  ];
  for (const [method, path, body] of writes) {
    const refused = await request(method, path, { token, body });
    assertConflict(refused, 'CAMPAIGN_LOCKED', [], `${method} ${path}`);
  }

  assert.deepEqual(await ok('GET', schedulePath, token), confirmed);
  assert.deepEqual(await ok('GET', campaignPath, token), campaign);
  assert.deepEqual(await ok('GET', setupPath, token), setup);
  assert.deepEqual(await ok('GET', screeningPath, token), screening);
  assert.deepEqual(await ok('GET', myApplicationsPath, student), applications);
});

test('R7 confirmation serializes concurrent campaign, setup, application, screening and schedule writes', async () => {
  const token = await signIn('exec');
  const student = await signIn('studentB');
  const before = await ok('GET', schedulePath, token);
  const { repairedSetup, setup, rows } = await repairDraft(token, before);
  const otherScreeningPath = '/api/executive/applications/A05';

  const [reviewed, published, blocked] = await queueCampaignWrites([
    () =>
      request('PATCH', otherScreeningPath, {
        token,
        body: { status: 'Shortlisted' },
      }),
    () => request('POST', `${campaignPath}/publish`, { token }),
    () => request('POST', confirmPath, { token }),
  ]);
  assert.equal(reviewed.status, 200, reviewed.text);
  assert.equal(reviewed.body.application.status, 'Shortlisted');
  assert.equal(published.status, 200, published.text);
  assert.equal(published.body.campaign.status, 'Published');
  assertConflict(
    blocked,
    'SCHEDULE_CONFIRMATION_BLOCKED',
    ['A05'],
    'Confirm after a concurrent shortlist decision',
  );
  assert.equal((await ok('GET', schedulePath, token)).schedule.status, 'Draft');
  await ok('PATCH', otherScreeningPath, token, { status: 'Rejected' });

  const campaign = await ok('GET', campaignPath, token);
  const applications = await ok('GET', myApplicationsPath, student);
  const writes = [
    ['PATCH', campaignPath, { closesOn: process.env.APP_TODAY }],
    ['PUT', setupPath, { ...repairedSetup, roomIds: [] }],
    ['PATCH', screeningPath, { status: 'Rejected' }],
    ['PUT', schedulePath, { rows: before.schedule.rows.map(assignmentFields) }],
    ['POST', `${schedulePath}/generate`],
    ['POST', confirmPath],
  ];
  const [confirmed, declined, ...refusals] = await queueCampaignWrites([
    () => request('POST', confirmPath, { token }),
    () => submitAsStudentB(student),
    ...writes.map(
      ([method, path, body]) =>
        () =>
          request(method, path, { token, body }),
    ),
  ]);
  assert.equal(confirmed.status, 200, confirmed.text);
  assert.equal(confirmed.body.schedule.status, 'Confirmed');
  assert.deepEqual(confirmed.body.schedule.rows.map(assignmentFields), rows);
  assertConflict(declined, 'CAMPAIGN_CLOSED', [], 'Concurrent application');
  for (const [index, [method, path]] of writes.entries()) {
    assertConflict(refusals[index], 'CAMPAIGN_LOCKED', [], `${method} ${path}`);
  }
  assert.deepEqual(await ok('GET', schedulePath, token), confirmed.body);
  assert.deepEqual(await ok('GET', campaignPath, token), campaign);
  assert.deepEqual(await ok('GET', setupPath, token), setup);
  assert.deepEqual(await ok('GET', myApplicationsPath, student), {
    applications: applications.applications.map((application) => ({
      ...application,
      interview: {
        date: '2026-11-10',
        start: '09:20',
        end: '09:40',
        roomName: 'Lab 3',
      },
    })),
  });
});
