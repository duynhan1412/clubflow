import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectErrorShape, request, useApi } from './support/api.mjs';

useApi();

test('an unknown API path gets 404 in the shared error shape', async () => {
  const response = await request('GET', '/api/no-such-endpoint');
  assert.equal(response.status, 404);
  assert.ok(expectErrorShape(response.body));
});

test('broken JSON gets 400 in the shared error shape, not 500', async () => {
  const response = await request('POST', '/api/no-such-endpoint', {
    body: '{"email": ',
  });
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_FAILED');
  assert.doesNotMatch(response.text, /at .+\.m?js:\d+/);
});
