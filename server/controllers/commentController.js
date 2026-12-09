const asyncHandler = require('../utils/asyncHandler');
const Comment = require('../models/Comment');
const Complaint = require('../models/Complaint');
const notificationService = require('../services/notificationService');

// POST /api/comments  { complaintId, message }
const createComment = asyncHandler(async (req, res) => {
  const { complaintId, message } = req.body;
  if (!complaintId || !message || !message.trim()) {
    return res.status(400).json({ message: 'complaintId and message are required.' });
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

  const comment = await Comment.create({
    complaintId,
    userId: req.user._id,
    message: message.trim(),
  });

  complaint.commentsCount += 1;
  await complaint.save();

  const populated = await comment.populate('userId', 'name role');

  notificationService.broadcastComplaintEvent('complaint:commented', {
    complaintId,
    comment: populated,
  });

  // Notify the original reporter (if someone else commented) and the
  // assigned authority, so both stay in the loop.
  const notifyTargets = new Set();
  if (String(complaint.reportedBy) !== String(req.user._id)) notifyTargets.add(String(complaint.reportedBy));
  if (complaint.assignedAuthority && String(complaint.assignedAuthority) !== String(req.user._id)) {
    notifyTargets.add(String(complaint.assignedAuthority));
  }

  await Promise.all(
    [...notifyTargets].map((userId) =>
      notificationService.notifyUser({
        userId,
        complaintId,
        type: 'COMMENT',
        message: `${req.user.name} commented on complaint #${complaint.complaintId}.`,
      })
    )
  );

  res.status(201).json({ comment: populated });
});

// GET /api/comments/:complaintId
const getComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ complaintId: req.params.complaintId })
    .sort({ createdAt: 1 })
    .populate('userId', 'name role');
  res.json({ count: comments.length, comments });
});

module.exports = { createComment, getComments };
