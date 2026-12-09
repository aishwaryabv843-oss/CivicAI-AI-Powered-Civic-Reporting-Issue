const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
  assignComplaint,
  updateStatus,
  resolveComplaint,
  exportComplaintsCSV,
} = require('../controllers/complaintController');
const { addUpvote, removeUpvote } = require('../controllers/upvoteController');

router.post('/', protect, upload.single('image'), createComplaint);
router.get('/', protect, getComplaints);
router.get('/export/csv', protect, authorize('admin'), exportComplaintsCSV);
router.get('/:id', protect, getComplaintById);
router.put('/:id', protect, updateComplaint);
router.delete('/:id', protect, authorize('admin'), deleteComplaint);

router.post('/:id/assign', protect, authorize('admin'), assignComplaint);
router.put('/:id/status', protect, authorize('authority', 'admin'), updateStatus);
router.post('/:id/resolve', protect, authorize('authority', 'admin'), resolveComplaint);

router.post('/:id/upvote', protect, addUpvote);
router.delete('/:id/upvote', protect, removeUpvote);

module.exports = router;
