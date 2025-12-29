import axios from 'axios';

const API_URL = '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar el token a las peticiones
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores de autenticación
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Si es 401 (token expirado) y no hemos reintentado, intentar refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await api.post('/auth/refresh', { refreshToken });
          const { token } = response.data;
          localStorage.setItem('token', token);
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        } else {
          // No hay refresh token, ir al login
          throw new Error('No refresh token available');
        }
      } catch (refreshError) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    // Para otros errores 401/403, ir al login
    if (error.response?.status === 401 || error.response?.status === 403) {
      if (!originalRequest._retry) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  register: (username: string, name: string, email: string, password: string) =>
    api.post('/auth/register', { username, name, email, password }),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
};

export const projectsAPI = {
  getAll: () => api.get('/projects'),
  getById: (id: number) => api.get(`/projects/${id}`),
  create: (project: any) => api.post('/projects', project),
  update: (id: number, project: any) => api.put(`/projects/${id}`, project),
  delete: (id: number) => api.delete(`/projects/${id}`),
};

export const budgetsAPI = {
  getByProject: (projectId: number) => api.get(`/budgets/project/${projectId}`),
  getById: (id: number) => api.get(`/budgets/${id}`),
  create: (data: any) => api.post('/budgets', data),
  update: (id: number, data: any) => api.put(`/budgets/${id}`, data),
  delete: (id: number) => api.delete(`/budgets/${id}`),
  addItem: (budgetId: number, item: any) => api.post(`/budgets/${budgetId}/items`, item),
  updateItem: (itemId: number, item: any) => api.put(`/budgets/items/${itemId}`, item),
  deleteItem: (itemId: number) => api.delete(`/budgets/items/${itemId}`),
  getSummary: (id: number) => api.get(`/budgets/${id}/summary`),
};

export const expensesAPI = {
  getByProject: (projectId: number, params?: any) => 
    api.get(`/expenses/project/${projectId}`, { params }),
  getById: (id: number) => api.get(`/expenses/${id}`),
  create: (data: any) => api.post('/expenses', data),
  update: (id: number, data: any) => api.put(`/expenses/${id}`, data),
  delete: (id: number) => api.delete(`/expenses/${id}`),
  approve: (id: number) => api.post(`/expenses/${id}/approve`),
  pay: (id: number) => api.post(`/expenses/${id}/pay`),
  getSummary: (projectId: number) => api.get(`/expenses/project/${projectId}/summary`),
};

export const documentsAPI = {
  getByProject: (projectId: number) => api.get(`/documents/project/${projectId}`),
  getByBudgetItem: (budgetItemId: number) => api.get(`/documents/budget-item/${budgetItemId}`),
  create: (doc: any) => api.post('/documents', doc),
  delete: (id: number) => api.delete(`/documents/${id}`),
  download: (id: number) => `${API_URL}/api/documents/download/${id}`
};

export const contractorsAPI = {
  getAll: () => api.get('/contractors'),
  getById: (id: number) => api.get(`/contractors/${id}`),
  getByProject: (projectId: number) => api.get(`/contractors/project/${projectId}/assigned`),
  create: (contractor: any) => api.post('/contractors', contractor),
  update: (id: number, contractor: any) => api.put(`/contractors/${id}`, contractor),
  delete: (id: number) => api.delete(`/contractors/${id}`),
};

export const progressAPI = {
  getByProject: (projectId: number) => api.get(`/progress/project/${projectId}`),
  getById: (id: number) => api.get(`/progress/${id}`),
  create: (progress: any) => api.post('/progress', progress),
  update: (id: number, progress: any) => api.put(`/progress/${id}`, progress),
  delete: (id: number) => api.delete(`/progress/${id}`),
};

export const usersAPI = {
  getAll: () => api.get('/users'),
  getByRole: (role: string) => api.get(`/users?role=${role}`),
  getById: (id: number) => api.get(`/users/${id}`),
  create: (user: any) => api.post('/auth/register', user),
  update: (id: number, user: any) => api.put(`/users/${id}`, user),
  delete: (id: number) => api.delete(`/users/${id}`),
};

export const reportsAPI = {
  getDashboard: () => api.get('/reports/dashboard'),
  getProjectSummary: (projectId: number) => api.get(`/reports/project/${projectId}/summary`),
  getExpensesByPeriod: (params: any) => api.get('/reports/expenses/by-period', { params }),
  getBudgetVsSpent: (projectId: number) => api.get(`/reports/budget-vs-spent/${projectId}`),
};

export const exportAPI = {
  exportBudget: (budgetId: number) => api.get(`/export/budget/${budgetId}`, { responseType: 'text' }),
  exportProjectSummary: (projectId: number) => api.get(`/export/project/${projectId}`, { responseType: 'text' }),
};

export default api;
