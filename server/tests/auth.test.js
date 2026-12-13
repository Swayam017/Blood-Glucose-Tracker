import { describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app, pool, registerUser } from './helpers.js';

describe('Authentication', () => {
  it('registers a new user and returns a JWT without exposing the password', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Secret@123',
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: 'Asha Rao',
      email: 'asha@example.com',
    });
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('password_hash');
  });

  it('stores a bcrypt hash instead of the plain-text password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Hash Check',
      email: 'hash@example.com',
      password: 'Secret@123',
    });

    const result = await pool.query(
      'SELECT password_hash FROM users WHERE email = $1',
      ['hash@example.com']
    );

    expect(result.rows[0].password_hash).not.toBe('Secret@123');
    expect(result.rows[0].password_hash).toMatch(/^\$2[aby]\$/);
    expect(await bcrypt.compare('Secret@123', result.rows[0].password_hash)).toBe(true);
  });

  it('rejects duplicate email registration (case-insensitive)', async () => {
    await registerUser({ email: 'duplicate@example.com' });

    const response = await request(app).post('/api/auth/register').send({
      name: 'Another User',
      email: 'DUPLICATE@example.com',
      password: 'Secret@123',
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('An account with this email already exists.');
  });

  it('validates registration fields', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Please enter your name.');
  });

  it('logs in with valid credentials', async () => {
    const { email, password, user } = await registerUser();

    const response = await request(app).post('/api/auth/login').send({ email, password });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.id).toBe(user.id);
  });

  it('rejects an invalid password and an unknown email with the same message', async () => {
    const { email } = await registerUser();

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'WrongPassword1' });

    const wrongEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Test@123' });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password.');
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body.message).toBe('Invalid email or password.');
  });

  it('returns the current user for a valid token', async () => {
    const { token, user } = await registerUser();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(user.id);
  });

  it('blocks private routes without a valid token', async () => {
    const noToken = await request(app).get('/api/auth/me');
    const badToken = await request(app)
      .get('/api/readings')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(noToken.status).toBe(401);
    expect(noToken.body.message).toBe('Authentication required.');
    expect(badToken.status).toBe(401);
    expect(badToken.body.message).toBe('Invalid or expired token.');
  });
});
