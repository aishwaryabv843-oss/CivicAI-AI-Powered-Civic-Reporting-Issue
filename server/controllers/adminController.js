const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const query = role ? { role } : {};
  const users = await User.find(query).populate('department', 'name').sort({ createdAt: -1 });
  res.json({ count: users.length, users });
});

// PUT /api/admin/users/:id  { role, ward, department, active }
const updateUser = asyncHandler(async (req, res) => {
  const { role, ward, department, active } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });

  if (role) user.role = role;
  if (ward !== undefined) user.ward = ward;
  if (department !== undefined) user.department = department;
  if (active !== undefined) user.active = active;

  await user.save();

  if (user.role === 'authority' && department) {
    await Department.findByIdAndUpdate(department, { $addToSet: { authorityIds: user._id } });
  }

  res.json({ user: user.toSafeObject() });
});

// GET /api/admin/departments
const getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find({}).populate('authorityIds', 'name email ward');
  res.json({ count: departments.length, departments });
});

// POST /api/admin/departments
const createDepartment = asyncHandler(async (req, res) => {
  const { name, categories, wards, contactEmail, contactPhone } = req.body;
  if (!name || !Array.isArray(categories) || !categories.length) {
    return res.status(400).json({ message: 'name and at least one category are required.' });
  }
  const department = await Department.create({
    name,
    categories,
    wards: wards || [],
    contactEmail: contactEmail || '',
    contactPhone: contactPhone || '',
  });
  res.status(201).json({ department });
});

// PUT /api/admin/departments/:id
const updateDepartment = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const { name, description, categories, contactEmail, contactPhone, active, wards } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (categories !== undefined) updates.categories = categories;
  if (contactEmail !== undefined) updates.contactEmail = contactEmail;
  if (contactPhone !== undefined) updates.contactPhone = contactPhone;
  if (active !== undefined) updates.active = active;
  if (wards !== undefined) updates.wards = wards;
  const department = await Department.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!department) return res.status(404).json({ message: 'Department not found.' });
  res.json({ department });
});

// DELETE /api/admin/departments/:id
const deleteDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findByIdAndDelete(req.params.id);
  if (!department) return res.status(404).json({ message: 'Department not found.' });
  res.json({ message: 'Department deleted.' });
});

// GET /api/admin/wards  - distinct wards currently seen in complaints + department config
const getWards = asyncHandler(async (req, res) => {
  const fromComplaints = await Complaint.distinct('ward');
  const departments = await Department.find({}, 'wards');
  const fromDepartments = departments.flatMap((d) => d.wards);
  const wards = [...new Set([...fromComplaints, ...fromDepartments])].filter(Boolean).sort();
  res.json({ wards });
});

module.exports = {
  getUsers,
  updateUser,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getWards,
};
