import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectErrorShape, request, signIn, useApi } from './support/api.mjs';

useApi();

const campaignPath = '/api/executive/campaigns/fall-2026';
const schedulePath = `${campaignPath}/schedule`;
const setupPath = `${campaignPath}/interview-setup`;
const screeningPath = '/api/executive/applications/A01';

async function ok(method, path, token, body) {
  const response = await request(method, path, { token, body });
  assert.equal(response.status, 200, `${method} ${path}: ${response.text}`);
  return response.body;
}

function assertConflict(response, code, applicationIds, label) {
  assert.equal(response.status, 409, `${label}: ${response.text}`);
  assert.ok(expectErrorShape(response.body));
  assert.equal(response.body.error.code, code);
  assert.deepEqual(response.body.error.fieldErrors, {});
  assert.deepEqual(response.body.error.applicationIds, applicationIds);
}

function assignmentFields({ applicationId, time, interviewerId, roomId }) {
  return { applicationId, time, interviewerId, roomId };
}

test('R7 confirmation names blocking applications, succeeds after repair and locks subsequent writes', async () => {
  const token = await signIn('exec');
  const confirmPath = `${schedulePath}/confirm`;
  const refuse = await request('POST', confirmPath, { token });
  assertConflict(
    refuse,
    'SCHEDULE_CONFIRMATION_BLOCKED',
    ['A01', 'A02', 'A04'],
    'Confirm blocked Draft',
  );
  const before = await ok('GET', schedulePath, token);
  assert.equal(before.schedule.status, 'Draft');
  assert.equal(before.schedule.confirmedAt, null);
  assert.equal(before.summary.applicationsClosed, true);
  assert.equal(before.summary.allApplicationsReviewed, true);
  assert.equal(before.summary.canConfirm, false);
  assert.deepEqual(before.summary.blockingApplicationIds, [
    'A01',
    'A02',
    'A04',
  ]);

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
  const rows = before.schedule.rows.map(assignmentFields);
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

  const confirmed = await ok('POST', confirmPath, token);
  assert.equal(confirmed.schedule.status, 'Confirmed');
  assert.match(confirmed.schedule.confirmedAt, /T.*(?:Z|[+-]\d{2}:?\d{2})$/);
  assert.ok(Number.isFinite(Date.parse(confirmed.schedule.confirmedAt)));
  assert.deepEqual(confirmed.schedule.rows.map(assignmentFields), rows);
  assert.equal(confirmed.summary.canConfirm, false);
  const campaign = await ok('GET', campaignPath, token);
  const screening = await ok('GET', screeningPath, token);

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
});
