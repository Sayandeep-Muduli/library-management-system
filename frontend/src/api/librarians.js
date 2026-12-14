import { apiRequest } from './client';

export const librariansApi = {
  list: (params) => apiRequest('/librarians', { params }),
  get: (id) => apiRequest(`/librarians/${id}`),
  create: (data) => apiRequest('/librarians', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/librarians/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiRequest(`/librarians/${id}`, { method: 'DELETE' }),
};
