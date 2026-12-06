import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import './support/setup.mjs';
import { query } from '../src/db/pool.mjs';
import { confirmSeedSchedule } from './support/fixtures.mjs';
import { request, resetDemo, signIn, useApi } from './support/api.mjs';

useApi();
beforeEach(resetDemo);

test('S4 int-comms cannot read A01 or its CV or assess it, before or after confirmation', async () => {
  const token = await signIn('int-comms');
  assert.equal(
    (await request('GET', '/api/applications/A01/cv', { token })).status,
    404,
  );
  await confirmSeedSchedule();
  assert.equal(
    (await request('GET', '/api/applications/A01/cv', { token })).status,
    404,
  );
  assert.equal(
    (await request('GET', '/api/applications/A02/cv', { token })).status,
    200,
    'its own A02 CV opens',
  );
  const assess = await request('PUT', '/api/me/interviews/A01/assessment', {
    token,
    body: {
      rating: 3,
      recommendation: 'Consider',
      comments: 'Không được phân công.',
    },
  });
  assert.equal(assess.status, 404);
  const { rows } = await query('SELECT count(*)::int AS n FROM assessments');
  assert.equal(rows[0].n, 0);

  const own = await request('PUT', '/api/me/interviews/A02/assessment', {
    token,
    body: {
      rating: 4,
      recommendation: 'Recommend',
      comments: 'Phỏng vấn được phân công.',
    },
  });
  assert.equal(own.status, 200, 'int-comms assesses its own A02');
});

test('S4 an interviewer lists only their own confirmed interviews; other roles get 403', async () => {
  await confirmSeedSchedule();
  const interviews = await request('GET', '/api/me/interviews', {
    token: await signIn('int-comms'),
  });
  assert.equal(interviews.status, 200);
  assert.deepEqual(
    interviews.body.interviews.map(({ applicationId }) => applicationId),
    ['A02'],
  );
  assert.equal(
    (
      await request('GET', '/api/me/interviews', {
        token: await signIn('studentA'),
      })
    ).status,
    403,
  );
});

test('S4 studentA cannot record or publish a result', async () => {
  await confirmSeedSchedule();
  const token = await signIn('studentA');
  const record = await request(
    'PUT',
    '/api/executive/applications/A01/result',
    { token, body: { result: 'Pass' } },
  );
  assert.equal(record.status, 403);
  const publish = await request(
    'POST',
    '/api/executive/campaigns/fall-2026/results/publish',
    { token },
  );
  assert.equal(publish.status, 403);
  const exec = await request('PUT', '/api/executive/applications/A01/result', {
    token: await signIn('exec'),
    body: { result: 'Pass' },
  });
  assert.equal(exec.status, 200, 'the Executive can record it');
});

test('S4 the A01 note appears in no interviewer or applicant answer, before and after confirmation and assessment', async () => {
  const { rows } = await query(
    "SELECT internal_note FROM applications WHERE id = 'A01'",
  );
  const note = rows[0].internal_note;
  const reads = {
    studentA: [
      '/api/session',
      '/api/me/applications',
      '/api/me/applications/A01',
      '/api/me/notifications',
    ],
    'int-content': ['/api/session', '/api/me/interviews'],
    'int-comms': ['/api/session', '/api/me/interviews'],
  };
  async function checkAll(stage) {
    for (const [name, paths] of Object.entries(reads)) {
      const token = await signIn(name);
      for (const path of paths) {
        const response = await request('GET', path, { token });
        assert.equal(response.status, 200, `${stage} ${name} ${path}`);
        assert.ok(
          !response.text.includes(note),
          `${stage}: ${name} ${path} leaks the note`,
        );
      }
    }
  }
  await checkAll('draft');
  await confirmSeedSchedule();
  await checkAll('confirmed');
  await request('PUT', '/api/me/interviews/A01/assessment', {
    token: await signIn('int-content'),
    body: { rating: 4, recommendation: 'Recommend', comments: 'Tốt.' },
  });
  await checkAll('assessed');
});
