import app from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { closeCacheConnection } from './config/redis.js';

let server;

async function startServer() {
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    console.error('Could not connect to PostgreSQL:', error.message);
    process.exit(1);
  }

  server = app.listen(env.port, () => {
    console.log(`Sweety API running at http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
  });
}

async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      await closeCacheConnection();
      await pool.end();
      process.exit(0);
    });
  } else {
    await closeCacheConnection();
    await pool.end();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
