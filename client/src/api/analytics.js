import api from './client';

export const getOverview = () => api.get('/analytics/overview').then((r) => r.data);
export const getByCategory = () => api.get('/analytics/categories').then((r) => r.data);
export const getByDepartment = () => api.get('/analytics/departments').then((r) => r.data);
export const getByStatus = () => api.get('/analytics/status').then((r) => r.data);
export const getByWard = () => api.get('/analytics/wards').then((r) => r.data);
export const getPriorityDistribution = () => api.get('/analytics/priority').then((r) => r.data);
export const getOverTime = (days = 30) => api.get('/analytics/over-time', { params: { days } }).then((r) => r.data);
export const getHeatmap = (filters = {}) => api.get('/analytics/heatmap', { params: filters }).then((r) => r.data);
