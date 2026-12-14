import { apiRequest } from './client';

export const loansApi = {
  list: (params) => apiRequest('/loans', { params }),
  get: (id) => apiRequest(`/loans/${id}`),
  create: (data) => apiRequest('/loans', { method: 'POST', body: data }),
  returnLoan: (id, returnDate) =>
    apiRequest(`/loans/${id}/return`, {
      method: 'POST',
      body: returnDate ? { ReturnDate: returnDate } : {},
    }),
};
