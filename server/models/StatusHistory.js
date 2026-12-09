const mongoose = require('mongoose');
const { COMPLAINT_STATUSES } = require('../config/constants');

const statusHistorySchema = new mongoose.Schema(
  {
    complaintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true },
    status: { type: String, enum: COMPLAINT_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    remarks: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

statusHistorySchema.index({ complaintId: 1, timestamp: 1 });

module.exports = mongoose.model('StatusHistory', statusHistorySchema);
