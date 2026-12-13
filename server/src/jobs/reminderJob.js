import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { todayISOInTimeZone } from '../utils/dateUtils.js';

export const REMINDER_PROCESSED_PREFIX = 'sweety:reminders:processed';
const REMINDER_LOCK_PREFIX = 'sweety:reminders:lock';
const MAX_READINGS_PER_DAY = 4;

export function reminderProcessedKey(date) {
  return `${REMINDER_PROCESSED_PREFIX}:${date}`;
}

/**
 * Patients with fewer than four readings on the given date.
 * The query is a LEFT JOIN so users with zero readings are included.
 */
export async function findUsersNeedingReminder(date) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, COUNT(r.id)::int AS reading_count
     FROM users u
     LEFT JOIN readings r
       ON r.user_id = u.id AND r.date = $1
     WHERE u.role = 'patient'
     GROUP BY u.id, u.name, u.email
     HAVING COUNT(r.id) < $2
     ORDER BY u.id ASC`,
    [date, MAX_READINGS_PER_DAY]
  );

  return result.rows;
}

/**
 * The actual reminder task. It only logs information for the assignment;
 * no email, SMS or medical recommendation is sent.
 *
 * Redis is used for two small safety keys:
 *  - a processed key that makes the job idempotent per date
 *  - a short lock so two workers do not process the same date together
 */
export async function processReminderJob({
  date,
  timezone = env.reminderTimezone,
  redis = null,
  logger = console,
} = {}) {
  const targetDate = date || todayISOInTimeZone(timezone);
  const processedKey = reminderProcessedKey(targetDate);
  const lockKey = `${REMINDER_LOCK_PREFIX}:${targetDate}`;
  let lockAcquired = false;

  if (redis) {
    try {
      const alreadyProcessed = await redis.get(processedKey);

      if (alreadyProcessed) {
        logger.info(`[reminder] ${targetDate} was already processed. Skipping duplicate.`);
        return { date: targetDate, skipped: true, users: [] };
      }

      lockAcquired = (await redis.set(lockKey, '1', 'EX', 600, 'NX')) === 'OK';

      if (!lockAcquired) {
        logger.info(`[reminder] ${targetDate} is being processed by another worker.`);
        return { date: targetDate, skipped: true, users: [] };
      }
    } catch (error) {
      logger.warn(`[reminder] Redis check failed (${error.message}). Continuing without deduplication.`);
    }
  }

  try {
    const users = await findUsersNeedingReminder(targetDate);

    for (const user of users) {
      logger.info(
        `[reminder] ${targetDate} | ${user.email} has ${user.reading_count}/4 readings. Reminder logged (no medical advice sent).`
      );
    }

    logger.info(
      `[reminder] ${targetDate} | ${users.length} patient(s) below four readings.`
    );

    if (redis) {
      await redis.set(processedKey, '1', 'EX', 60 * 60 * 48);
    }

    return { date: targetDate, skipped: false, users };
  } finally {
    if (redis && lockAcquired) {
      try {
        await redis.del(lockKey);
      } catch {
        // The lock has a short TTL, so a failed delete is not fatal.
      }
    }
  }
}
