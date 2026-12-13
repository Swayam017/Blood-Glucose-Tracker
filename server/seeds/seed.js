import bcrypt from 'bcrypt';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { previousMonthRange, todayISO } from '../src/utils/dateUtils.js';

const DEMO_USER = {
  name: 'Sweety Demo',
  email: 'demo@sweety.com',
  password: 'Demo@123',
};

function shiftDaysISO(days) {
  const now = new Date();
  const shifted = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);

  return todayISO(shifted);
}

async function seed() {
  const passwordHash = await bcrypt.hash(DEMO_USER.password, env.bcryptRounds);

  const userResult = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email)
     DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO_USER.name, DEMO_USER.email, passwordHash]
  );

  const userId = userResult.rows[0].id;

  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const previousMonth = previousMonthRange(todayISO());
  const [year, month] = previousMonth.start.split('-').map(Number);
  const previousMonthDay = (day) =>
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const readings = [
    // Today: 2 of 4 slots filled, so the dashboard shows 2/4.
    { date: shiftDaysISO(0), slot: 'morning', value: 108 },
    { date: shiftDaysISO(0), slot: 'after_breakfast', value: 152 },

    // Yesterday: a full day.
    { date: shiftDaysISO(-1), slot: 'morning', value: 96 },
    { date: shiftDaysISO(-1), slot: 'after_breakfast', value: 141 },
    { date: shiftDaysISO(-1), slot: 'after_lunch', value: 128 },
    { date: shiftDaysISO(-1), slot: 'after_dinner', value: 134 },

    // A few days ago.
    { date: shiftDaysISO(-2), slot: 'morning', value: 102 },
    { date: shiftDaysISO(-2), slot: 'after_breakfast', value: 148 },
    { date: shiftDaysISO(-2), slot: 'after_dinner', value: 121 },

    { date: shiftDaysISO(-5), slot: 'morning', value: 89 },
    { date: shiftDaysISO(-5), slot: 'after_breakfast', value: 137 },
    { date: shiftDaysISO(-5), slot: 'after_lunch', value: 119 },
    { date: shiftDaysISO(-5), slot: 'after_dinner', value: 126 },

    // Previous calendar month, so the previous-month report is never empty.
    { date: previousMonthDay(3), slot: 'morning', value: 94 },
    { date: previousMonthDay(3), slot: 'after_breakfast', value: 132 },
    { date: previousMonthDay(15), slot: 'morning', value: 99 },
    { date: previousMonthDay(15), slot: 'after_breakfast', value: 145 },
    { date: previousMonthDay(15), slot: 'after_lunch', value: 138 },
    { date: previousMonthDay(15), slot: 'after_dinner', value: 130 },
  ];

  for (const reading of readings) {
    await pool.query(
      `INSERT INTO readings (user_id, date, slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, date, slot) DO NOTHING`,
      [userId, reading.date, reading.slot, reading.value]
    );
  }

  console.log(`Seeded ${readings.length} readings for ${DEMO_USER.email}.`);
  console.log(`Demo password: ${DEMO_USER.password}`);
}

seed()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error('Seed failed:', error.message);
    await pool.end();
    process.exit(1);
  });
