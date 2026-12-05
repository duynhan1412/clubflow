import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { beforeEach, test } from 'node:test';
import './support/setup.mjs';
import { config } from '../src/config/env.mjs';
import { query } from '../src/db/pool.mjs';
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

test('S5 a CV of 5 MB plus one byte is refused and nothing is stored', async () => {
  const token = await signIn('studentB');
  const files = uploadedFiles().length;
  const response = await request('POST', path, {
    token,
    form: applicationForm(
      { positionId: 'pos-writer' },
      { file: pdf(5 * 1024 * 1024 + 1) },
    ),
  });
  assert.ok([400, 413].includes(response.status), `status ${response.status}`);
  assert.ok(expectErrorShape(response.body));
  assert.equal(await countApplications(), 5);
  assert.equal(uploadedFiles().length, files);

  const exactlyFive = await request('POST', path, {
    token,
    form: applicationForm(
      { positionId: 'pos-writer' },
      { file: pdf(5 * 1024 * 1024) },
    ),
  });
  assert.equal(exactlyFive.status, 201, 'a 5 MB PDF is accepted');
});

test('S5 an HTML file named cv.pdf sent as application/pdf is refused', async () => {
  const token = await signIn('studentB');
  const html = Buffer.from(
    '<!doctype html><title>x</title><script>alert(document.cookie)</script>',
  );
  const response = await request('POST', path, {
    token,
    form: applicationForm(
      { positionId: 'pos-writer' },
      { file: html, filename: 'cv.pdf' },
    ),
  });
  assert.equal(response.status, 400);
  assert.ok(response.body.error.fieldErrors.cv);
  assert.equal(await countApplications(), 5);
});

test('S5 a PDF named ../../index.js is stored under a server-made name and served as application/pdf', async () => {
  const token = await signIn('studentB');
  const response = await request('POST', path, {
    token,
    form: applicationForm(
      { positionId: 'pos-writer' },
      { file: pdf(), filename: '../../index.js' },
    ),
  });
  assert.equal(response.status, 201);
  const id = response.body.application.id;

  const { rows } = await query(
    'SELECT cv_storage_key FROM applications WHERE id = $1',
    [id],
  );
  const key = rows[0].cv_storage_key;
  assert.match(key, /^[0-9a-f-]{36}\.pdf$/);
  assert.ok(existsSync(join(config.uploadDir, key)));
  assert.ok(!existsSync(resolve(config.uploadDir, '../../index.js')));

  const download = await request('GET', `/api/applications/${id}/cv`, {
    token: await signIn('exec'),
  });
  assert.equal(download.status, 200);
  assert.equal(download.headers.get('content-type'), 'application/pdf');
  assert.ok(download.text.startsWith('%PDF-'));
});
