import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { confirmSeedSchedule } from './support/fixtures.mjs';
import { request, resetDemo, signIn, useApi } from './support/api.mjs';

useApi();
beforeEach(resetDemo);

const assessment = {
  rating: 4,
  recommendation: 'Recommend',
  comments: 'Trình bày rõ ràng, có bài mẫu tốt.',
};

test('R8 only the assigned interviewer submits one assessment, after confirmation', async () => {
  const contentInterviewer = await signIn('int-content');
  const path = '/api/me/interviews/A01/assessment';

  const draft = await request('PUT', path, {
    token: contentInterviewer,
    body: assessment,
  });
  assert.equal(
    draft.status,
    404,
    'no assessment while the schedule is a Draft',
  );

  await confirmSeedSchedule();
  const otherInterviewer = await request('PUT', path, {
    token: await signIn('int-comms'),
    body: assessment,
  });
  assert.equal(
    otherInterviewer.status,
    404,
    'int-comms is not assigned to A01',
  );

  const first = await request('PUT', path, {
    token: contentInterviewer,
    body: assessment,
  });
  assert.equal(first.status, 200);
  assert.equal(first.body.assessment.interviewerId, 'interviewer-1');
  assert.equal(first.body.assessment.rating, 4);

  const second = await request('PUT', path, {
    token: contentInterviewer,
    body: { ...assessment, rating: 5 },
  });
  assert.equal(second.status, 409);
  assert.equal(second.body.error.code, 'ASSESSMENT_ALREADY_SUBMITTED');

  const interviews = await request('GET', '/api/me/interviews', {
    token: contentInterviewer,
  });
  assert.deepEqual(
    interviews.body.interviews.map(({ applicationId }) => applicationId),
    ['A01', 'A04'],
  );
  assert.equal(interviews.body.interviews[0].assessment.rating, 4);
});

test('R8 an assessment with an invalid rating or empty comments is refused', async () => {
  await confirmSeedSchedule();
  const response = await request('PUT', '/api/me/interviews/A02/assessment', {
    token: await signIn('int-comms'),
    body: { rating: 7, recommendation: 'Recommend', comments: '' },
  });
  assert.equal(response.status, 400);
  assert.deepEqual(Object.keys(response.body.error.fieldErrors).sort(), [
    'comments',
    'rating',
  ]);
});

test('R8 results wait for confirmation and only Shortlisted applications get one', async () => {
  const exec = await signIn('exec');
  const early = await request('PUT', '/api/executive/applications/A01/result', {
    token: exec,
    body: { result: 'Pass' },
  });
  assert.equal(early.status, 409);
  assert.equal(early.body.error.code, 'SCHEDULE_NOT_CONFIRMED');

  await confirmSeedSchedule();
  const rejected = await request(
    'PUT',
    '/api/executive/applications/A05/result',
    {
      token: exec,
      body: { result: 'Pass' },
    },
  );
  assert.equal(rejected.status, 409);
  assert.deepEqual(rejected.body.error.applicationIds, ['A05']);
});

test('R8 Pass and Fail are per application; the applicant sees each after publication with a notification', async () => {
  await confirmSeedSchedule();
  const exec = await signIn('exec');
  const studentA = await signIn('studentA');
  const put = (id, result) =>
    request('PUT', `/api/executive/applications/${id}/result`, {
      token: exec,
      body: { result },
    });

  assert.equal((await put('A01', 'Pass')).status, 200);
  const a02 = await put('A02', 'Fail');
  assert.equal(a02.status, 200);
  assert.equal(a02.body.result.value, 'Fail');
  assert.equal(a02.body.result.publishedAt, null);

  const hidden = await request('GET', '/api/me/applications', {
    token: studentA,
  });
  assert.deepEqual(
    hidden.body.applications.map(({ result }) => result),
    [null, null],
  );

  const publish = await request(
    'POST',
    '/api/executive/campaigns/fall-2026/results/publish',
    { token: exec },
  );
  assert.equal(publish.status, 200);
  assert.deepEqual(publish.body, {
    publishedApplicationIds: ['A01', 'A02'],
    notificationsCreated: 2,
  });

  const shown = await request('GET', '/api/me/applications', {
    token: studentA,
  });
  assert.deepEqual(
    shown.body.applications.map(({ id, result }) => [id, result]),
    [
      ['A01', 'Pass'],
      ['A02', 'Fail'],
    ],
  );
  const notifications = await request('GET', '/api/me/notifications', {
    token: studentA,
  });
  assert.deepEqual(
    notifications.body.notifications.map(({ applicationId }) => applicationId),
    ['A01', 'A02'],
  );
  const others = await request('GET', '/api/me/notifications', {
    token: await signIn('studentB'),
  });
  assert.deepEqual(others.body.notifications, []);

  const change = await put('A02', 'Pass');
  assert.equal(change.status, 409);
  assert.equal(change.body.error.code, 'RESULT_ALREADY_PUBLISHED');
});
