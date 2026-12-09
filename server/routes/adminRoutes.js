const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const admin = require('../controllers/adminController');

router.use(protect, authorize('admin'));

router.get('/users', admin.getUsers);
router.put('/users/:id', admin.updateUser);

router.get('/departments', admin.getDepartments);
router.post('/departments', admin.createDepartment);
router.put('/departments/:id', admin.updateDepartment);
router.delete('/departments/:id', admin.deleteDepartment);

router.get('/wards', admin.getWards);

module.exports = router;
