const Department = require('../models/Department');
const User = require('../models/User');

/**
 * Determines the responsible Department document for a given issue category
 * and (optionally) ward, by reading the configurable Department collection
 * rather than any hard-coded frontend/backend mapping.
 *
 * Preference order:
 *   1. An active department that lists the category AND explicitly serves this ward.
 *   2. An active department that lists the category and serves ALL wards (empty wards[]).
 *   3. The "General Civic Affairs Department" fallback, if present.
 *   4. null (caller must handle "no department configured").
 */
async function findDepartmentForCategory(category, ward) {
  const wardSpecific = await Department.findOne({
    active: true,
    categories: category,
    wards: ward,
  });
  if (wardSpecific) return wardSpecific;

  const generalForCategory = await Department.findOne({
    active: true,
    categories: category,
    $or: [{ wards: { $exists: true, $size: 0 } }, { wards: { $exists: false } }],
  });
  if (generalForCategory) return generalForCategory;

  const fallback = await Department.findOne({ active: true, name: /General Civic Affairs/i });
  return fallback || null;
}

/**
 * Picks a specific authority user within a department to assign the
 * complaint to. For the hackathon demo this uses a simple round-robin-free
 * "first active authority matching the ward, else first active authority in
 * the department" strategy. This is the seam where load-balancing /
 * on-call rotation logic can be added later.
 */
async function findAuthorityForDepartment(department, ward) {
  if (!department) return null;

  const wardMatch = await User.findOne({
    _id: { $in: department.authorityIds },
    role: 'authority',
    active: true,
    ward,
  });
  if (wardMatch) return wardMatch;

  const anyAuthority = await User.findOne({
    _id: { $in: department.authorityIds },
    role: 'authority',
    active: true,
  });
  return anyAuthority || null;
}

/**
 * Full routing pipeline: category + ward -> department -> authority.
 */
async function routeComplaint({ category, ward }) {
  const department = await findDepartmentForCategory(category, ward);
  const authority = await findAuthorityForDepartment(department, ward);
  return { department, authority };
}

module.exports = { findDepartmentForCategory, findAuthorityForDepartment, routeComplaint };
