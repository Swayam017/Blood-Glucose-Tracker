import { defineConfig } from 'vitest/config';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./tests/globalSetup.js'],
    setupFiles: ['./tests/setup.js'],
    fileParallelism: false,
    sequence: {
      concurrent: false,
    },
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL || '',
      REDIS_URL: process.env.TEST_REDIS_URL || 'redis://127.0.0.1:6379',
      REPORT_CACHE_ENABLED: 'true',
      JWT_SECRET: process.env.JWT_SECRET || 'test-only-secret',
      BCRYPT_ROUNDS: '4',
      REMINDER_TIMEZONE: 'Asia/Kolkata',
    },
  },
});
