import dotenv from 'dotenv';
import pg from 'pg';
import { applyMigrations } from '../src/db/runMigrations.js';

dotenv.config({ quiet: true });

export default async function globalSetup() {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;

  if (!testDatabaseUrl) {
    throw new Error('TEST_DATABASE_URL must be set in server/.env to run the tests.');
  }

  if (testDatabaseUrl === process.env.DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL must point to a separate database from DATABASE_URL.');
  }

  const pool = new pg.Pool({ connectionString: testDatabaseUrl });

  try {
    await applyMigrations(pool);
  } finally {
    await pool.end();
  }
}
