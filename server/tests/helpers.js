import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';
import { todayISO } from '../src/utils/dateUtils.js';

let counter = 0;

export async function registerUser(overrides = {}) {
  counter += 1;

  const payload = {
    name: 'Test User',
    email: `test-user-${Date.now()}-${counter}@example.com`,
    password: 'Test@123',
    ...overrides,
  };

  const response = await request(app).post('/api/auth/register').send(payload);

  if (response.status !== 201) {
    throw new Error(
      `Test user registration failed (${response.status}): ${JSON.stringify(response.body)}`
    );
  }

  return {
    token: response.body.token,
    user: response.body.user,
    email: payload.email,
    password: payload.password,
  };
}

export function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

export function postReading(token, reading) {
  return request(app)
    .post('/api/readings')
    .set(auth(token))
    .send({
      date: todayISO(),
      slot: 'morning',
      value: 100,
      ...reading,
    });
}

export async function insertReading(userId, { date, slot, value }) {
  const result = await pool.query(
    `INSERT INTO readings (user_id, date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [userId, date, slot, value]
  );

  return result.rows[0].id;
}

export { app, pool };
