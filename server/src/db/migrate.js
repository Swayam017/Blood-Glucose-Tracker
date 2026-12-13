import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyMigrations } from './runMigrations.js';
import { pool } from '../config/db.js';

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun) {
  applyMigrations(pool)
    .then(() => pool.end())
    .catch(async (error) => {
      console.error('Migration failed:', error.message);
      await pool.end();
      process.exit(1);
    });
}

export { applyMigrations };
