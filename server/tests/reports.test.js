import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, auth, insertReading, registerUser } from './helpers.js';
import {
  firstDayOfMonth,
  previousMonthRange,
  todayISO,
} from '../src/utils/dateUtils.js';

describe('Reports', () => {
  it('calculates the daily highest, lowest, average and count', async () => {
    const { token, user } = await registerUser();
    const date = todayISO();

    await insertReading(user.id, { date, slot: 'morning', value: 90 });
    await insertReading(user.id, { date, slot: 'after_lunch', value: 160 });
    await insertReading(user.id, { date, slot: 'after_dinner', value: 120 });

    const response = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.report).toBe('daily');
    expect(response.body.range).toEqual({ start: date, end: date });
    expect(response.body.summary).toEqual({
      highest: 160,
      lowest: 90,
      average: 123.3,
      total: 3,
    });
    expect(response.body.readings).toHaveLength(3);
  });

  it('rounds the average to one decimal place', async () => {
    const { token, user } = await registerUser();
    const date = todayISO();

    await insertReading(user.id, { date, slot: 'morning', value: 100 });
    await insertReading(user.id, { date, slot: 'after_breakfast', value: 101 });
    await insertReading(user.id, { date, slot: 'after_lunch', value: 102 });
    await insertReading(user.id, { date, slot: 'after_dinner', value: 100 });

    const response = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(token));

    expect(response.body.summary.average).toBe(100.8);
  });

  it('returns a graceful empty daily report', async () => {
    const { token } = await registerUser();

    const response = await request(app)
      .get('/api/reports/daily')
      .query({ date: todayISO() })
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      highest: null,
      lowest: null,
      average: null,
      total: 0,
    });
    expect(response.body.readings).toEqual([]);
  });

  it('calculates month-to-date from the first of the month to the selected date', async () => {
    const { token, user } = await registerUser();
    const selectedDate = todayISO();
    const monthStart = firstDayOfMonth(selectedDate);

    await insertReading(user.id, {
      date: monthStart,
      slot: 'morning',
      value: 100,
    });
    await insertReading(user.id, {
      date: selectedDate,
      slot: 'after_breakfast',
      value: 140,
    });
    await insertReading(user.id, {
      date: selectedDate,
      slot: 'after_lunch',
      value: 120,
    });

    const response = await request(app)
      .get('/api/reports/month-to-date')
      .query({ date: selectedDate })
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.report).toBe('month-to-date');
    expect(response.body.range).toEqual({
      start: monthStart,
      end: selectedDate,
    });
    expect(response.body.summary).toEqual({
      highest: 140,
      lowest: 100,
      average: 120,
      total: 3,
    });
  });

  it('reports the full previous calendar month and excludes other months', async () => {
    const { token, user } = await registerUser();
    const selectedDate = todayISO();
    const { start, end } = previousMonthRange(selectedDate);

    await insertReading(user.id, { date: start, slot: 'morning', value: 110 });
    await insertReading(user.id, { date: start, slot: 'after_dinner', value: 150 });
    await insertReading(user.id, { date: end, slot: 'after_lunch', value: 130 });
    await insertReading(user.id, { date: selectedDate, slot: 'after_breakfast', value: 200 });

    const response = await request(app)
      .get('/api/reports/previous-month')
      .query({ date: selectedDate })
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.report).toBe('previous-month');
    expect(response.body.range).toEqual({ start, end });
    expect(response.body.summary).toEqual({
      highest: 150,
      lowest: 110,
      average: 130,
      total: 3,
    });
    expect(response.body.readings).toHaveLength(3);
  });

  it('handles year and leap-year boundaries correctly', async () => {
    const { token } = await registerUser();

    const january = await request(app)
      .get('/api/reports/previous-month')
      .query({ date: '2027-01-15' })
      .set(auth(token));
    const leapYear = await request(app)
      .get('/api/reports/previous-month')
      .query({ date: '2024-03-15' })
      .set(auth(token));
    const monthToDate = await request(app)
      .get('/api/reports/month-to-date')
      .query({ date: '2026-10-15' })
      .set(auth(token));
    const daily = await request(app)
      .get('/api/reports/daily')
      .query({ date: '2026-10-15' })
      .set(auth(token));

    expect(january.body.range).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
    });
    expect(leapYear.body.range).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
    });
    expect(monthToDate.body.range).toEqual({
      start: '2026-10-01',
      end: '2026-10-15',
    });
    expect(daily.body.range).toEqual({
      start: '2026-10-15',
      end: '2026-10-15',
    });
  });

  it('keeps each user\'s report private', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const date = todayISO();

    await insertReading(owner.user.id, { date, slot: 'morning', value: 120 });

    const response = await request(app)
      .get('/api/reports/daily')
      .query({ date })
      .set(auth(other.token));

    expect(response.status).toBe(200);
    expect(response.body.summary.total).toBe(0);
  });

  it('requires authentication for report routes', async () => {
    const responses = await Promise.all([
      request(app).get('/api/reports/daily'),
      request(app).get('/api/reports/month-to-date'),
      request(app).get('/api/reports/previous-month'),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});
