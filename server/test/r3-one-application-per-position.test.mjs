import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  applicationForm,
  countApplications,
  createOpenCampaign,
} from './support/fixtures.mjs';
import { request, resetDemo, signIn, useApi } from './support/api.mjs';

useApi();
beforeEach(async () => {
  await resetDemo();
  await createOpenCampaign();
});

test('R3 second application for the same position returns 409 with the id of A01', async () => {
  const token = await signIn('studentA');
  const response = await request(
    'POST',
    '/api/campaigns/fall-2026/applications',
    {
      token,
      form: applicationForm({ positionId: 'pos-content' }),
    },
  );
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'APPLICATION_ALREADY_EXISTS');
  assert.deepEqual(response.body.error.applicationIds, ['A01']);
  assert.equal(await countApplications(), 5);
});

test('R3 another position of the same campaign is allowed, the same one again is not', async () => {
  const token = await signIn('studentA');
  const path = '/api/campaigns/test-open/applications';
  const writer = await request('POST', path, {
    token,
    form: applicationForm({ positionId: 'pos-writer' }),
  });
  assert.equal(writer.status, 201);
  assert.equal(writer.body.application.id, 'A06');

  const designer = await request('POST', path, {
    token,
    form: applicationForm({ positionId: 'pos-designer' }),
  });
  assert.equal(designer.status, 201);
  assert.equal(designer.body.application.id, 'A07');

  const again = await request('POST', path, {
    token,
    form: applicationForm({ positionId: 'pos-writer' }),
  });
  assert.equal(again.status, 409);
  assert.deepEqual(again.body.error.applicationIds, ['A06']);
  assert.equal(await countApplications(), 7);
});
