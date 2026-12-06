import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { request, resetDemo, signIn, useApi } from './support/api.mjs';

useApi();
beforeEach(resetDemo);

const detail = (token, id) =>
  request('GET', `/api/executive/applications/${id}`, { token });

test('R4 rejecting A01 and changing its note leaves A02 as it was', async () => {
  const token = await signIn('exec');
  const before = (await detail(token, 'A02')).body.application;
  assert.equal(before.status, 'Shortlisted');

  const response = await request('PATCH', '/api/executive/applications/A01', {
    token,
    body: { status: 'Rejected', internalNote: 'Ghi chú mới chỉ cho A01.' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.application.status, 'Rejected');
  assert.equal(
    response.body.application.internalNote,
    'Ghi chú mới chỉ cho A01.',
  );
  assert.deepEqual(response.body.application.otherApplicationIds, ['A02']);

  const after = (await detail(token, 'A02')).body.application;
  assert.equal(after.status, 'Shortlisted');
  assert.equal(after.internalNote, before.internalNote);
});

test('R4 shortlisting A02 again does not change A01', async () => {
  const token = await signIn('exec');
  await request('PATCH', '/api/executive/applications/A01', {
    token,
    body: { status: 'Rejected' },
  });
  const response = await request('PATCH', '/api/executive/applications/A02', {
    token,
    body: { status: 'Shortlisted' },
  });
  assert.equal(response.status, 200);
  assert.equal(
    (await detail(token, 'A01')).body.application.status,
    'Rejected',
  );
});

test('R4 a decision other than Shortlisted or Rejected is refused with a message for status', async () => {
  const token = await signIn('exec');
  const response = await request('PATCH', '/api/executive/applications/A05', {
    token,
    body: { status: 'Accepted' },
  });
  assert.equal(response.status, 400);
  assert.ok(response.body.error.fieldErrors.status);
  assert.equal(
    (await detail(token, 'A05')).body.application.status,
    'Rejected',
  );
});
