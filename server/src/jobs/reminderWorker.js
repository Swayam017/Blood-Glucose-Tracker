import { Queue, Worker } from 'bullmq';
import { createRedisConnection } from '../config/redis.js';
import { env } from '../config/env.js';
import { processReminderJob } from './reminderJob.js';

async function startWorker() {
  if (!env.redisUrl) {
    console.error('REDIS_URL is required to run the BullMQ reminder worker.');
    process.exit(1);
  }

  const queueConnection = createRedisConnection('sweety-queue');
  const workerConnection = createRedisConnection('sweety-worker');
  const dedupeConnection = createRedisConnection('sweety-reminder-dedupe');

  const queue = new Queue(env.reminderQueueName, {
    connection: queueConnection,
  });

  // A repeatable job is stored in Redis. Upserting it on every worker start
  // keeps the schedule in sync without creating duplicate schedules.
  await queue.upsertJobScheduler(
    'daily-reminder',
    {
      pattern: env.reminderCron,
      tz: env.reminderTimezone,
    },
    {
      name: 'daily-reminder',
      data: {},
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 60_000 },
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 100 },
      },
    }
  );

  const worker = new Worker(
    env.reminderQueueName,
    (job) =>
      processReminderJob({
        date: job.data?.date,
        redis: dedupeConnection,
        logger: console,
      }),
    {
      connection: workerConnection,
      concurrency: 1,
    }
  );

  worker.on('completed', (job) => {
    console.log(`[reminder] job ${job.id} completed.`);
  });

  worker.on('failed', (job, error) => {
    console.error(`[reminder] job ${job?.id} failed: ${error.message}`);
  });

  console.log(
    `Reminder worker listening on queue "${env.reminderQueueName}" (cron: ${env.reminderCron}, timezone: ${env.reminderTimezone}).`
  );

  let shuttingDown = false;

  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${signal} received. Stopping reminder worker...`);

    await worker.close();
    await queue.close();
    await workerConnection.quit().catch(() => {});
    await queueConnection.quit().catch(() => {});
    await dedupeConnection.quit().catch(() => {});

    process.exit(0);
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startWorker().catch((error) => {
  console.error('Could not start reminder worker:', error.message);
  process.exit(1);
});
