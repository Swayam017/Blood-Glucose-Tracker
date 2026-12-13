import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app, auth, insertReading, registerUser } from './helpers.js';
import * as redisConfig from '../src/config/redis.js';
import {
  isRedisAvailable,
  invalidateUserReportCache,
} from '../src/config/redis.js';
import {
  firstDayOfMonth,
  previousMonthRange,
  todayISO,
} from '../src/utils/dateUtils.js';

describe('Redis report caching', () => {
  it('serves a cached daily report and refreshes it after a reading change', async (ctx) => {
    if (!(await isRedisAvailable())) ctx.skip();

    const { token, user } = await registerUser();
    const date = todayISO();

    await invalidateUserReportCache(user.id);
    await insertReading(user.id, { date, slot: 'morning', value: 100 });

    const first = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));
    expect(first.body.summary.total).toBe(1);

    // Insert directly in PostgreSQL, bypassing the API invalidation on purpose.
    // If the second request still shows one reading, the cache was used.
    await insertReading(user.id, { date, slot: 'after_lunch', value: 150 });

    const cached = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));
    expect(cached.body.summary.total).toBe(1);

    // Creating through the API invalidates the user's report cache.
    const created = await request(app)
      .post('/api/readings')
      .set(auth(token))
      .send({ date, slot: 'after_dinner', value: 120 });
    expect(created.status).toBe(201);

    const refreshed = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));
    expect(refreshed.body.summary.total).toBe(3);
    expect(refreshed.body.summary.highest).toBe(150);
  });

  it('invalidates cached reports on update and delete', async (ctx) => {
    if (!(await isRedisAvailable())) ctx.skip();

    const { token } = await registerUser();
    const date = todayISO();
    const created = await request(app)
      .post('/api/readings')
      .set(auth(token))
      .send({ date, slot: 'morning', value: 100 });
    const readingId = created.body.reading.id;

    await request(app).get('/api/reports/daily').query({ date }).set(auth(token));

    const updated = await request(app)
      .put(`/api/readings/${readingId}`)
      .set(auth(token))
      .send({ date, slot: 'morning', value: 180 });
    expect(updated.status).toBe(200);

    const afterUpdate = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));
    expect(afterUpdate.body.summary.highest).toBe(180);

    await request(app).delete(`/api/readings/${readingId}`).set(auth(token));

    const afterDelete = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));
    expect(afterDelete.body.summary.total).toBe(0);
  });

  it('never returns one user\'s cached report to another user', async (ctx) => {
    if (!(await isRedisAvailable())) ctx.skip();

    const owner = await registerUser();
    const other = await registerUser();
    const date = todayISO();

    await insertReading(owner.user.id, { date, slot: 'morning', value: 123 });
    await invalidateUserReportCache(owner.user.id);
    await invalidateUserReportCache(other.user.id);

    const ownerReport = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(owner.token));
    const otherReport = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(other.token));

    expect(ownerReport.body.summary.total).toBe(1);
    expect(otherReport.body.summary.total).toBe(0);
  });

  it('caches month-to-date and previous-month reports and invalidates them', async (ctx) => {
    if (!(await isRedisAvailable())) ctx.skip();

    const { token, user } = await registerUser();
    const date = todayISO();
    const monthStart = firstDayOfMonth(date);
    const prevRange = previousMonthRange(date);

    await invalidateUserReportCache(user.id);
    await insertReading(user.id, { date: monthStart, slot: 'morning', value: 100 });
    await insertReading(user.id, { date: prevRange.start, slot: 'morning', value: 115 });

    const mtdFirst = await request(app)
      .get('/api/reports/month-to-date')
      .query({ date })
      .set(auth(token));
    const prevFirst = await request(app)
      .get('/api/reports/previous-month')
      .query({ date })
      .set(auth(token));

    expect(mtdFirst.body.summary.total).toBe(1);
    expect(prevFirst.body.summary.total).toBe(1);

    // Bypass API cache invalidation to verify cached hits
    await insertReading(user.id, { date, slot: 'after_lunch', value: 140 });
    await insertReading(user.id, { date: prevRange.end, slot: 'after_dinner', value: 125 });

    const mtdCached = await request(app)
      .get('/api/reports/month-to-date')
      .query({ date })
      .set(auth(token));
    const prevCached = await request(app)
      .get('/api/reports/previous-month')
      .query({ date })
      .set(auth(token));

    expect(mtdCached.body.summary.total).toBe(1);
    expect(prevCached.body.summary.total).toBe(1);

    // Trigger invalidation via API write
    await request(app)
      .post('/api/readings')
      .set(auth(token))
      .send({ date, slot: 'after_dinner', value: 130 });

    const mtdRefreshed = await request(app)
      .get('/api/reports/month-to-date')
      .query({ date })
      .set(auth(token));
    const prevRefreshed = await request(app)
      .get('/api/reports/previous-month')
      .query({ date })
      .set(auth(token));

    expect(mtdRefreshed.body.summary.total).toBe(3);
    expect(prevRefreshed.body.summary.total).toBe(2);
  });

  it('falls back to PostgreSQL when Redis is unavailable', async () => {
    const { token, user } = await registerUser();
    const date = todayISO();

    await insertReading(user.id, { date, slot: 'morning', value: 112 });

    const getSpy = vi
      .spyOn(redisConfig, 'getCachedReport')
      .mockResolvedValueOnce(null);
    const setSpy = vi
      .spyOn(redisConfig, 'setCachedReport')
      .mockResolvedValueOnce(undefined);

    const response = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.summary.total).toBe(1);
    expect(response.body.summary.highest).toBe(112);

    getSpy.mockRestore();
    setSpy.mockRestore();
  });
});
