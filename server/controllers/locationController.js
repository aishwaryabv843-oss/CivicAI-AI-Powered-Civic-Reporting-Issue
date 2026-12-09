const asyncHandler = require('../utils/asyncHandler');
const locationService = require('../services/locationService');

// POST /api/location/reverse-geocode  { latitude, longitude }
const reverseGeocode = asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.body;
  if (latitude == null || longitude == null) {
    return res.status(400).json({ message: 'latitude and longitude are required.' });
  }
  const result = await locationService.reverseGeocode(latitude, longitude);
  res.json(result);
});

// POST /api/location/identify-area  { latitude, longitude }
const identifyArea = asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.body;
  if (latitude == null || longitude == null) {
    return res.status(400).json({ message: 'latitude and longitude are required.' });
  }
  const result = await locationService.identifyArea(Number(latitude), Number(longitude));
  res.json(result);
});

module.exports = { reverseGeocode, identifyArea };
