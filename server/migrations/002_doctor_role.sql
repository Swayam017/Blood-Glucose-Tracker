-- Doctor role support.
-- Existing users automatically become patients because of the default value.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'patient';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_role_check CHECK (role IN ('patient', 'doctor'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (doctor_id, patient_id),
  CONSTRAINT doctor_patients_different_users CHECK (doctor_id <> patient_id)
);

CREATE INDEX IF NOT EXISTS idx_doctor_patients_patient
  ON doctor_patients (patient_id);
