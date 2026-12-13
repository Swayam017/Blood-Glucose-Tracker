import { afterAll, beforeEach } from 'vitest';
import { pool } from '../src/config/db.js';

beforeEach(async () => {
  // Each test starts from an empty database; this is the isolated test database.
  await pool.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});
