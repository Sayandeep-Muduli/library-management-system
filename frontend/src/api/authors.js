import { apiRequest } from './client';

export const authorsApi = {
  list: (params) => apiRequest('/authors', { params }),
  get: (id) => apiRequest(`/authors/${id}`),
  create: (data) => apiRequest('/authors', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/authors/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiRequest(`/authors/${id}`, { method: 'DELETE' }),
};
