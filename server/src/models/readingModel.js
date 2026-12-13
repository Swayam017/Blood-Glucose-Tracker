import { query } from '../config/db.js';

const READING_FIELDS =
  'id, user_id, date, slot, value, created_at, updated_at';

const SLOT_ORDER = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
  ELSE 5
END`;

export async function createReading(client, { userId, date, slot, value }) {
  const result = await client.query(
    `INSERT INTO readings (user_id, date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${READING_FIELDS}`,
    [userId, date, slot, value]
  );

  return result.rows[0];
}

export async function findReadingById(userId, readingId) {
  const result = await query(
    `SELECT ${READING_FIELDS}
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );

  return result.rows[0] || null;
}

function buildReadingFilter(userId, { from, to, date } = {}) {
  const conditions = ['user_id = $1'];
  const values = [userId];

  if (date) {
    values.push(date);
    conditions.push(`date = $${values.length}`);
  }

  if (from) {
    values.push(from);
    conditions.push(`date >= $${values.length}`);
  }

  if (to) {
    values.push(to);
    conditions.push(`date <= $${values.length}`);
  }

  return { conditions, values };
}

/**
 * Used by the report service, which needs every reading in a date range.
 */
export async function listReadings(userId, filters = {}) {
  const { conditions, values } = buildReadingFilter(userId, filters);

  const result = await query(
    `SELECT ${READING_FIELDS}
     FROM readings
     WHERE ${conditions.join(' AND ')}
     ORDER BY date DESC, ${SLOT_ORDER} ASC, id ASC`,
    values
  );

  return result.rows;
}

/**
 * Paginated version used by GET /api/readings. The count and page queries
 * use the same filters so total records always match the returned page.
 */
export async function listReadingsPaginated(
  userId,
  { from, to, date, page = 1, limit = 20 } = {}
) {
  const { conditions, values } = buildReadingFilter(userId, { from, to, date });
  const whereClause = conditions.join(' AND ');
  const offset = (page - 1) * limit;

  const countResult = await query(
    `SELECT COUNT(*)::int AS total
     FROM readings
     WHERE ${whereClause}`,
    values
  );

  const pageResult = await query(
    `SELECT ${READING_FIELDS}
     FROM readings
     WHERE ${whereClause}
     ORDER BY date DESC, ${SLOT_ORDER} ASC, id ASC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, limit, offset]
  );

  return {
    readings: pageResult.rows,
    total: countResult.rows[0].total,
  };
}

export async function findReadingByIdForUpdate(client, userId, readingId) {
  const result = await client.query(
    `SELECT ${READING_FIELDS}
     FROM readings
     WHERE id = $1 AND user_id = $2
     FOR UPDATE`,
    [readingId, userId]
  );

  return result.rows[0] || null;
}

export async function updateReading(client, { userId, readingId, date, slot, value }) {
  const result = await client.query(
    `UPDATE readings
     SET date = $1, slot = $2, value = $3, updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING ${READING_FIELDS}`,
    [date, slot, value, readingId, userId]
  );

  return result.rows[0] || null;
}

export async function deleteReading(userId, readingId) {
  const result = await query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [readingId, userId]
  );

  return result.rows[0] || null;
}

export async function countReadingsForDate(client, userId, date, excludeId = null) {
  const result = await client.query(
    `SELECT COUNT(*)::int AS total
     FROM readings
     WHERE user_id = $1 AND date = $2
       AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId]
  );

  return result.rows[0].total;
}

export async function findSlotForDate(client, userId, date, slot, excludeId = null) {
  const result = await client.query(
    `SELECT id
     FROM readings
     WHERE user_id = $1 AND date = $2 AND slot = $3
       AND ($4::int IS NULL OR id <> $4)`,
    [userId, date, slot, excludeId]
  );

  return result.rows[0] || null;
}

export async function getStats(userId, startDate, endDate) {
  const result = await query(
    `SELECT
       COUNT(*)::int AS total,
       MAX(value)::int AS highest,
       MIN(value)::int AS lowest,
       ROUND(AVG(value)::numeric, 1) AS average
     FROM readings
     WHERE user_id = $1 AND date BETWEEN $2 AND $3`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];

  return {
    total: row.total,
    highest: row.highest,
    lowest: row.lowest,
    average: row.average === null ? null : Number(row.average),
  };
}
