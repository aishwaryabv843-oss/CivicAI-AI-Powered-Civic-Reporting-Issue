const mongoose = require('mongoose');

// Configurable routing table. Admins manage this via the admin dashboard
// (Manage Departments) instead of routing logic being hard-coded anywhere
// in the frontend or backend controllers.
const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    categories: [{ type: String, required: true }], // issue categories this department handles
    wards: [{ type: String }], // if empty, department serves all wards
    authorityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Department', departmentSchema);
