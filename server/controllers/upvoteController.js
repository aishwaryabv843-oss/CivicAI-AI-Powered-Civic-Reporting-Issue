const asyncHandler = require('../utils/asyncHandler');
const Upvote = require('../models/Upvote');
const Complaint = require('../models/Complaint');
const priorityService = require('../services/priorityService');
const notificationService = require('../services/notificationService');

// POST /api/complaints/:id/upvote
const addUpvote = asyncHandler(async (req, res) => {
  const complaintId = req.params.id;
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

  try {
    await Upvote.create({ complaintId, userId: req.user._id });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You have already upvoted this complaint.' });
    }
    throw err;
  }

  complaint.upvoteCount += 1;

  // Community upvotes can nudge priority, but the priority engine still
  // enforces safety floors - see services/priorityService.js.
  const { priority, priorityReason } = priorityService.computePriority({
    aiSeverity: complaint.severity,
    aiPriority: complaint.priority,
    aiConfidence: complaint.confidence,
    category: complaint.category,
    upvotes: complaint.upvoteCount,
    nearbySimilarCount: 0,
  });
  complaint.priority = priority;
  complaint.priorityReason = priorityReason;

  await complaint.save();

  notificationService.broadcastComplaintEvent('complaint:upvoted', {
    complaintId,
    upvoteCount: complaint.upvoteCount,
    priority: complaint.priority,
  });

  if (complaint.assignedAuthority && String(complaint.assignedAuthority) !== String(req.user._id)) {
    await notificationService.notifyUser({
      userId: complaint.assignedAuthority,
      complaintId,
      type: 'UPVOTE',
      message: `Complaint #${complaint.complaintId} now has ${complaint.upvoteCount} upvotes.`,
    });
  }

  res.status(201).json({ upvoteCount: complaint.upvoteCount, priority: complaint.priority });
});

// DELETE /api/complaints/:id/upvote
const removeUpvote = asyncHandler(async (req, res) => {
  const complaintId = req.params.id;
  const existing = await Upvote.findOneAndDelete({ complaintId, userId: req.user._id });
  if (!existing) return res.status(404).json({ message: 'You have not upvoted this complaint.' });

  const complaint = await Complaint.findById(complaintId);
  if (complaint) {
    complaint.upvoteCount = Math.max(0, complaint.upvoteCount - 1);
    // Recompute priority now that upvote count decreased
    const { priority, priorityReason } = priorityService.computePriority({
      aiSeverity: complaint.severity,
      aiPriority: complaint.priority,
      aiConfidence: complaint.confidence,
      category: complaint.category,
      upvotes: complaint.upvoteCount,
      nearbySimilarCount: 0,
    });
    complaint.priority = priority;
    complaint.priorityReason = priorityReason;
    await complaint.save();
    notificationService.broadcastComplaintEvent('complaint:upvoted', {
      complaintId,
      upvoteCount: complaint.upvoteCount,
      priority: complaint.priority,
    });
  }

  res.json({ upvoteCount: complaint ? complaint.upvoteCount : 0, priority: complaint?.priority });
});

module.exports = { addUpvote, removeUpvote };
