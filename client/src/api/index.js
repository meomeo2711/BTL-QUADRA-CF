import api from './client';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
  changePassword: (payload) => api.put('/auth/password', payload),
  updateProfile: (payload) => api.put('/auth/profile', payload),
};

export const productApi = {
  list: (params) => api.get('/products', { params }),
  get: (id) => api.get(`/products/${id}`),
  create: (payload) => api.post('/products', payload),
  update: (id, payload) => api.put(`/products/${id}`, payload),
  toggle: (id) => api.patch(`/products/${id}/toggle`),
  remove: (id) => api.delete(`/products/${id}`),
};

export const categoryApi = {
  list: () => api.get('/categories'),
  create: (payload) => api.post('/categories', payload),
  update: (id, payload) => api.put(`/categories/${id}`, payload),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const orderApi = {
  list: (params) => api.get('/orders', { params }),
  get: (id) => api.get(`/orders/${id}`),
  create: (payload) => api.post('/orders', payload),
  update: (id, payload) => api.put(`/orders/${id}`, payload),
  pay: (id, payload) => api.post(`/orders/${id}/pay`, payload),
  cancel: (id) => api.post(`/orders/${id}/cancel`),
  move: (id, tableId) => api.post(`/orders/${id}/move`, { tableId }),
  merge: (payload) => api.post('/orders/merge', payload),
  remove: (id) => api.delete(`/orders/${id}`),
};

export const ingredientApi = {
  list: (params) => api.get('/ingredients', { params }),
  lowStock: () => api.get('/ingredients/alerts/low-stock'),
  create: (payload) => api.post('/ingredients', payload),
  update: (id, payload) => api.put(`/ingredients/${id}`, payload),
  adjust: (id, payload) => api.post(`/ingredients/${id}/adjust`, payload),
  remove: (id) => api.delete(`/ingredients/${id}`),
};

export const tableApi = {
  list: (params) => api.get('/tables', { params }),
  create: (payload) => api.post('/tables', payload),
  update: (id, payload) => api.put(`/tables/${id}`, payload),
  remove: (id) => api.delete(`/tables/${id}`),
};

export const statsApi = {
  dashboard: () => api.get('/stats/dashboard'),
  revenue: (params) => api.get('/stats/revenue', { params }),
  topProducts: (params) => api.get('/stats/top-products', { params }),
  finance: (params) => api.get('/stats/finance', { params }),
};

export const transactionApi = {
  list: (params) => api.get('/transactions', { params }),
  create: (payload) => api.post('/transactions', payload),
  remove: (id) => api.delete(`/transactions/${id}`),
};

export const userApi = {
  list: () => api.get('/users'),
  create: (payload) => api.post('/users', payload),
  update: (id, payload) => api.put(`/users/${id}`, payload),
  remove: (id) => api.delete(`/users/${id}`),
};

export const settingsApi = {
  get: () => api.get('/settings'),
  update: (payload) => api.put('/settings', payload),
  generateQR: (payload) => api.post('/settings/vietqr/qr', payload),
};

export const voucherApi = {
  list: () => api.get('/vouchers'),
  validate: (payload) => api.post('/vouchers/validate', payload),
  create: (payload) => api.post('/vouchers', payload),
  update: (id, payload) => api.patch(`/vouchers/${id}`, payload),
  remove: (id) => api.delete(`/vouchers/${id}`),
};
