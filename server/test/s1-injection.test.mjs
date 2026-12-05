import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emails, password, request, useApi } from './support/api.mjs';

useApi();

const payloads = ["' OR '1'='1", "'; DROP TABLE accounts; --", "' OR 1=1 --"];

test('S1 sign-in with SQL in the e-mail or password fails without a 500', async () => {
  for (const payload of payloads) {
    for (const body of [
      { email: payload, password: payload },
      { email: emails.exec, password: payload },
      { email: `${emails.exec}${payload}`, password },
    ]) {
      const response = await request('POST', '/api/session', { body });
      assert.equal(response.status, 401, JSON.stringify(body));
      assert.equal(response.body.error.code, 'INVALID_CREDENTIALS');
    }
  }
  const valid = await request('POST', '/api/session', {
    body: { email: emails.exec, password },
  });
  assert.equal(
    valid.status,
    200,
    'the accounts table still answers a real sign-in',
  );
});
