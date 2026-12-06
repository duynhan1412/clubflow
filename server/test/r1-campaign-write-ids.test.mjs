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

const campaignPath = '/api/executive/campaigns';
const acceptedId = 'é'.repeat(127) + 'a'; // 255 UTF-8 bytes
const oversizedId = 'é'.repeat(128); // 256 UTF-8 bytes
const position = {
  id: acceptedId,
  title: 'Writer',
  description: 'Write club news.',
  requirements: 'Clear writing.',
  quota: 1,
};
const department = { id: acceptedId, name: 'Content', positions: [position] };
const draft = {
  id: acceptedId,
  name: 'ID boundary',
  departments: [department],
};

const nestedCases = [
  {
    name: 'department ID',
    field: 'departments.0.id',
    departments: [{ ...department, id: oversizedId }],
  },
  {
    name: 'position ID',
    field: 'departments.0.positions.0.id',
    departments: [
      { ...department, positions: [{ ...position, id: oversizedId }] },
    ],
  },
];
const cases = [
  { name: 'campaign ID', field: 'id', method: 'POST', id: oversizedId },
  ...nestedCases.flatMap((entry) => [
    { ...entry, method: 'POST', id: 'r1-oversized-nested-id' },
    { ...entry, method: 'PATCH', id: acceptedId },
  ]),
];

for (const {
  name,
  field,
  departments = draft.departments,
  method,
  id,
} of cases) {
  test(`R1 ${method} refuses a ${name} over 255 UTF-8 bytes without changing state`, async () => {
    const token = await signIn('exec');
    const created = await request('POST', campaignPath, { token, body: draft });
    assert.equal(
      created.status,
      201,
      'A 255-byte ID is accepted in each field',
    );
    assert.equal(created.body.campaign.id, acceptedId);
    assert.deepEqual(created.body.campaign.departments, draft.departments);

    const detailPath = `${campaignPath}/${encodeURIComponent(id)}`;
    const body = { name: 'Invalid ID edit', departments };
    const creating = method === 'POST';
    const refused = await request(
      method,
      creating ? campaignPath : detailPath,
      {
        token,
        body: creating ? { ...body, id } : body,
      },
    );
    assert.equal(refused.status, 400, `Reject the 256-byte ID at ${field}`);
    assert.ok(expectErrorShape(refused.body));
    const { code, fieldErrors, applicationIds } = refused.body.error;
    assert.equal(code, 'VALIDATION_FAILED');
    assert.deepEqual(Object.keys(fieldErrors), [field]);
    assert.match(fieldErrors[field], /\S/);
    assert.deepEqual(applicationIds, []);

    const saved = await request('GET', detailPath, { token });
    if (creating) {
      assert.equal(saved.status, 404, 'The refused create leaves no campaign');
      assert.equal(saved.body.error.code, 'CAMPAIGN_NOT_FOUND');
    } else {
      assert.equal(saved.status, 200, 'The original Draft can still be read');
      assert.deepEqual(saved.body.campaign, created.body.campaign);
    }
  });
}
