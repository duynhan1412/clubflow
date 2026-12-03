import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export const serverDirectory = new URL('../../', import.meta.url);

export async function withDatabaseTransaction(operation) {
  try {
    loadEnvFile(fileURLToPath(new URL('.env', serverDirectory)));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString)
    throw new Error(
      'Set DATABASE_URL before running ClubFlow database commands.',
    );

  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    await client.query('BEGIN');
    try {
      // Use the same transaction lock for migrate and seed.
      await client.query('SELECT pg_advisory_xact_lock(773831, 1)');
      const result = await operation(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.end();
  }
}
