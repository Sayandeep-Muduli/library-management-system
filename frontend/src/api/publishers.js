import { apiRequest } from './client';

export const publishersApi = {
  list: (params) => apiRequest('/publishers', { params }),
  get: (id) => apiRequest(`/publishers/${id}`),
  create: (data) => apiRequest('/publishers', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/publishers/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiRequest(`/publishers/${id}`, { method: 'DELETE' }),
};
