import { describe, expect, it } from 'vitest';
import { Queue, QueueEvents, Worker } from 'bullmq';
import { createRedisConnection, isRedisAvailable } from '../src/config/redis.js';
import {
  findUsersNeedingReminder,
  processReminderJob,
  reminderProcessedKey,
} from '../src/jobs/reminderJob.js';
import { insertReading, registerUser } from './helpers.js';
import { todayISO } from '../src/utils/dateUtils.js';

function silentLogger() {
  const lines = [];
  return {
    lines,
    info: (message) => lines.push(message),
    warn: (message) => lines.push(message),
  };
}

async function createPatients() {
  const needsReminder = await registerUser({ name: 'Needs Reminder' });
  const complete = await registerUser({ name: 'Complete Day' });
  const empty = await registerUser({ name: 'No Readings' });
  const date = todayISO();

  await insertReading(needsReminder.user.id, { date, slot: 'morning', value: 100 });

  for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    await insertReading(complete.user.id, { date, slot, value: 110 });
  }

  return { needsReminder, complete, empty, date };
}

describe('Daily reminder job', () => {
  it('finds only patients with fewer than four readings', async () => {
    const { needsReminder, complete, empty, date } = await createPatients();

    const users = await findUsersNeedingReminder(date);
    const emails = users.map((user) => user.email);

    expect(emails).toContain(needsReminder.email);
    expect(emails).toContain(empty.email);
    expect(emails).not.toContain(complete.email);
  });

  it('logs reminders and skips a second run for the same date using Redis', async (ctx) => {
    if (!(await isRedisAvailable())) ctx.skip();

    const { needsReminder, date } = await createPatients();
    const redis = createRedisConnection('sweety-test-reminder');
    const logger = silentLogger();

    try {
      await redis.del(reminderProcessedKey(date));

      const first = await processReminderJob({ date, redis, logger });
      const second = await processReminderJob({ date, redis, logger });

      expect(first.skipped).toBe(false);
      expect(first.users.map((user) => user.email)).toContain(needsReminder.email);
      expect(logger.lines.some((line) => line.includes(needsReminder.email))).toBe(true);
      expect(second.skipped).toBe(true);
    } finally {
      await redis.del(reminderProcessedKey(date)).catch(() => {});
      await redis.quit();
    }
  });

  it('runs inside a BullMQ worker and returns the reminder result', async (ctx) => {
    if (!(await isRedisAvailable())) ctx.skip();

    const { needsReminder, date } = await createPatients();
    const queueName = `sweety-test-queue-${Date.now()}`;
    const queueConnection = createRedisConnection('test-queue');
    const workerConnection = createRedisConnection('test-worker');
    const eventsConnection = createRedisConnection('test-events');
    const dedupeConnection = createRedisConnection('test-dedupe');
    const logger = silentLogger();

    await dedupeConnection.del(reminderProcessedKey(date));

    const queue = new Queue(queueName, { connection: queueConnection });
    const queueEvents = new QueueEvents(queueName, { connection: eventsConnection });
    const worker = new Worker(
      queueName,
      (job) =>
        processReminderJob({
          date: job.data.date,
          redis: dedupeConnection,
          logger,
        }),
      { connection: workerConnection }
    );

    try {
      await queueEvents.waitUntilReady();
      const job = await queue.add('daily-reminder', { date });
      const result = await job.waitUntilFinished(queueEvents, 15000);

      expect(result.skipped).toBe(false);
      expect(result.users.map((user) => user.email)).toContain(needsReminder.email);
    } finally {
      await dedupeConnection.del(reminderProcessedKey(date)).catch(() => {});
      await worker.close();
      await queueEvents.close();
      await queue.close();
      await Promise.all([
        queueConnection.quit().catch(() => {}),
        workerConnection.quit().catch(() => {}),
        eventsConnection.quit().catch(() => {}),
        dedupeConnection.quit().catch(() => {}),
      ]);
    }
  }, 25000);
});
