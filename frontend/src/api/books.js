import { apiRequest } from './client';

export const booksApi = {
  list: (params) => apiRequest('/books', { params }),
  get: (id) => apiRequest(`/books/${id}`),
  create: (data) => apiRequest('/books', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/books/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiRequest(`/books/${id}`, { method: 'DELETE' }),
};
