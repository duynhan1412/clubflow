import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import './support/setup.mjs';
import { query } from '../src/db/pool.mjs';
import { request, resetDemo, signIn, useApi } from './support/api.mjs';

useApi();
beforeEach(resetDemo);

async function noteOfA01() {
  const { rows } = await query(
    "SELECT internal_note FROM applications WHERE id = 'A01'",
  );
  return rows[0].internal_note;
}

test('S4 studentB reads only their own application and list', async () => {
  const token = await signIn('studentB');
  const own = await request('GET', '/api/me/applications/A03', { token });
  assert.equal(own.status, 200);
  assert.equal(own.body.application.id, 'A03');

  const foreign = await request('GET', '/api/me/applications/A01', { token });
  assert.equal(foreign.status, 404);

  const mine = await request('GET', '/api/me/applications', { token });
  assert.equal(mine.status, 200);
  assert.deepEqual(
    mine.body.applications.map(({ id }) => id),
    ['A03'],
  );
});

test('S4 an applicant cannot open a CV, list or decide applications; no token gets 401', async () => {
  const token = await signIn('studentB');
  assert.equal(
    (await request('GET', '/api/applications/A01/cv', { token })).status,
    403,
  );
  assert.equal((await request('GET', '/api/applications/A01/cv')).status, 401);
  assert.equal(
    (
      await request('GET', '/api/executive/campaigns/fall-2026/applications', {
        token,
      })
    ).status,
    403,
  );

  const studentA = await signIn('studentA');
  const decide = await request('PATCH', '/api/executive/applications/A01', {
    token: studentA,
    body: { status: 'Rejected' },
  });
  assert.equal(decide.status, 403);

  const exec = await signIn('exec');
  const check = await request('GET', '/api/executive/applications/A01', {
    token: exec,
  });
  assert.equal(check.status, 200, 'the Executive can still read A01');
  assert.equal(check.body.application.status, 'Shortlisted', 'nothing changed');
});

test('S4 the screening note on A01 appears in no answer to its applicant', async () => {
  const note = await noteOfA01();
  const exec = await signIn('exec');
  const detail = await request('GET', '/api/executive/applications/A01', {
    token: exec,
  });
  assert.equal(
    detail.body.application.internalNote,
    note,
    'the Executive sees the note',
  );

  const token = await signIn('studentA');
  for (const path of [
    '/api/me/applications',
    '/api/me/applications/A01',
    '/api/me/applications/A02',
  ]) {
    const response = await request('GET', path, { token });
    assert.equal(response.status, 200, path);
    assert.ok(!response.text.includes(note), `${path} leaks the note`);
    assert.ok(
      !response.text.includes('internalNote'),
      `${path} has an internalNote field`,
    );
  }
});
