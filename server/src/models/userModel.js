import { query } from '../config/db.js';

const PUBLIC_FIELDS = 'id, name, email, role, created_at';

export async function findUserByEmail(email) {
  const result = await query(
    `SELECT id, name, email, role, password_hash, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] || null;
}

export async function findUserById(id) {
  const result = await query(
    `SELECT ${PUBLIC_FIELDS}
     FROM users
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] || null;
}

export async function createUser({ name, email, passwordHash }) {
  const result = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING ${PUBLIC_FIELDS}`,
    [name, email, passwordHash]
  );

  return result.rows[0];
}
