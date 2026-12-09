import api from './client';

export const createComplaint = (payload) =>
  api.post('/complaints', payload).then((r) => r.data);

export const getComplaints = (params = {}) =>
  api.get('/complaints', { params }).then((r) => r.data);

export const getComplaintById = (id) =>
  api.get(`/complaints/${id}`).then((r) => r.data);

export const updateComplaint = (id, payload) =>
  api.put(`/complaints/${id}`, payload).then((r) => r.data);

export const updateStatus = (id, payload) =>
  api.put(`/complaints/${id}/status`, payload).then((r) => r.data);

export const assignComplaint = (id, payload) =>
  api.post(`/complaints/${id}/assign`, payload).then((r) => r.data);

export const upvote = (id) => api.post(`/complaints/${id}/upvote`).then((r) => r.data);
export const removeUpvote = (id) => api.delete(`/complaints/${id}/upvote`).then((r) => r.data);

export const deleteComplaint = (id) => api.delete(`/complaints/${id}`).then((r) => r.data);
