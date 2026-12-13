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
      JWT_SECRET: process.env.JWT_SECRET || 'test-only-secret',
      BCRYPT_ROUNDS: '4',
    },
  },
});
