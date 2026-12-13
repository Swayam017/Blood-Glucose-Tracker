import api from './api';

export async function getPatients() {
  const { data } = await api.get('/doctor/patients');
  return data.patients;
}

export async function getPatient(patientId) {
  const { data } = await api.get(`/doctor/patients/${patientId}`);
  return data.patient;
}

export async function getPatientDailyReport(patientId, date) {
  const { data } = await api.get(`/doctor/patients/${patientId}/reports/daily`, {
    params: { date },
  });
  return data;
}

export async function getPatientMonthToDateReport(patientId, date) {
  const { data } = await api.get(
    `/doctor/patients/${patientId}/reports/month-to-date`,
    { params: { date } }
  );
  return data;
}

export async function getPatientPreviousMonthReport(patientId, date) {
  const { data } = await api.get(
    `/doctor/patients/${patientId}/reports/previous-month`,
    { params: { date } }
  );
  return data;
}

export async function getPatientReports(patientId, date) {
  const [daily, monthToDate, previousMonth] = await Promise.all([
    getPatientDailyReport(patientId, date),
    getPatientMonthToDateReport(patientId, date),
    getPatientPreviousMonthReport(patientId, date),
  ]);

  return { daily, monthToDate, previousMonth };
}
