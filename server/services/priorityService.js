const { PRIORITY_LEVELS } = require('../config/constants');

// Categories that carry inherent public-safety risk regardless of AI confidence.
const HIGH_RISK_CATEGORIES = new Set(['Open Manhole', 'Traffic Signal Problem', 'Fallen Tree']);

const LEVEL_SCORE = { LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 };
const SCORE_LEVEL = { 1: 'LOW', 2: 'MEDIUM', 3: 'HIGH', 4: 'URGENT' };

const SEVERITY_TO_PRIORITY_SCORE = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };

function clampScore(score) {
  return Math.max(1, Math.min(4, Math.round(score)));
}

/**
 * Computes the FINAL, explainable priority for a complaint.
 *
 * Inputs:
 *  - aiSeverity / aiPriority / aiConfidence: from the (validated) AI analysis
 *  - category: issue category
 *  - upvotes: current community upvote count
 *  - nearbySimilarCount: number of similar unresolved complaints nearby
 *
 * Community upvotes can only ever nudge priority up by at most one level,
 * and never override a safety-driven CRITICAL/URGENT rating - i.e. popularity
 * cannot suppress a genuinely dangerous issue, and it cannot alone escalate
 * a low-risk issue past HIGH.
 */
function computePriority({
  aiSeverity = 'MEDIUM',
  aiPriority = 'MEDIUM',
  aiConfidence = 0.5,
  category = 'Other Civic Issue',
  upvotes = 0,
  nearbySimilarCount = 0,
}) {
  const reasons = [];

  // 1. Base score from AI severity + AI priority (averaged, weighted toward severity
  //    since severity reflects visible danger while priority reflects urgency framing).
  const severityScore = SEVERITY_TO_PRIORITY_SCORE[aiSeverity] ?? 2;
  const aiPriorityScore = LEVEL_SCORE[aiPriority] ?? 2;
  let score = severityScore * 0.6 + aiPriorityScore * 0.4;
  reasons.push(`AI assessed severity ${aiSeverity} and priority ${aiPriority}`);

  // 2. Low AI confidence pulls the score slightly toward MEDIUM (regression to caution),
  //    since we should neither over-trust nor ignore a low-confidence detection.
  if (aiConfidence < 0.5) {
    score = (score + 2) / 2;
    reasons.push(`low AI confidence (${Math.round(aiConfidence * 100)}%) moderated the score`);
  }

  // 3. Inherently high-risk categories get a safety floor of HIGH (3), regardless
  //    of what the AI said, because obstruction/danger is structural to the category.
  if (HIGH_RISK_CATEGORIES.has(category) && score < 3) {
    score = 3;
    reasons.push(`${category} carries inherent public-safety risk`);
  }

  // 4. Community demand: every 5 upvotes can push the score up by at most +1 total,
  //    and never past URGENT, and never as the sole driver of a CRITICAL-only jump.
  if (upvotes >= 5) {
    const bump = Math.min(1, Math.floor(upvotes / 5) * 0.34);
    score += bump;
    reasons.push(`${upvotes} community upvotes added modest urgency`);
  }

  // 5. Multiple similar nearby unresolved complaints suggest a systemic issue.
  if (nearbySimilarCount >= 3) {
    score += 0.5;
    reasons.push(`${nearbySimilarCount} similar nearby unresolved complaints suggest a wider problem`);
  }

  const finalScore = clampScore(score);
  const priority = SCORE_LEVEL[finalScore];

  return {
    priority,
    priorityReason: reasons.join('; ') + '.',
  };
}

module.exports = { computePriority, PRIORITY_LEVELS_REF: PRIORITY_LEVELS };
