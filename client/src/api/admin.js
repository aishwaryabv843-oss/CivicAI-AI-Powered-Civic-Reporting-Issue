import api from './client';

export const getUsers = (role) => api.get('/admin/users', { params: role ? { role } : {} }).then((r) => r.data);
export const updateUser = (id, payload) => api.put(`/admin/users/${id}`, payload).then((r) => r.data);

export const getDepartments = () => api.get('/admin/departments').then((r) => r.data);
export const createDepartment = (payload) => api.post('/admin/departments', payload).then((r) => r.data);
export const updateDepartment = (id, payload) => api.put(`/admin/departments/${id}`, payload).then((r) => r.data);
export const deleteDepartment = (id) => api.delete(`/admin/departments/${id}`).then((r) => r.data);

export const getWards = () => api.get('/admin/wards').then((r) => r.data);
