import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function mapId(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(mapId);
  }
  if (typeof obj === 'object') {
    if (obj._id && !obj.id) {
      obj.id = obj._id;
    }
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        obj[key] = mapId(obj[key]);
      }
    }
  }
  return obj;
}

// Handle 401 globally
api.interceptors.response.use(
  (res) => {
    if (res.data) {
      res.data = mapId(res.data);
    }
    return res;
  },
  (err) => {
    if (err.response?.status === 401) {
      localStorage.clear();
      // Only redirect if not already on a login page
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/adminlogin')) {
        const isAdminPath = window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/school');
        window.location.href = isAdminPath ? '/adminlogin' : '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
