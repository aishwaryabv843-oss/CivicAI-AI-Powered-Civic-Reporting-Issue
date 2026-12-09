const mongoose = require('mongoose');

const upvoteSchema = new mongoose.Schema(
  {
    complaintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Prevent duplicate upvotes from the same user on the same complaint.
upvoteSchema.index({ complaintId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Upvote', upvoteSchema);
