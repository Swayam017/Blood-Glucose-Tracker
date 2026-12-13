import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  app,
  auth,
  postReading,
  registerUser,
} from './helpers.js';
import { todayISO } from '../src/utils/dateUtils.js';

function tomorrowISO() {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  return todayISO(tomorrow);
}

describe('Blood glucose readings', () => {
  it('adds a reading for the authenticated user', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, {
      date: todayISO(),
      slot: 'after_lunch',
      value: 128,
    });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Reading added successfully.');
    expect(response.body.reading).toMatchObject({
      date: todayISO(),
      slot: 'after_lunch',
      value: 128,
    });
    expect(response.body.reading.user_id).toEqual(expect.any(Number));

    const list = await request(app).get('/api/readings').set(auth(token));
    expect(list.status).toBe(200);
    expect(list.body.readings).toHaveLength(1);
  });

  it('rejects a value below 40', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, { value: 39 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('rejects a value above 600', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, { value: 601 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('rejects decimal values', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, { value: 80.5 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('requires a glucose value', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, { value: null });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Please enter a glucose value.');
  });

  it('rejects a duplicate slot on the same date', async () => {
    const { token } = await registerUser();

    await postReading(token, { slot: 'after_lunch', value: 120 });
    const response = await postReading(token, { slot: 'after_lunch', value: 130 });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  it('allows the same slot on different dates', async () => {
    const { token } = await registerUser();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    await postReading(token, { date: todayISO(), slot: 'morning', value: 100 });
    const response = await postReading(token, {
      date: todayISO(yesterday),
      slot: 'morning',
      value: 105,
    });

    expect(response.status).toBe(201);
  });

  it('rejects a future date', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, { date: tomorrowISO() });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Date cannot be in the future.');
  });

  it('rejects a fifth reading on the same day', async () => {
    const { token } = await registerUser();
    const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

    for (const slot of slots) {
      const created = await postReading(token, { slot, value: 100 });
      expect(created.status).toBe(201);
    }

    const response = await postReading(token, { slot: 'morning', value: 110 });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('You can add only 4 readings per day.');
  });

  it('rejects an invalid slot', async () => {
    const { token } = await registerUser();

    const response = await postReading(token, { slot: 'midnight' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Please select a valid reading slot.');
  });

  it('prevents one user from reading, editing or deleting another user\'s reading', async () => {
    const owner = await registerUser();
    const other = await registerUser();

    const created = await postReading(owner.token, { value: 120 });
    const readingId = created.body.reading.id;

    const getResponse = await request(app)
      .get(`/api/readings/${readingId}`)
      .set(auth(other.token));
    const putResponse = await request(app)
      .put(`/api/readings/${readingId}`)
      .set(auth(other.token))
      .send({ date: todayISO(), slot: 'morning', value: 150 });
    const deleteResponse = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set(auth(other.token));

    expect(getResponse.status).toBe(404);
    expect(putResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);

    const otherList = await request(app).get('/api/readings').set(auth(other.token));
    expect(otherList.body.readings).toHaveLength(0);

    const ownerGet = await request(app)
      .get(`/api/readings/${readingId}`)
      .set(auth(owner.token));
    expect(ownerGet.status).toBe(200);
    expect(ownerGet.body.reading.value).toBe(120);
  });

  it('updates a reading owned by the user', async () => {
    const { token } = await registerUser();
    const created = await postReading(token, { slot: 'morning', value: 100 });
    const readingId = created.body.reading.id;

    const response = await request(app)
      .put(`/api/readings/${readingId}`)
      .set(auth(token))
      .send({ date: todayISO(), slot: 'after_dinner', value: 145 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Reading updated successfully.');
    expect(response.body.reading).toMatchObject({
      id: readingId,
      slot: 'after_dinner',
      value: 145,
    });
  });

  it('rejects an update that duplicates another slot on the same day', async () => {
    const { token } = await registerUser();
    await postReading(token, { slot: 'morning', value: 100 });
    const second = await postReading(token, { slot: 'after_lunch', value: 120 });

    const response = await request(app)
      .put(`/api/readings/${second.body.reading.id}`)
      .set(auth(token))
      .send({ date: todayISO(), slot: 'morning', value: 130 });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });

  it('allows updating a reading when the day already has 4 readings', async () => {
    const { token } = await registerUser();
    const date = todayISO();
    const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
    let targetId;

    for (const slot of slots) {
      const created = await postReading(token, { date, slot, value: 110 });
      if (slot === 'after_lunch') targetId = created.body.reading.id;
    }

    const response = await request(app)
      .put(`/api/readings/${targetId}`)
      .set(auth(token))
      .send({ date, slot: 'after_lunch', value: 142 });

    expect(response.status).toBe(200);
    expect(response.body.reading.value).toBe(142);
  });

  it('rejects moving a reading onto another date that already has 4 readings', async () => {
    const { token } = await registerUser();
    const today = todayISO();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = todayISO(yesterdayDate);

    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      await postReading(token, { date: yesterday, slot, value: 105 });
    }

    const todayReading = await postReading(token, {
      date: today,
      slot: 'morning',
      value: 112,
    });

    const response = await request(app)
      .put(`/api/readings/${todayReading.body.reading.id}`)
      .set(auth(token))
      .send({ date: yesterday, slot: 'morning', value: 112 });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('You can add only 4 readings per day.');
  });

  it('handles concurrent reading requests safely', async () => {
    const { token } = await registerUser();
    const date = todayISO();

    const results = await Promise.all([
      postReading(token, { date, slot: 'morning', value: 95 }),
      postReading(token, { date, slot: 'after_breakfast', value: 135 }),
      postReading(token, { date, slot: 'after_lunch', value: 125 }),
      postReading(token, { date, slot: 'after_dinner', value: 118 }),
      postReading(token, { date, slot: 'morning', value: 99 }),
    ]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 201, 201, 201, 409]);
  });

  it('deletes a reading owned by the user', async () => {
    const { token } = await registerUser();
    const created = await postReading(token, { value: 100 });
    const readingId = created.body.reading.id;

    const response = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Reading deleted successfully.');

    const list = await request(app).get('/api/readings').set(auth(token));
    expect(list.body.readings).toHaveLength(0);
  });

  it('requires authentication for reading routes', async () => {
    const responses = await Promise.all([
      request(app).get('/api/readings'),
      request(app).post('/api/readings').send({ date: todayISO(), slot: 'morning', value: 100 }),
      request(app).get('/api/readings/1'),
      request(app).put('/api/readings/1').send({ date: todayISO(), slot: 'morning', value: 100 }),
      request(app).delete('/api/readings/1'),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});
