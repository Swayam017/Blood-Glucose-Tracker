import api from './api';

export async function getDailyReport(date) {
  const { data } = await api.get('/reports/daily', { params: { date } });
  return data;
}

export async function getMonthToDateReport(date) {
  const { data } = await api.get('/reports/month-to-date', { params: { date } });
  return data;
}

export async function getPreviousMonthReport(date) {
  const { data } = await api.get('/reports/previous-month', { params: { date } });
  return data;
}
