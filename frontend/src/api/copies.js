import { apiRequest } from './client';

export const copiesApi = {
  list: (params) => apiRequest('/copies', { params }),
  get: (bookId, copyId) => apiRequest(`/copies/${bookId}/${copyId}`),
  create: (data) => apiRequest('/copies', { method: 'POST', body: data }),
  updateStatus: (bookId, copyId, status) =>
    apiRequest(`/copies/${bookId}/${copyId}/status`, { method: 'PATCH', body: { Status: status } }),
  delete: (bookId, copyId) => apiRequest(`/copies/${bookId}/${copyId}`, { method: 'DELETE' }),
};
