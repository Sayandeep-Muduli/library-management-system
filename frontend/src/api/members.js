import { apiRequest } from './client';

export const membersApi = {
  list: (params) => apiRequest('/members', { params }),
  get: (id) => apiRequest(`/members/${id}`),
  create: (data) => apiRequest('/members', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/members/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiRequest(`/members/${id}`, { method: 'DELETE' }),
};
