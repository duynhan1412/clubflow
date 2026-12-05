// Imported before any server module: gives the tests their own upload folder and, when the
// environment has none, a random signing key. DATABASE_URL must name the empty test database.
import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.UPLOAD_DIR = mkdtempSync(join(tmpdir(), 'clubflow-test-uploads-'));
if (!process.env.JWT_SECRET?.trim())
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
// The fixtures follow the brief's timeline; CI has no server/.env to provide it.
process.env.APP_TODAY = '2026-11-06';
