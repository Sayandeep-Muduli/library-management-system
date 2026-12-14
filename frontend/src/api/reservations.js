import { apiRequest } from './client';

export const reservationsApi = {
  list: () => apiRequest('/reservations'),
  create: (data) => apiRequest('/reservations', { method: 'POST', body: data }),
  cancel: (memberId, bookId) => apiRequest(`/reservations/${memberId}/${bookId}`, { method: 'DELETE' }),
};
