import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  registerPrincipal: (payload) => api.post('/auth/register-principal', payload),
  login: (payload) => api.post('/auth/login', payload),
  requestPasswordReset: (payload) => api.post('/auth/forgot-password', payload),
  resetPassword: (token, payload) => api.post(`/auth/reset-password/${encodeURIComponent(token)}`, payload),
  me: () => api.get('/auth/me'),
};

export const studentsApi = {
  list: (params) => api.get('/students', { params }),
  listAll: async () => {
    const students = [];
    let page = 1;
    let pages = 1;
    do {
      const response = await api.get('/students', { params: { page, limit: 100 } });
      students.push(...(response.data.students || []));
      pages = response.data.pagination?.pages || 1;
      page += 1;
    } while (page <= pages);
    return students;
  },
  create: (payload) => api.post('/students', payload),
  update: (id, payload) => api.patch(`/students/${id}`, payload),
  remove: (id) => api.delete(`/students/${id}`),
};

export const attendanceApi = {
  list: (date) => api.get('/attendance', { params: { date } }),
  report: (params) => api.get('/attendance/report', { params }),
  save: (payload) => api.put('/attendance', payload),
};

export default api;
