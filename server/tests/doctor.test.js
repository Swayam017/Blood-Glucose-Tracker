import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  app,
  auth,
  insertReading,
  pool,
  registerUser,
} from './helpers.js';
import { todayISO } from '../src/utils/dateUtils.js';

async function promoteToDoctor(userId) {
  await pool.query(`UPDATE users SET role = 'doctor' WHERE id = $1`, [userId]);
}

async function assignPatient(doctorId, patientId) {
  await pool.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)`,
    [doctorId, patientId]
  );
}

async function createAssignedDoctor(patientId) {
  const doctor = await registerUser({ name: 'Dr. Test' });
  await promoteToDoctor(doctor.user.id);
  await assignPatient(doctor.user.id, patientId);
  return doctor;
}

describe('Doctor role', () => {
  it('registers users as patients even when a role is supplied', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Sneaky Doctor',
      email: 'sneaky@example.com',
      password: 'Secret@123',
      role: 'doctor',
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('patient');
  });

  it('lists only patients assigned to the doctor', async () => {
    const assignedPatient = await registerUser({ name: 'Assigned Patient' });
    const unassignedPatient = await registerUser({ name: 'Unassigned Patient' });
    const doctor = await createAssignedDoctor(assignedPatient.user.id);

    const response = await request(app)
      .get('/api/doctor/patients')
      .set(auth(doctor.token));

    expect(response.status).toBe(200);
    expect(response.body.patients).toHaveLength(1);
    expect(response.body.patients[0]).toMatchObject({
      id: assignedPatient.user.id,
      name: 'Assigned Patient',
    });
    expect(response.body.patients[0].id).not.toBe(unassignedPatient.user.id);
  });

  it('returns all three report types for an assigned patient', async () => {
    const patient = await registerUser();
    const doctor = await createAssignedDoctor(patient.user.id);
    const date = todayISO();

    await insertReading(patient.user.id, { date, slot: 'morning', value: 100 });
    await insertReading(patient.user.id, { date, slot: 'after_lunch', value: 140 });

    const daily = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/daily`)
      .query({ date })
      .set(auth(doctor.token));
    const monthToDate = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/month-to-date`)
      .query({ date })
      .set(auth(doctor.token));
    const previousMonth = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/previous-month`)
      .query({ date })
      .set(auth(doctor.token));

    expect(daily.status).toBe(200);
    expect(daily.body.patient.id).toBe(patient.user.id);
    expect(daily.body.summary).toMatchObject({ highest: 140, lowest: 100, total: 2 });
    expect(monthToDate.status).toBe(200);
    expect(monthToDate.body.report).toBe('month-to-date');
    expect(previousMonth.status).toBe(200);
    expect(previousMonth.body.report).toBe('previous-month');
  });

  it('blocks a doctor from unassigned patients', async () => {
    const assignedPatient = await registerUser();
    const otherPatient = await registerUser();
    const doctor = await createAssignedDoctor(assignedPatient.user.id);

    const patientResponse = await request(app)
      .get(`/api/doctor/patients/${otherPatient.user.id}`)
      .set(auth(doctor.token));
    const reportResponse = await request(app)
      .get(`/api/doctor/patients/${otherPatient.user.id}/reports/daily`)
      .set(auth(doctor.token));

    expect(patientResponse.status).toBe(404);
    expect(reportResponse.status).toBe(404);
    expect(reportResponse.body.message).toBe(
      'Patient not found or not assigned to you.'
    );
  });

  it('blocks patients from doctor-only endpoints', async () => {
    const patient = await registerUser();

    const response = await request(app)
      .get('/api/doctor/patients')
      .set(auth(patient.token));

    expect(response.status).toBe(403);
    expect(response.body.message).toBe(
      'You do not have permission to access this resource.'
    );
  });

  it('requires authentication for doctor endpoints', async () => {
    const response = await request(app).get('/api/doctor/patients');
    expect(response.status).toBe(401);
  });
});
