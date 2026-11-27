// Тонкая обёртка над fetch: токен DRF, JSON, ошибки
const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'auth_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(status, data) {
    super(extractMessage(data) || `Ошибка ${status}`);
    this.status = status;
    this.data = data;
  }
}

function extractMessage(data) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  if (data.non_field_errors) return data.non_field_errors.join(' ');
  const first = Object.entries(data)[0];
  return first ? `${first[0]}: ${[].concat(first[1]).join(' ')}` : '';
}

export async function request(path, { method = 'GET', body, params } = {}) {
  let url = BASE + path;
  if (params) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    if ([...qs].length) url += '?' + qs;
  }
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  const res = await fetch(url, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  if (res.status === 401) {
    setToken(null);
    window.dispatchEvent(new Event('auth:logout'));
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new ApiError(res.status, data);
  // поддержка пагинации DRF: {results: [...]}
  return data && Array.isArray(data.results) ? data.results : data;
}

export const api = {
  // auth
  login: (username, password) => request('/auth/login/', { method: 'POST', body: { username, password } }),
  me: () => request('/me/'),

  // каталог
  categories: () => request('/categories/'),
  products: (params) => request('/products/', { params }),

  // заказ
  createOrder: (payload) => request('/orders/', { method: 'POST', body: payload }),

  // админка — пользователи
  adminUsers: (params) => request('/admin/users/', { params }),
  adminCreateUser: (payload) => request('/admin/users/', { method: 'POST', body: payload }),
  adminDeleteUser: (id) => request(`/admin/users/${id}/`, { method: 'DELETE' }),
  adminResetPassword: (id) => request(`/admin/users/${id}/reset-password/`, { method: 'POST' }),

  // админка — товары
  adminProducts: (params) => request('/admin/products/', { params }),
  adminCreateProduct: (formData) => request('/admin/products/', { method: 'POST', body: formData }),
  adminUpdateProduct: (id, formData) => request(`/admin/products/${id}/`, { method: 'PATCH', body: formData }),
  adminDeleteProduct: (id) => request(`/admin/products/${id}/`, { method: 'DELETE' }),
  adminSaveStock: (items) => request('/admin/products/stock/', { method: 'POST', body: items }),
  adminImportCatalog: (file) => upload('/admin/products/import/', file),
  adminImportStock: (file) => upload('/admin/products/stock-import/', file),
};

function upload(path, file) {
  const fd = new FormData();
  fd.append('file', file);
  return request(path, { method: 'POST', body: fd });
}
