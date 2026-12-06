import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countApplications } from './support/fixtures.mjs';
import { request, signIn, useApi } from './support/api.mjs';

useApi();

const payloads = [
  "' OR '1'='1",
  "'; DROP TABLE applications; --",
  '{"$ne": null}',
];
// Signs in per request: a top-level before() here ran before useApi() had started the app.
const list = async (query) =>
  request(
    'GET',
    `/api/executive/campaigns/fall-2026/applications?${new URLSearchParams(query)}`,
    { token: await signIn('exec') },
  );

test('S1 a real search, filter and sort still work', async () => {
  const all = await list({ sort: 'applicantName', pageSize: '10' });
  assert.equal(all.status, 200);
  assert.equal(all.body.pagination.totalItems, 5);
  const found = await list({
    search: 'minh anh',
    status: 'Shortlisted',
    positionId: 'pos-content',
  });
  assert.equal(found.status, 200);
  assert.deepEqual(
    found.body.applications.map(({ id }) => id),
    ['A01'],
  );
});

test('S1 SQL in search returns no extra rows and never 500', async () => {
  for (const payload of payloads) {
    const response = await list({ search: payload });
    assert.equal(response.status, 200, payload);
    assert.equal(response.body.applications.length, 0, payload);
  }
  assert.equal(
    await countApplications(),
    5,
    'the applications table is intact',
  );
});

test('S1 SQL in a filter or sort parameter is refused with 400', async () => {
  for (const payload of payloads) {
    for (const name of ['status', 'positionId', 'sort', 'page', 'pageSize']) {
      const response = await list({ [name]: payload });
      assert.equal(response.status, 400, `${name}=${payload}`);
      assert.ok(
        response.body.error.fieldErrors[`query.${name}`],
        `${name}=${payload}`,
      );
    }
  }
  const exported = await request(
    'GET',
    `/api/executive/campaigns/fall-2026/applications/export?${new URLSearchParams({ sort: payloads[0] })}`,
    { token: await signIn('exec') },
  );
  assert.equal(exported.status, 400);
  assert.equal(await countApplications(), 5);
});
