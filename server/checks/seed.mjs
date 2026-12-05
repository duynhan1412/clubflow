import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  rmdir,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createSeedData } from '../../mock/data/seed.mjs';

assert.ok(
  process.env.DATABASE_URL,
  'Set DATABASE_URL to a disposable PostgreSQL database.',
);
const seed = fileURLToPath(new URL('../src/db/seed.mjs', import.meta.url));
const schema = `seed_check_${randomUUID().replaceAll('-', '')}`;
const database = new URL(process.env.DATABASE_URL);
const options = database.searchParams.get('options') ?? '';
database.searchParams.set(
  'options',
  `${options} -c search_path=${schema}`.trim(),
);
const client = new pg.Client({ connectionString: database.toString() });
const uploads = await mkdtemp(join(tmpdir(), 'clubflow-seed-check-'));
const fixture = createSeedData();

function runSeed() {
  const result = spawnSync(process.execPath, [seed], {
    encoding: 'utf8',
    env: {
      ...process.env,
      DATABASE_URL: database.toString(),
      UPLOAD_DIR: uploads,
    },
    timeout: 30_000,
  });
  if (result.error) throw result.error;
  return result;
}

async function readApplications() {
  const { rows } = await client.query(`
    SELECT a.id, a.applicant_id, a.position_id, a.status, a.internal_note,
           a.submitted_at, a.cv_original_filename, a.cv_storage_key, a.cv_size_bytes,
           ARRAY(SELECT slot_id FROM application_slots WHERE application_id = a.id ORDER BY ordinal) AS slots
    FROM applications a ORDER BY a.id
  `);
  return rows;
}

function readPdf(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 5_000 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

async function checkApplications() {
  const rows = await readApplications();
  assert.equal(rows.length, fixture.applications.length);
  assert.equal(
    new Set(rows.map((row) => row.cv_storage_key)).size,
    rows.length,
  );
  assert.deepEqual(
    (await readdir(uploads)).sort(),
    rows.map((row) => row.cv_storage_key).sort(),
  );

  for (const [index, application] of fixture.applications.entries()) {
    const row = rows[index];
    assert.equal(row.id, application.id);
    assert.equal(row.applicant_id, application.applicantId);
    assert.equal(row.position_id, application.positionId);
    assert.equal(row.status, application.status);
    assert.equal(row.internal_note, application.internalNote);
    assert.equal(
      row.submitted_at.getTime(),
      Date.parse(application.submittedAt),
    );
    assert.deepEqual(row.slots, application.availabilitySlotIds);
    assert.equal(row.cv_original_filename, application.cvFilename);
    assert.match(row.cv_storage_key, /^demo-[a-f0-9]{64}\.pdf$/);

    const path = join(uploads, row.cv_storage_key);
    const pdf = await readFile(path);
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    assert.equal(pdf.length, row.cv_size_bytes);
    assert.match(readPdf('pdfinfo', [path]), /^Pages:\s+1\s*$/m);
    assert.ok(
      readPdf('pdftotext', [path, '-']).includes(
        `ClubFlow demo CV - ${row.id}`,
      ),
    );
  }
  return rows;
}

try {
  await client.connect();
  await client.query(`CREATE SCHEMA ${schema}`);
  try {
    let result = runSeed();
    assert.equal(result.status, 0, result.stderr);
    const baseline = await checkApplications();
    console.log(
      'PASS application fields, ordered slots and five readable PDF fixtures',
    );

    for (const row of baseline.slice(0, 2)) {
      const replacement = `previous-${row.id}.pdf`;
      await rename(
        join(uploads, row.cv_storage_key),
        join(uploads, replacement),
      );
      await client.query(
        'UPDATE applications SET cv_storage_key = $1 WHERE id = $2',
        [replacement, row.id],
      );
    }
    const blocker = join(uploads, baseline[1].cv_storage_key);
    await mkdir(blocker);
    const beforeFailure = await readApplications();
    const beforeFiles = (await readdir(uploads)).sort();
    const beforePdfs = await Promise.all(
      beforeFailure.map((row) => readFile(join(uploads, row.cv_storage_key))),
    );

    result = runSeed();
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /ClubFlow demo seed failed/);
    assert.ok(
      result.stderr.includes(baseline[1].cv_storage_key),
      result.stderr,
    );
    assert.deepEqual(await readApplications(), beforeFailure);
    assert.deepEqual(
      await Promise.all(
        beforeFailure.map((row) => readFile(join(uploads, row.cv_storage_key))),
      ),
      beforePdfs,
    );
    assert.deepEqual(
      (await readdir(uploads)).sort(),
      beforeFiles,
      'A failed seed left extra files',
    );

    await rmdir(blocker);
    result = runSeed();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(await checkApplications(), baseline);
    console.log(
      'PASS rollback after a CV write failure, preservation of existing files and successful reseed',
    );
  } finally {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
  }
} finally {
  await client.end();
  await rm(uploads, { recursive: true, force: true });
}
