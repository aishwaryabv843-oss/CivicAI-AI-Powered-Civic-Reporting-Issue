const mongoose = require('mongoose');
const {
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
  PRIORITY_LEVELS,
  COMPLAINT_STATUSES,
} = require('../config/constants');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 2,
        message: 'coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true }, // e.g. CA-2026-000124
    title: { type: String, required: true },
    description: { type: String, required: true },

    image: { type: String, required: true }, // Cloudinary URL or local /uploads path
    supportingImages: [{ type: String }],

    category: { type: String, enum: ISSUE_CATEGORIES, required: true },
    confidence: { type: Number, min: 0, max: 1, default: 0 },
    aiSource: { type: String, enum: ['gemini', 'mock'], default: 'mock' },

    severity: { type: String, enum: SEVERITY_LEVELS, required: true },
    priority: { type: String, enum: PRIORITY_LEVELS, required: true },
    priorityReason: { type: String, default: '' },

    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    assignedAuthority: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    status: { type: String, enum: COMPLAINT_STATUSES, default: 'REPORTED' },

    location: { type: pointSchema, required: true },
    address: { type: String, default: '' },
    ward: { type: String, default: 'Unassigned' },
    constituency: { type: String, default: 'Unassigned' },
    boundarySource: { type: String, enum: ['official', 'demo', 'unresolved'], default: 'unresolved' },

    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    upvoteCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },

    authorityRemarks: { type: String, default: '' },
    resolutionImage: { type: String, default: null },
    resolutionNote: { type: String, default: '' },

    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

complaintSchema.index({ location: '2dsphere' });
complaintSchema.index({ status: 1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ ward: 1 });
complaintSchema.index({ priority: 1 });

complaintSchema.index({ reportedBy: 1, createdAt: -1 });
complaintSchema.index({ assignedAuthority: 1, createdAt: -1 });
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ ward: 1, status: 1 });
complaintSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);
