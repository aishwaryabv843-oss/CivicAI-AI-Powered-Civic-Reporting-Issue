import api from './client';

export const identifyArea = (latitude, longitude) =>
  api.post('/location/identify-area', { latitude, longitude }).then((r) => r.data);

export const reverseGeocode = (latitude, longitude) =>
  api.post('/location/reverse-geocode', { latitude, longitude }).then((r) => r.data);
