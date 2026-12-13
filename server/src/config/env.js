import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

// Load server/.env regardless of the directory the process was started from.
dotenv.config({ path: path.resolve(currentDirectory, '../../.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const isTest = nodeEnv === 'test';

const databaseUrl = isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;

if (!databaseUrl) {
  throw new Error(
    isTest
      ? 'TEST_DATABASE_URL is missing. Add it to server/.env before running tests.'
      : 'DATABASE_URL is missing. Add it to server/.env.'
  );
}

if (!jwtSecret) {
  throw new Error('JWT_SECRET is missing. Add it to server/.env.');
}

const redisUrl = process.env.REDIS_URL || '';

export const env = {
  nodeEnv,
  isTest,
  port: Number(process.env.PORT) || 5000,
  databaseUrl,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  // Redis is optional. When it is not configured, reports are calculated
  // straight from PostgreSQL and the reminder worker stays disabled.
  redisUrl,
  reportCacheEnabled:
    Boolean(redisUrl) && process.env.REPORT_CACHE_ENABLED !== 'false',
  reportCacheTtlSeconds: Number(process.env.REPORT_CACHE_TTL_SECONDS) || 300,

  // BullMQ reminder worker configuration.
  reminderCron: process.env.REMINDER_CRON || '0 20 * * *',
  reminderTimezone: process.env.REMINDER_TIMEZONE || 'Asia/Kolkata',
  reminderQueueName: process.env.REMINDER_QUEUE_NAME || 'sweety-daily-reminders',
};
