import pg from 'pg';
import { requireDatabaseUrl } from '../config/env.mjs';

export async function withDatabaseTransaction(operation) {
  const client = new pg.Client({
    connectionString: requireDatabaseUrl(),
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
