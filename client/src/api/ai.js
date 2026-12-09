import api from './client';

export const analyzeImage = (formData) =>
  api.post('/ai/analyze', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
