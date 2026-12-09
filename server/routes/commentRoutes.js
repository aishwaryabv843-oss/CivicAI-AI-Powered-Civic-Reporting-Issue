const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createComment, getComments } = require('../controllers/commentController');

router.post('/', protect, createComment);
router.get('/:complaintId', protect, getComments);

module.exports = router;
