// Shared PostgreSQL pool. Every query takes request data as $n parameters, never inside the SQL text.
import pg from 'pg';
import { requireDatabaseUrl } from '../config/env.mjs';

// Return DATE columns as 'YYYY-MM-DD' strings instead of local-midnight Date objects.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

let pool;

function getPool() {
  pool ??= new pg.Pool({ connectionString: requireDatabaseUrl(), max: 10 });
  return pool;
}

export function query(text, params = []) {
  return getPool().query(text, params);
}

export async function transaction(operation) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function closePool() {
  if (pool) await pool.end();
  pool = undefined;
}
