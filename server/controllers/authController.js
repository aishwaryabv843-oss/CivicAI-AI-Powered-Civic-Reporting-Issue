const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, ward } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  // Self-registration always creates a citizen account.
  // Admin/authority accounts must be provisioned by an admin via the admin panel.
  const role = 'citizen';

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    phone,
    role,
    ward: null,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: user.toSafeObject() });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  if (!user.active) {
    return res.status(403).json({ message: 'This account has been deactivated.' });
  }

  const token = signToken(user);
  res.json({ token, user: user.toSafeObject() });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

// PUT /api/auth/me
exports.updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone'];
  const updates = {};
  for (const field of allowed) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  if (req.body.newPassword) {
    if (!req.body.currentPassword) return res.status(400).json({ error: 'currentPassword is required' });
    const user = await User.findById(req.user._id).select('+password');
    const bcrypt = require('bcryptjs');
    const match = await bcrypt.compare(req.body.currentPassword, user.password);
    if (!match) return res.status(400).json({ error: 'Current password is incorrect' });
    updates.password = await bcrypt.hash(req.body.newPassword, 12);
  }
  const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select('-password');
  res.json({ user: updated });
});

module.exports = { register, login, me, updateMe: exports.updateMe };
