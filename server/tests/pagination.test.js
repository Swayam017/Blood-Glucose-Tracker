import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, auth, insertReading, registerUser } from './helpers.js';
import { todayISO } from '../src/utils/dateUtils.js';

function daysAgoISO(days) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  return todayISO(date);
}

describe('Reading pagination', () => {
  it('returns the first page with metadata using the defaults', async () => {
    const { token, user } = await registerUser();

    for (let index = 0; index < 25; index += 1) {
      const dayOffset = Math.floor(index / 4);
      const slot = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'][index % 4];
      await insertReading(user.id, {
        date: daysAgoISO(dayOffset),
        slot,
        value: 100 + index,
      });
    }

    const response = await request(app).get('/api/readings').set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.readings).toHaveLength(20);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 25,
      totalPages: 2,
      hasPreviousPage: false,
      hasNextPage: true,
    });
  });

  it('returns the requested page and the final partial page', async () => {
    const { token, user } = await registerUser();

    for (let index = 0; index < 25; index += 1) {
      await insertReading(user.id, {
        date: daysAgoISO(Math.floor(index / 4)),
        slot: ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'][index % 4],
        value: 100,
      });
    }

    const secondPage = await request(app)
      .get('/api/readings')
      .query({ page: 2, limit: 10 })
      .set(auth(token));
    const thirdPage = await request(app)
      .get('/api/readings')
      .query({ page: 3, limit: 10 })
      .set(auth(token));
    const beyondLastPage = await request(app)
      .get('/api/readings')
      .query({ page: 9, limit: 10 })
      .set(auth(token));

    expect(secondPage.body.readings).toHaveLength(10);
    expect(secondPage.body.pagination).toMatchObject({
      page: 2,
      totalPages: 3,
      hasPreviousPage: true,
      hasNextPage: true,
    });
    expect(thirdPage.body.readings).toHaveLength(5);
    expect(thirdPage.body.pagination).toMatchObject({
      page: 3,
      hasNextPage: false,
    });
    expect(beyondLastPage.body.readings).toEqual([]);
    expect(beyondLastPage.body.pagination.total).toBe(25);
  });

  it('combines pagination with a date filter and keeps users isolated', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const date = todayISO();

    await insertReading(owner.user.id, { date, slot: 'morning', value: 100 });
    await insertReading(owner.user.id, { date, slot: 'after_lunch', value: 130 });
    await insertReading(other.user.id, { date, slot: 'morning', value: 200 });

    const firstPage = await request(app)
      .get('/api/readings')
      .query({ date, page: 1, limit: 1 })
      .set(auth(owner.token));
    const secondPage = await request(app)
      .get('/api/readings')
      .query({ date, page: 2, limit: 1 })
      .set(auth(owner.token));

    expect(firstPage.body.pagination).toMatchObject({ total: 2, totalPages: 2 });
    expect(firstPage.body.readings).toHaveLength(1);
    expect(secondPage.body.readings).toHaveLength(1);
    expect(firstPage.body.readings[0].value).not.toBe(200);
    expect(secondPage.body.readings[0].value).not.toBe(200);
  });

  it('rejects invalid page and limit values', async () => {
    const { token } = await registerUser();

    for (const query of [
      { page: 0 },
      { page: 'abc' },
      { page: 1.5 },
      { limit: 0 },
      { limit: 101 },
      { limit: 'ten' },
    ]) {
      const response = await request(app)
        .get('/api/readings')
        .query(query)
        .set(auth(token));

      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/whole number/);
    }
  });
});
