-- Users and blood glucose readings for Sweety.
-- Dates are stored as DATE (no timezone) so a reading stays on the day the user chose.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  slot VARCHAR(30) NOT NULL,
  value SMALLINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT readings_slot_check CHECK (
    slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner')
  ),
  CONSTRAINT readings_value_check CHECK (value BETWEEN 40 AND 600),
  CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, date, slot)
);

CREATE INDEX IF NOT EXISTS idx_readings_user_date
  ON readings (user_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_readings_user_date_slot
  ON readings (user_id, date, slot);
