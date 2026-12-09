// Central place for all enums / allowed values used across the app.
// Keep frontend selects and backend validation in sync with this file.

const ISSUE_CATEGORIES = [
  'Pothole',
  'Road Damage',
  'Garbage Dump',
  'Water Leakage',
  'Drainage Blockage',
  'Broken Streetlight',
  'Illegal Dumping',
  'Damaged Footpath',
  'Fallen Tree',
  'Traffic Signal Problem',
  'Open Manhole',
  'Other Civic Issue',
];

const SEVERITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const COMPLAINT_STATUSES = [
  'REPORTED',
  'AI_VERIFIED',
  'ASSIGNED',
  'ACCEPTED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

const USER_ROLES = ['citizen', 'authority', 'admin'];

const NOTIFICATION_TYPES = [
  'NEW_COMPLAINT',
  'ASSIGNED',
  'STATUS_UPDATE',
  'RESOLVED',
  'UPVOTE',
  'COMMENT',
  'AUTHORITY_MESSAGE',
];

// Default category -> department mapping used only to SEED the Department
// collection on first run. This is not hard-coded routing logic: actual
// routing always reads from the Department collection in MongoDB (see
// services/routingService.js), so admins can change it at runtime without
// touching code.
const DEFAULT_DEPARTMENT_SEED = [
  { name: 'Roads and Infrastructure Department', categories: ['Pothole', 'Road Damage', 'Damaged Footpath'] },
  { name: 'Municipal Sanitation Department', categories: ['Garbage Dump', 'Illegal Dumping'] },
  { name: 'Water Supply Department', categories: ['Water Leakage'] },
  { name: 'Drainage Department', categories: ['Drainage Blockage', 'Open Manhole'] },
  { name: 'Electrical / Street Lighting Department', categories: ['Broken Streetlight'] },
  { name: 'Parks and Tree Department', categories: ['Fallen Tree'] },
  { name: 'Traffic and Transport Department', categories: ['Traffic Signal Problem'] },
  { name: 'General Civic Affairs Department', categories: ['Other Civic Issue'] },
];

module.exports = {
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
  PRIORITY_LEVELS,
  COMPLAINT_STATUSES,
  USER_ROLES,
  NOTIFICATION_TYPES,
  DEFAULT_DEPARTMENT_SEED,
};
