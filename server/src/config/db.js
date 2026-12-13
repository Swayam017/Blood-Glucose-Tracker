import pg from 'pg';
import { env } from './env.js';

// Return PostgreSQL DATE values as plain 'YYYY-MM-DD' strings.
// This avoids timezone shifts caused by converting DATE -> JavaScript Date.
pg.types.setTypeParser(1082, (value) => value);

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

export function query(text, params) {
  return pool.query(text, params);
}

/**
 * Run a group of queries inside a single transaction.
 * The callback receives a dedicated client and must use it for every query.
 */
export async function withTransaction(callback) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
