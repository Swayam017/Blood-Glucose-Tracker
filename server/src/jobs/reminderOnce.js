import { createRedisConnection } from '../config/redis.js';
import { env } from '../config/env.js';
import { processReminderJob, reminderProcessedKey } from './reminderJob.js';

/**
 * One-off runner used for local verification and demos:
 *   npm run reminder:once
 *   npm run reminder:once -- 2026-12-13
 */
async function run() {
  const dateArgument = process.argv.slice(2).find((value) => /^\d{4}-\d{2}-\d{2}$/.test(value));
  const redis = env.redisUrl ? createRedisConnection('sweety-reminder-once') : null;

  try {
    if (redis && process.argv.includes('--force') && dateArgument) {
      await redis.del(reminderProcessedKey(dateArgument));
    }

    const result = await processReminderJob({
      date: dateArgument,
      redis,
      logger: console,
    });

    console.log(
      `Reminder run finished for ${result.date}. Eligible patients: ${result.users.length}.`
    );
  } finally {
    if (redis) await redis.quit().catch(() => {});
  }
}

run().catch((error) => {
  console.error('Reminder run failed:', error.message);
  process.exit(1);
});
