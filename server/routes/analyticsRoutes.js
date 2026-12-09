const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const analytics = require('../controllers/analyticsController');

router.get('/overview', protect, authorize('authority', 'admin'), analytics.overview);
router.get('/categories', protect, authorize('authority', 'admin'), analytics.byCategory);
router.get('/departments', protect, authorize('authority', 'admin'), analytics.byDepartment);
router.get('/status', protect, authorize('authority', 'admin'), analytics.byStatus);
router.get('/wards', protect, authorize('authority', 'admin'), analytics.byWard);
router.get('/priority', protect, authorize('authority', 'admin'), analytics.priorityDistribution);
router.get('/over-time', protect, authorize('authority', 'admin'), analytics.overTime);
router.get('/heatmap', protect, authorize('authority', 'admin'), analytics.heatmap);

module.exports = router;
