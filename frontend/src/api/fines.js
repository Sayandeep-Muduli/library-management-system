import { apiRequest } from './client';

export const finesApi = {
  list: (params) => apiRequest('/fines', { params }),
  get: (id) => apiRequest(`/fines/${id}`),
  create: (data) => apiRequest('/fines', { method: 'POST', body: data }),
  pay: (id, paymentDate) =>
    apiRequest(`/fines/${id}/pay`, {
      method: 'POST',
      body: paymentDate ? { PaymentDate: paymentDate } : {},
    }),
};
