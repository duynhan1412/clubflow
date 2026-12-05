import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  applicationForm,
  countApplications,
  createOpenCampaign,
  pdf,
  uploadedFiles,
} from './support/fixtures.mjs';
import {
  expectErrorShape,
  request,
  resetDemo,
  signIn,
  useApi,
} from './support/api.mjs';

useApi();
beforeEach(async () => {
  await resetDemo();
  await createOpenCampaign();
});

const path = '/api/campaigns/test-open/applications';

async function expectRefusedAndNothingStored(token, form, field) {
  const before = {
    applications: await countApplications(),
    files: uploadedFiles().length,
  };
  const response = await request('POST', path, { token, form });
  assert.equal(response.status, 400, field);
  assert.ok(expectErrorShape(response.body));
  assert.ok(response.body.error.fieldErrors[field], `a message for ${field}`);
  assert.equal(
    await countApplications(),
    before.applications,
    `${field}: no application stored`,
  );
  assert.equal(uploadedFiles().length, before.files, `${field}: no CV stored`);
}

test('R2 a valid application is stored with its CV', async () => {
  const token = await signIn('studentB');
  const response = await request('POST', path, {
    token,
    form: applicationForm({
      positionId: 'pos-writer',
      availabilitySlotIds: ['slot-1', 'slot-2'],
    }),
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.application.status, 'Submitted');
  assert.deepEqual(response.body.application.availabilitySlotIds, [
    'slot-1',
    'slot-2',
  ]);
  assert.equal(response.body.application.student.name, 'Trần Quang Huy');
  assert.equal(await countApplications(), 6);
});

test('R2 a statement over 300 words is refused and nothing is stored', async () => {
  const token = await signIn('studentB');
  const statement = Array.from({ length: 301 }, (_, i) => `từ${i}`).join(' ');
  await expectRefusedAndNothingStored(
    token,
    applicationForm({ positionId: 'pos-writer', statement }),
    'statement',
  );
});

test('R2 availability outside the club slots is refused and nothing is stored', async () => {
  const token = await signIn('studentB');
  const form = applicationForm({
    positionId: 'pos-writer',
    availabilitySlotIds: ['slot-9'],
  });
  await expectRefusedAndNothingStored(token, form, 'availabilitySlotIds');
});

test('R2 a missing CV, a non-PDF CV and missing fields are each explained', async () => {
  const token = await signIn('studentB');
  await expectRefusedAndNothingStored(
    token,
    applicationForm({ positionId: 'pos-writer' }, { file: false }),
    'cv',
  );
  const html = Buffer.from('<html><script>alert(1)</script></html>');
  await expectRefusedAndNothingStored(
    token,
    applicationForm({ positionId: 'pos-writer' }, { file: html }),
    'cv',
  );
  await expectRefusedAndNothingStored(
    token,
    applicationForm({ positionId: 'pos-writer', studentId: '' }),
    'studentId',
  );
  await expectRefusedAndNothingStored(
    token,
    applicationForm({ positionId: 'pos-writer', year: '9' }),
    'year',
  );
});

test('R2 a closed campaign refuses a new application and stores nothing', async () => {
  const token = await signIn('studentB');
  const response = await request(
    'POST',
    '/api/campaigns/fall-2026/applications',
    {
      token,
      form: applicationForm(
        { positionId: 'pos-content', availabilitySlotIds: ['slot-2'] },
        { file: pdf() },
      ),
    },
  );
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'CAMPAIGN_CLOSED');
  assert.equal(await countApplications(), 5);
});
