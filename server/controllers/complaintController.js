const asyncHandler = require('../utils/asyncHandler');
const Complaint = require('../models/Complaint');
const StatusHistory = require('../models/StatusHistory');
const Department = require('../models/Department');
const generateComplaintId = require('../utils/generateComplaintId');

const aiService = require('../services/aiService');
const locationService = require('../services/locationService');
const routingService = require('../services/routingService');
const priorityService = require('../services/priorityService');
const notificationService = require('../services/notificationService');
const cloudinaryService = require('../services/cloudinaryService');

const { ISSUE_CATEGORIES, COMPLAINT_STATUSES } = require('../config/constants');

/**
 * POST /api/complaints
 *
 * This is the heart of CivicAI - the full pipeline described in the spec:
 * IMAGE -> AI CLASSIFICATION -> SEVERITY -> PRIORITY -> GPS -> REVERSE
 * GEOCODING -> WARD -> CONSTITUENCY -> DEPARTMENT -> AUTHORITY -> NOTIFICATION.
 *
 * Two supported client flows:
 *  A) Citizen already called POST /api/ai/analyze to preview the AI result,
 *     confirmed/edited it, and now submits with `imageUrl` + `category`
 *     (possibly edited) + the original `aiAnalysis` payload.
 *  B) Citizen uploads the image directly to this endpoint (multipart) and
 *     skips the preview step - this endpoint runs AI analysis itself.
 */
const createComplaint = asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.body;
  if (latitude == null || longitude == null) {
    return res.status(400).json({
      message: 'We could not determine your location. Please enable GPS or enter your location manually before submitting.',
    });
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ message: 'Invalid location coordinates.' });
  }

  // --- Step 1-4: Image + AI analysis -------------------------------------
  // Duplicate complaint detection: same user, same category, within 500m, within 48h
  const reqLat = parseFloat(req.body.latitude || req.body.lat);
  const reqLng = parseFloat(req.body.longitude || req.body.lng || req.body.lon);
  if (!isNaN(reqLat) && !isNaN(reqLng)) {
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const duplicate = await Complaint.findOne({
      reportedBy: req.user._id,
      category: req.body.category,
      createdAt: { $gte: twoDaysAgo },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [reqLng, reqLat] },
          $maxDistance: 500
        }
      }
    });
    if (duplicate) {
      return res.status(409).json({
        error: 'duplicate_complaint',
        message: 'You have already reported a similar issue nearby within the last 48 hours.',
        existingComplaintId: duplicate.complaintId,
        existingId: duplicate._id
      });
    }
  }

  let imageUrl = req.body.imageUrl;
  let analysis;

  if (req.file) {
    // Flow B: fresh upload directly on submit.
    analysis = await aiService.analyzeImage({
      imagePath: req.file.path,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
    });
    const uploadResult = await cloudinaryService.uploadImage(req.file.path);
    imageUrl = uploadResult.url;
  } else if (imageUrl && req.body.aiAnalysis) {
    // Flow A: image was already analyzed/uploaded via /api/ai/analyze.
    // Still re-validate the AI payload - never trust client-supplied AI JSON blindly.
    let parsedAi = req.body.aiAnalysis;
    if (typeof parsedAi === 'string') {
      try { parsedAi = JSON.parse(parsedAi); } catch { parsedAi = {}; }
    }
    analysis = aiService.validateAndNormalize(parsedAi);
    analysis.aiSource = req.body.aiSource === 'gemini' ? 'gemini' : 'mock';
  } else {
    return res.status(400).json({ message: 'An image is required to report an issue.' });
  }

  // Citizen may have edited the AI-suggested category (section 36) - honor that,
  // but still validate it against the allowed category list.
  const finalCategory = ISSUE_CATEGORIES.includes(req.body.category) ? req.body.category : analysis.category;

  // --- Step 5-8: GPS + reverse geocoding + ward/constituency --------------
  const area = await locationService.identifyArea(lat, lng);

  // --- Step 9: Routing to department + authority ---------------------------
  const { department, authority } = await routingService.routeComplaint({
    category: finalCategory,
    ward: area.ward,
  });

  // --- Priority engine (AI + safety + community signals) -----------------
  // $geoWithin + $centerSphere works reliably inside countDocuments (unlike
  // $near, which requires the geoNear aggregation pipeline in some driver
  // versions). Radius is in radians: 500m / Earth's radius in meters.
  const RADIUS_METERS = 500;
  const EARTH_RADIUS_METERS = 6378137;
  const nearbySimilarCount = await Complaint.countDocuments({
    category: finalCategory,
    status: { $nin: ['RESOLVED', 'CLOSED'] },
    location: {
      $geoWithin: {
        $centerSphere: [[lng, lat], RADIUS_METERS / EARTH_RADIUS_METERS],
      },
    },
  }).catch((err) => {
    console.warn(`[complaintController] nearby-count geo query failed: ${err.message}`);
    return 0;
  });

  const { priority, priorityReason } = priorityService.computePriority({
    aiSeverity: analysis.severity,
    aiPriority: analysis.priority,
    aiConfidence: analysis.confidence,
    category: finalCategory,
    upvotes: 0,
    nearbySimilarCount,
  });

  const complaintId = await generateComplaintId();

  const complaint = await Complaint.create({
    complaintId,
    title: `${finalCategory} reported`,
    description: req.body.description || analysis.description,
    image: imageUrl,
    category: finalCategory,
    confidence: analysis.confidence,
    aiSource: analysis.aiSource,
    severity: analysis.severity,
    priority,
    priorityReason,
    department: department ? department._id : null,
    assignedAuthority: authority ? authority._id : null,
    status: department ? 'ASSIGNED' : 'AI_VERIFIED',
    location: { type: 'Point', coordinates: [lng, lat] },
    address: area.address,
    ward: area.ward,
    constituency: area.constituency,
    boundarySource: area.boundarySource,
    reportedBy: req.user._id,
  });

  // --- Status history trail ------------------------------------------------
  await StatusHistory.insertMany([
    { complaintId: complaint._id, status: 'REPORTED', changedBy: req.user._id, remarks: 'Complaint submitted by citizen.' },
    { complaintId: complaint._id, status: 'AI_VERIFIED', changedBy: req.user._id, remarks: `AI classified as ${finalCategory} (${analysis.aiSource}).` },
    ...(department ? [{ complaintId: complaint._id, status: 'ASSIGNED', changedBy: req.user._id, remarks: `Routed to ${department.name}.` }] : []),
  ]);

  // --- Notification to authority -------------------------------------------
  if (authority) {
    await notificationService.notifyUser({
      userId: authority._id,
      complaintId: complaint._id,
      type: 'NEW_COMPLAINT',
      message: `New ${priority} priority ${finalCategory} complaint (#${complaint.complaintId}) assigned to your department in ${area.ward}.`,
    });
  }

  notificationService.broadcastComplaintEvent('complaint:created', {
    complaintId: complaint._id,
    displayId: complaint.complaintId,
    category: finalCategory,
    priority,
    ward: area.ward,
    location: complaint.location,
  });

  if (authority) {
    notificationService.broadcastComplaintEvent('complaint:assigned', {
      complaintId: complaint._id,
      authorityId: authority._id,
      departmentId: department._id,
    });
  }

  res.status(201).json({
    complaint,
    routing: {
      department: department ? { id: department._id, name: department.name } : null,
      authority: authority ? { id: authority._id, name: authority.name } : null,
      ward: area.ward,
      constituency: area.constituency,
      boundarySource: area.boundarySource,
      warning: !department ? 'No department is configured for this issue category yet. An admin has been notified to route it manually.' : null,
    },
  });
});

// GET /api/complaints  (role-aware listing with filters)
const getComplaints = asyncHandler(async (req, res) => {
  const { status, category, priority, ward, constituency, department, mine } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 20);
  const query = {};

  if (status) query.status = status;
  if (category) query.category = category;
  if (priority) query.priority = priority;
  if (ward) query.ward = ward;
  if (constituency) query.constituency = constituency;
  if (department) query.department = department;

  if (req.user.role === 'citizen') {
    query.reportedBy = req.user._id;
  } else if (req.user.role === 'authority') {
    if (mine !== 'false') query.assignedAuthority = req.user._id;
  }
  // admin sees everything unless filters narrow it down

  const total = await Complaint.countDocuments(query);

  const complaints = await Complaint.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('department', 'name')
    .populate('assignedAuthority', 'name email')
    .populate('reportedBy', 'name');

  res.json({ complaints, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

// GET /api/complaints/:id
const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate('department', 'name contactEmail contactPhone')
    .populate('assignedAuthority', 'name email phone')
    .populate('reportedBy', 'name email');

  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

  if (req.user.role === 'citizen' && String(complaint.reportedBy._id) !== String(req.user._id)) {
    return res.status(403).json({ message: 'You can only view your own complaints.' });
  }

  const history = await StatusHistory.find({ complaintId: complaint._id }).sort({ timestamp: 1 }).populate('changedBy', 'name role');

  res.json({ complaint, history });
});

// PUT /api/complaints/:id  (citizen can edit description/category before it's accepted)
const updateComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

  const isOwner = String(complaint.reportedBy) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to edit this complaint.' });
  }
  if (isOwner && !['REPORTED', 'AI_VERIFIED'].includes(complaint.status)) {
    return res.status(400).json({ message: 'This complaint has already been picked up and can no longer be edited.' });
  }

  const { description, category } = req.body;
  if (description) complaint.description = description;
  if (category && ISSUE_CATEGORIES.includes(category) && category !== complaint.category) {
    complaint.category = category;
    // Recalculate routing since category changed (section 36).
    const { department, authority } = await routingService.routeComplaint({ category, ward: complaint.ward });
    complaint.department = department ? department._id : null;
    complaint.assignedAuthority = authority ? authority._id : null;
  }

  await complaint.save();
  res.json({ complaint });
});

// DELETE /api/complaints/:id  (admin only, see routes)
const deleteComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findByIdAndDelete(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });
  await StatusHistory.deleteMany({ complaintId: complaint._id });
  res.json({ message: 'Complaint deleted.' });
});

// POST /api/complaints/:id/assign  { authorityId, departmentId }
const assignComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

  const { authorityId, departmentId } = req.body;
  if (departmentId) complaint.department = departmentId;
  if (authorityId) complaint.assignedAuthority = authorityId;
  complaint.status = 'ASSIGNED';
  await complaint.save();

  await StatusHistory.create({
    complaintId: complaint._id,
    status: 'ASSIGNED',
    changedBy: req.user._id,
    remarks: 'Reassigned by admin.',
  });

  if (authorityId) {
    await notificationService.notifyUser({
      userId: authorityId,
      complaintId: complaint._id,
      type: 'ASSIGNED',
      message: `Complaint #${complaint.complaintId} has been assigned to you.`,
    });
  }

  notificationService.broadcastComplaintEvent('complaint:assigned', { complaintId: complaint._id, authorityId, departmentId });

  res.json({ complaint });
});

// PUT /api/complaints/:id/status  { status, remarks, resolutionImageUrl, resolutionNote }
const updateStatus = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

  const isAssignedAuthority = complaint.assignedAuthority && String(complaint.assignedAuthority) === String(req.user._id);
  if (req.user.role === 'authority' && !isAssignedAuthority) {
    return res.status(403).json({ message: 'You can only update complaints assigned to you.' });
  }
  if (!['authority', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only authorities or admins can update complaint status.' });
  }

  const { status, remarks } = req.body;
  if (!COMPLAINT_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid status value.' });
  }

  complaint.status = status;
  if (remarks) complaint.authorityRemarks = remarks;

  if (status === 'RESOLVED') {
    complaint.resolvedAt = new Date();
    if (req.body.resolutionImageUrl) complaint.resolutionImage = req.body.resolutionImageUrl;
    if (req.body.resolutionNote) complaint.resolutionNote = req.body.resolutionNote;
  }

  await complaint.save();

  await StatusHistory.create({
    complaintId: complaint._id,
    status,
    changedBy: req.user._id,
    remarks: remarks || '',
  });

  // Real-time update to the citizen who reported it (section 12).
  notificationService.emitToUser(complaint.reportedBy, 'complaint:statusUpdated', {
    complaintId: complaint._id,
    displayId: complaint.complaintId,
    status,
  });

  await notificationService.notifyUser({
    userId: complaint.reportedBy,
    complaintId: complaint._id,
    type: status === 'RESOLVED' ? 'RESOLVED' : 'STATUS_UPDATE',
    message: status === 'RESOLVED'
      ? `Your civic complaint ${complaint.complaintId} has been resolved.`
      : `Your complaint ${complaint.complaintId} is now ${status.replace('_', ' ')}.`,
  });

  res.json({ complaint });
});

// POST /api/complaints/:id/resolve  { resolutionImageUrl, resolutionNote }
const resolveComplaint = asyncHandler(async (req, res) => {
  req.body.status = 'RESOLVED';
  return updateStatus(req, res);
});

// GET /api/complaints/export/csv  (admin only)
exports.exportComplaintsCSV = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find({})
    .populate('reportedBy', 'name email phone')
    .populate('assignedAuthority', 'name email')
    .populate('department', 'name')
    .sort({ createdAt: -1 })
    .limit(10000)
    .lean();
  const headers = ['ID','Title','Category','Status','Priority','Severity','Ward','Constituency','Reporter','Reporter Email','Authority','Department','Created','Resolved','Description'];
  const esc = (v) => `"${String(v||'').replace(/"/g,'""')}"`;
  const rows = complaints.map(c => [
    esc(c.complaintId||c._id), esc(c.title), esc(c.category), esc(c.status),
    esc(c.priority), esc(c.severity), esc(c.ward), esc(c.constituency),
    esc(c.reportedBy?.name), esc(c.reportedBy?.email),
    esc(c.assignedAuthority?.name), esc(c.department?.name),
    esc(c.createdAt?new Date(c.createdAt).toISOString():''),
    esc(c.resolvedAt?new Date(c.resolvedAt).toISOString():''),
    esc((c.description||'').slice(0,300))
  ]);
  const csv = [headers.map(h=>`"${h}"`), ...rows].map(r=>r.join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="civicai-${Date.now()}.csv"`);
  res.send('\uFEFF' + csv); // BOM for Excel UTF-8 compatibility
});

module.exports = {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
  assignComplaint,
  updateStatus,
  resolveComplaint,
  exportComplaintsCSV: exports.exportComplaintsCSV,
};
