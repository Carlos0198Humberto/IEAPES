import axios from 'axios';

const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use(c => {
  const t = localStorage.getItem('ieapes_token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
api.interceptors.response.use(r => r, e => {
  if (e.response?.status === 401) {
    localStorage.removeItem('ieapes_token');
    localStorage.removeItem('ieapes_user');
    window.location.href = '/login';
  }
  return Promise.reject(e);
});
export default api;
