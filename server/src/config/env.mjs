// The only module that reads process.env. Values come from the environment, then server/.env.
import { loadEnvFile } from 'node:process';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const serverDirectory = fileURLToPath(
  new URL('../../', import.meta.url),
);

try {
  loadEnvFile(join(serverDirectory, '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

function read(name) {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function uploadDirectory() {
  const directory = resolve(serverDirectory, read('UPLOAD_DIR') ?? 'uploads');
  const fromSource = relative(join(serverDirectory, 'src'), directory);
  const insideSource =
    !fromSource ||
    (!isAbsolute(fromSource) &&
      fromSource !== '..' &&
      !fromSource.startsWith(`..${sep}`));
  if (insideSource) throw new Error('UPLOAD_DIR must be outside server/src.');
  return directory;
}

export const config = Object.freeze({
  port: Number(read('PORT') ?? 3001),
  databaseUrl: read('DATABASE_URL'),
  jwtSecret: read('JWT_SECRET'),
  uploadDir: uploadDirectory(),
  appToday: read('APP_TODAY'),
  corsOrigin: read('CORS_ORIGIN'),
});

export function requireDatabaseUrl() {
  if (!config.databaseUrl)
    throw new Error(
      'Set DATABASE_URL before running ClubFlow database commands.',
    );
  return config.databaseUrl;
}
