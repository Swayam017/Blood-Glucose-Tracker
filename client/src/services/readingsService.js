import api from './api';

export async function getReadings(params = {}) {
  const { data } = await api.get('/readings', { params });
  return data.readings;
}

/**
 * Returns the paginated envelope: { readings, pagination }.
 * The readings page uses this; other screens keep using getReadings().
 */
export async function getReadingsPage(params = {}) {
  const { data } = await api.get('/readings', { params });
  return data;
}

export async function createReading(reading) {
  const { data } = await api.post('/readings', reading);
  return data.reading;
}

export async function updateReading(id, reading) {
  const { data } = await api.put(`/readings/${id}`, reading);
  return data.reading;
}

export async function deleteReading(id) {
  await api.delete(`/readings/${id}`);
}
