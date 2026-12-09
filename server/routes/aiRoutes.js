const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { analyzeImage } = require('../controllers/aiController');

router.post('/analyze', protect, upload.single('image'), analyzeImage);

module.exports = router;
