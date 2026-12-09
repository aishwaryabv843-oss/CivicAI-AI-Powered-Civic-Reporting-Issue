const Complaint = require('../models/Complaint');

/**
 * Every number here is computed live from MongoDB - nothing is hard-coded.
 */

async function getOverview() {
  const [total, resolved, pending, inProgress, highPriority, critical, resolutionTimes] = await Promise.all([
    Complaint.countDocuments({}),
    Complaint.countDocuments({ status: { $in: ['RESOLVED', 'CLOSED'] } }),
    Complaint.countDocuments({ status: { $in: ['REPORTED', 'AI_VERIFIED', 'ASSIGNED'] } }),
    Complaint.countDocuments({ status: { $in: ['ACCEPTED', 'IN_PROGRESS'] } }),
    Complaint.countDocuments({ priority: 'HIGH' }),
    Complaint.countDocuments({ $or: [{ priority: 'URGENT' }, { severity: 'CRITICAL' }] }),
    Complaint.find({ resolvedAt: { $ne: null } }, { createdAt: 1, resolvedAt: 1 }).lean(),
  ]);

  let avgResolutionHours = null;
  if (resolutionTimes.length) {
    const totalMs = resolutionTimes.reduce(
      (sum, c) => sum + (new Date(c.resolvedAt).getTime() - new Date(c.createdAt).getTime()),
      0
    );
    avgResolutionHours = Math.round((totalMs / resolutionTimes.length / 3600000) * 10) / 10;
  }

  return {
    total,
    resolved,
    pending,
    inProgress,
    highPriority,
    critical,
    avgResolutionHours,
  };
}

async function getByCategory() {
  return Complaint.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, category: '$_id', count: 1 } },
  ]);
}

async function getByDepartment() {
  return Complaint.aggregate([
    { $lookup: { from: 'departments', localField: 'department', foreignField: '_id', as: 'dept' } },
    { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
    { $group: { _id: { $ifNull: ['$dept.name', 'Unassigned'] }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, department: '$_id', count: 1 } },
  ]);
}

async function getByStatus() {
  return Complaint.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
}

async function getByWard() {
  return Complaint.aggregate([
    { $group: { _id: '$ward', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, ward: '$_id', count: 1 } },
  ]);
}

async function getPriorityDistribution() {
  return Complaint.aggregate([
    { $group: { _id: '$priority', count: { $sum: 1 } } },
    { $project: { _id: 0, priority: '$_id', count: 1 } },
  ]);
}

async function getOverTime(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return Complaint.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', count: 1 } },
  ]);
}

async function getHeatmapPoints(filters = {}) {
  const query = {};
  if (filters.category) query.category = filters.category;
  if (filters.priority) query.priority = filters.priority;
  if (filters.status) query.status = filters.status;
  if (filters.ward) query.ward = filters.ward;

  const complaints = await Complaint.find(query, { location: 1, priority: 1 }).lean();
  return complaints.map((c) => ({
    lat: c.location.coordinates[1],
    lng: c.location.coordinates[0],
    priority: c.priority,
  }));
}

module.exports = {
  getOverview,
  getByCategory,
  getByDepartment,
  getByStatus,
  getByWard,
  getPriorityDistribution,
  getOverTime,
  getHeatmapPoints,
};
