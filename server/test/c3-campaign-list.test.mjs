import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  expectErrorShape,
  request,
  resetDemo,
  signIn,
  useApi,
} from './support/api.mjs';

useApi();
beforeEach(resetDemo);

const path = '/api/executive/campaigns';

async function createDraft(token, body) {
  const response = await request('POST', path, { token, body });
  assert.equal(response.status, 201, response.text);
}

test('C3 the Executive lists saved Drafts before Published campaigns', async () => {
  const token = await signIn('exec');
  await createDraft(token, { id: 'list-dated', opensOn: '2027-01-10' });
  await createDraft(token, { id: 'list-b', name: 'Draft B' });
  await createDraft(token, { id: 'list-a' });

  const response = await request('GET', path, { token });
  assert.equal(response.status, 200, response.text);
  assert.deepEqual(
    response.body.campaigns.map(({ id }) => id),
    ['list-a', 'list-b', 'list-dated', 'fall-2026'],
  );
  assert.deepEqual(response.body.campaigns[1], {
    id: 'list-b',
    name: 'Draft B',
    hostClub: '',
    status: 'Draft',
    opensOn: null,
    closesOn: null,
  });
  assert.equal(response.body.campaigns[3].status, 'Published');
  assert.equal(response.body.campaigns[3].opensOn, '2026-10-20');
});

test('S4 only an Executive reads the campaign list, and the public list hides Drafts', async () => {
  const token = await signIn('exec');
  await createDraft(token, { id: 'list-hidden', name: 'Hidden Draft' });

  const allowed = await request('GET', path, { token });
  assert.equal(allowed.status, 200, allowed.text);
  assert.ok(allowed.body.campaigns.some(({ id }) => id === 'list-hidden'));

  const signedOut = await request('GET', path);
  assert.equal(signedOut.status, 401);
  assert.ok(expectErrorShape(signedOut.body), signedOut.text);
  assert.equal(signedOut.body.error.code, 'UNAUTHENTICATED');
  for (const name of ['studentA', 'int-content']) {
    const refused = await request('GET', path, { token: await signIn(name) });
    assert.equal(refused.status, 403, name);
    assert.ok(expectErrorShape(refused.body), refused.text);
    assert.equal(refused.body.error.code, 'FORBIDDEN');
    assert.ok(!refused.text.includes('list-hidden'));
  }

  const open = await request('GET', '/api/campaigns');
  assert.equal(open.status, 200);
  assert.ok(!open.text.includes('list-hidden'));
});
