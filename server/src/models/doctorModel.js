import { query } from '../config/db.js';

const PATIENT_FIELDS = 'u.id, u.name, u.email, u.created_at';

export async function listPatientsForDoctor(doctorId) {
  const result = await query(
    `SELECT ${PATIENT_FIELDS}
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1 AND u.role = 'patient'
     ORDER BY u.name ASC, u.id ASC`,
    [doctorId]
  );

  return result.rows;
}

/**
 * Returns the patient only when an assignment exists for this doctor.
 * The doctor never supplies an unverified patient id to a query result.
 */
export async function findAssignedPatient(doctorId, patientId) {
  const result = await query(
    `SELECT ${PATIENT_FIELDS}
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1 AND dp.patient_id = $2 AND u.role = 'patient'`,
    [doctorId, patientId]
  );

  return result.rows[0] || null;
}
