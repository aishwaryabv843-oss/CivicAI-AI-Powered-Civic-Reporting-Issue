const asyncHandler = require('../utils/asyncHandler');
const analyticsService = require('../services/analyticsService');

const overview = asyncHandler(async (req, res) => res.json(await analyticsService.getOverview()));
const byCategory = asyncHandler(async (req, res) => res.json(await analyticsService.getByCategory()));
const byDepartment = asyncHandler(async (req, res) => res.json(await analyticsService.getByDepartment()));
const byStatus = asyncHandler(async (req, res) => res.json(await analyticsService.getByStatus()));
const byWard = asyncHandler(async (req, res) => res.json(await analyticsService.getByWard()));
const priorityDistribution = asyncHandler(async (req, res) => res.json(await analyticsService.getPriorityDistribution()));
const overTime = asyncHandler(async (req, res) => res.json(await analyticsService.getOverTime(Number(req.query.days) || 30)));
const heatmap = asyncHandler(async (req, res) => res.json(await analyticsService.getHeatmapPoints(req.query)));

module.exports = { overview, byCategory, byDepartment, byStatus, byWard, priorityDistribution, overTime, heatmap };
