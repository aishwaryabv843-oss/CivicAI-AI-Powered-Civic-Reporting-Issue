const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { reverseGeocode, identifyArea } = require('../controllers/locationController');

router.post('/reverse-geocode', protect, reverseGeocode);
router.post('/identify-area', protect, identifyArea);

module.exports = router;
