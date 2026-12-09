import api from './client';

export const getComments = (complaintId) =>
  api.get(`/comments/${complaintId}`).then((r) => r.data);

export const postComment = (complaintId, message) =>
  api.post('/comments', { complaintId, message }).then((r) => r.data);
