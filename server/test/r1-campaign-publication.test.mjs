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

const campaignId = 'r1-intake';
const executivePath = `/api/executive/campaigns/${campaignId}`;
const opensOn = process.env.APP_TODAY;
const closesOn = '2026-11-12';
const interviewSetup = {
  interviewDate: '2026-11-16',
  interviewWindow: { start: '09:00', end: '09:20' },
  durationMinutes: 20,
  roomIds: [],
  interviewers: [],
};

function departments(quota) {
  return [
    {
      id: 'content',
      name: 'Content',
      positions: [
        {
          id: 'writer',
          title: 'Writer',
          description: 'Write club news.',
          requirements: 'Clear writing and teamwork.',
          quota,
        },
      ],
    },
  ];
}

const cases = [
  {
    name: 'a required interview date is missing',
    field: 'interviewDate',
  },
  {
    name: 'the closing date is before the opening date',
    field: 'closesOn',
    draftFields: { closesOn: '2026-11-05' },
    correction: { closesOn },
  },
  {
    name: 'a position has no quota',
    field: 'departments.0.positions.0.quota',
    draftFields: { departments: departments(null) },
    correction: { departments: departments(1) },
  },
];

async function saveInterviewSetup(token) {
  const response = await request('PUT', `${executivePath}/interview-setup`, {
    token,
    body: interviewSetup,
  });
  assert.equal(response.status, 200, `Save interview setup: ${response.text}`);
  assert.equal(
    response.body.interviewSetup.interviewDate,
    interviewSetup.interviewDate,
  );
}

for (const { name, field, draftFields, correction } of cases) {
  test(`R1 publication is refused when ${name} and succeeds after correction`, async () => {
    const token = await signIn('exec');
    const created = await request('POST', '/api/executive/campaigns', {
      token,
      body: {
        id: campaignId,
        name: 'R1 recruitment intake',
        hostClub: 'Test club',
        description: 'Recruit content writers.',
        instructions: 'Select a position and submit a PDF CV.',
        opensOn,
        closesOn,
        departments: departments(1),
        ...draftFields,
      },
    });
    assert.equal(created.status, 201, `Create Draft: ${created.text}`);
    assert.equal(created.body.campaign.id, campaignId);
    assert.equal(created.body.campaign.status, 'Draft');

    if (correction) await saveInterviewSetup(token);

    const refused = await request('POST', `${executivePath}/publish`, {
      token,
    });
    assert.equal(refused.status, 400, `Refuse publication: ${refused.text}`);
    assert.ok(expectErrorShape(refused.body));
    const { code, message, fieldErrors, applicationIds } = refused.body.error;
    assert.equal(code, 'VALIDATION_FAILED');
    assert.ok(message.trim(), 'The error includes a message');
    assert.deepEqual(Object.keys(fieldErrors), [field]);
    assert.equal(typeof fieldErrors[field], 'string');
    assert.ok(fieldErrors[field].trim(), `A message explains ${field}`);
    assert.deepEqual(applicationIds, []);

    const saved = await request('GET', executivePath, { token });
    assert.equal(saved.status, 200, `Read Draft after refusal: ${saved.text}`);
    assert.equal(saved.body.campaign.id, campaignId);
    assert.equal(saved.body.campaign.status, 'Draft');

    if (correction) {
      const edited = await request('PATCH', executivePath, {
        token,
        body: correction,
      });
      assert.equal(edited.status, 200, `Correct Draft: ${edited.text}`);
      assert.equal(edited.body.campaign.status, 'Draft');
    } else {
      await saveInterviewSetup(token);
    }

    const published = await request('POST', `${executivePath}/publish`, {
      token,
    });
    assert.equal(
      published.status,
      200,
      `Publish corrected Draft: ${published.text}`,
    );
    assert.equal(published.body.campaign.id, campaignId);
    assert.equal(published.body.campaign.status, 'Published');

    const publicRead = await request('GET', `/api/campaigns/${campaignId}`);
    assert.equal(
      publicRead.status,
      200,
      `Read public campaign: ${publicRead.text}`,
    );
    const { campaign } = publicRead.body;
    assert.equal(campaign.id, campaignId);
    assert.equal(campaign.status, 'Published');
    assert.equal(campaign.opensOn, opensOn);
    assert.equal(campaign.closesOn, closesOn);
    assert.equal(campaign.interviewDate, interviewSetup.interviewDate);
    assert.deepEqual(campaign.departments, departments(1));
  });
}
