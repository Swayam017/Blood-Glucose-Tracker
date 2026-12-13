import { afterAll, beforeEach } from 'vitest';
import { pool } from '../src/config/db.js';
import {
  clearReportCache,
  closeCacheConnection,
} from '../src/config/redis.js';

beforeEach(async () => {
  // Each test starts from an empty database; this is the isolated test database.
  await pool.query(
    'TRUNCATE TABLE readings, doctor_patients, users RESTART IDENTITY CASCADE'
  );
  // Reports are cached per user id, so clear Redis between tests as well.
  await clearReportCache();
});

afterAll(async () => {
  await closeCacheConnection();
  await pool.end();
});
