// Pure unit tests — no MongoDB required
const asyncHandler = require('../utils/asyncHandler');

describe('asyncHandler', () => {
  it('should call next with error on rejection', async () => {
    const err = new Error('test error');
    const handler = asyncHandler(async () => { throw err; });
    const next = jest.fn();
    await handler({}, {}, next);
    expect(next).toHaveBeenCalledWith(err);
  });

  it('should call the wrapped function with req res next', async () => {
    const fn = jest.fn().mockResolvedValue('ok');
    const handler = asyncHandler(fn);
    const req = {}, res = {}, next = jest.fn();
    await handler(req, res, next);
    expect(fn).toHaveBeenCalledWith(req, res, next);
    expect(next).not.toHaveBeenCalled();
  });
});

// generateComplaintId unit test (pure — no DB needed since it doesn't query)
describe('generateComplaintId', () => {
  it('should return a string matching CIV-YYYY-* pattern', async () => {
    // Mock the Complaint model so require succeeds without a live DB
    jest.mock('../models/Complaint', () => ({}));
    const generateComplaintId = require('../utils/generateComplaintId');
    const id = await generateComplaintId();
    expect(typeof id).toBe('string');
    expect(id).toMatch(/^CIV-\d{4}-[A-Z0-9]+$/);
  });
});

// Priority service unit tests
const { computePriority } = require('../services/priorityService');

describe('computePriority', () => {
  it('should return a valid priority level', () => {
    const { priority } = computePriority({ aiSeverity: 'HIGH', aiPriority: 'HIGH', aiConfidence: 0.9, upvotes: 5, nearbySimilarCount: 2 });
    expect(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).toContain(priority);
  });

  it('should return URGENT for high severity + many upvotes + many nearby', () => {
    const { priority } = computePriority({ aiSeverity: 'CRITICAL', aiPriority: 'URGENT', aiConfidence: 0.95, upvotes: 20, nearbySimilarCount: 5 });
    expect(priority).toBe('URGENT');
  });

  it('should moderate score when AI confidence is low', () => {
    const { priority: lowConf } = computePriority({ aiSeverity: 'HIGH', aiPriority: 'HIGH', aiConfidence: 0.3, upvotes: 0, nearbySimilarCount: 0 });
    const { priority: highConf } = computePriority({ aiSeverity: 'HIGH', aiPriority: 'HIGH', aiConfidence: 0.95, upvotes: 0, nearbySimilarCount: 0 });
    // Low confidence should give <= high-confidence priority
    const levels = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
    expect(levels.indexOf(lowConf)).toBeLessThanOrEqual(levels.indexOf(highConf));
  });

  it('should enforce safety floor for high-risk categories', () => {
    const { priority } = computePriority({ aiSeverity: 'LOW', aiPriority: 'LOW', aiConfidence: 0.9, category: 'Open Manhole', upvotes: 0, nearbySimilarCount: 0 });
    const levels = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
    expect(levels.indexOf(priority)).toBeGreaterThanOrEqual(levels.indexOf('HIGH'));
  });

  it('should include priorityReason string', () => {
    const { priorityReason } = computePriority({ aiSeverity: 'MEDIUM', aiPriority: 'MEDIUM', aiConfidence: 0.7, upvotes: 0, nearbySimilarCount: 0 });
    expect(typeof priorityReason).toBe('string');
    expect(priorityReason.length).toBeGreaterThan(0);
  });
});
