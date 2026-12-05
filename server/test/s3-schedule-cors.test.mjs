import assert from 'node:assert/strict';
import { test } from 'node:test';
import { request, signIn, useApi } from './support/api.mjs';

useApi();

test('S3 C8 schedule read succeeds without allowing any origin or reflecting the attacker origin', async () => {
  const origin = 'http://attacker.example';
  const response = await request(
    'GET',
    '/api/executive/campaigns/fall-2026/schedule',
    { token: await signIn('exec'), headers: { Origin: origin } },
  );

  assert.equal(response.status, 200, `Read schedule: ${response.text}`);
  assert.equal(response.body.schedule.campaignId, 'fall-2026');
  const allowedOrigins = (
    response.headers.get('access-control-allow-origin') ?? ''
  )
    .split(',')
    .map((value) => value.trim());
  assert.ok(
    !allowedOrigins.includes('*'),
    'The wildcard origin is not allowed',
  );
  assert.ok(
    !allowedOrigins.includes(origin),
    'The attacker origin is not reflected',
  );
});
