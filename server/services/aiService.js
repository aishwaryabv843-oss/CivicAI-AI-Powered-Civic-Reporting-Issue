const fs = require('fs');
const { ISSUE_CATEGORIES, SEVERITY_LEVELS, PRIORITY_LEVELS } = require('../config/constants');

let GoogleGenerativeAI;
try {
  // Lazily required so the app can still boot if the package isn't installed
  // in a stripped-down demo environment.
  ({ GoogleGenerativeAI } = require('@google/generative-ai'));
} catch (e) {
  GoogleGenerativeAI = null;
}

const SYSTEM_PROMPT = `You are a civic issue image analysis system used by a government complaint routing platform.

Analyze the attached photograph of a public/civic space and:
1. Identify visible civic infrastructure problems only. Do not invent anything not visible in the image.
2. Choose exactly ONE primary category from this fixed list: ${ISSUE_CATEGORIES.join(', ')}.
3. Write a short, factual description of ONLY what is visible in the image.
4. Estimate severity based on visible impact, choosing exactly one of: ${SEVERITY_LEVELS.join(', ')}.
5. Estimate urgency/priority, choosing exactly one of: ${PRIORITY_LEVELS.join(', ')}.
6. Provide a confidence score between 0 and 1 for your category choice.
7. Provide a short one-sentence reason explaining the severity/priority you assigned.
8. Suggest the responsible civic department in plain words (e.g. "Roads and Infrastructure Department").

Consider only what is visible: size of the problem, extent of damage, public safety risk,
obstruction of pedestrians/traffic, environmental impact, and potential danger.

Respond with ONLY raw JSON, no markdown code fences, no commentary, matching exactly this shape:
{
  "category": "<one of the allowed categories>",
  "description": "<short factual description>",
  "severity": "<LOW|MEDIUM|HIGH|CRITICAL>",
  "priority": "<LOW|MEDIUM|HIGH|URGENT>",
  "confidence": <number between 0 and 1>,
  "department": "<suggested department name>",
  "reason": "<one sentence reason>"
}`;

/**
 * Calls Google Gemini's vision-capable model with the uploaded image and
 * returns the raw parsed JSON (NOT yet validated - see validateAndNormalize).
 */
async function callGemini({ imagePath, mimeType }) {
  if (!GoogleGenerativeAI) {
    throw new Error('GEMINI_SDK_NOT_INSTALLED');
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-1.5-flash' });

  const imageBuffer = fs.readFileSync(imagePath);
  const imagePart = {
    inlineData: {
      data: imageBuffer.toString('base64'),
      mimeType: mimeType || 'image/jpeg',
    },
  };

  const result = await model.generateContent([SYSTEM_PROMPT, imagePart]);
  const text = result.response.text();

  const cleaned = text.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Deterministic, filename/heuristic-based fallback analyzer used only when
 * GEMINI_API_KEY is not configured, so the full pipeline can still be
 * demonstrated end to end without a paid API key. This is clearly flagged
 * to the client as aiSource: "mock" and should NEVER be presented as a
 * real AI verdict.
 */
function mockAnalyze({ originalName = '' }) {
  const name = originalName.toLowerCase();
  const guesses = [
    { keys: ['pothole', 'hole', 'road'], category: 'Pothole', severity: 'HIGH', priority: 'HIGH', department: 'Roads and Infrastructure Department' },
    { keys: ['garbage', 'trash', 'waste', 'dump'], category: 'Garbage Dump', severity: 'MEDIUM', priority: 'MEDIUM', department: 'Municipal Sanitation Department' },
    { keys: ['water', 'leak', 'pipe'], category: 'Water Leakage', severity: 'MEDIUM', priority: 'HIGH', department: 'Water Supply Department' },
    { keys: ['drain'], category: 'Drainage Blockage', severity: 'MEDIUM', priority: 'MEDIUM', department: 'Drainage Department' },
    { keys: ['light', 'lamp', 'streetlight'], category: 'Broken Streetlight', severity: 'LOW', priority: 'MEDIUM', department: 'Electrical / Street Lighting Department' },
    { keys: ['tree', 'fallen'], category: 'Fallen Tree', severity: 'HIGH', priority: 'HIGH', department: 'Parks and Tree Department' },
    { keys: ['signal', 'traffic'], category: 'Traffic Signal Problem', severity: 'HIGH', priority: 'URGENT', department: 'Traffic and Transport Department' },
    { keys: ['manhole'], category: 'Open Manhole', severity: 'CRITICAL', priority: 'URGENT', department: 'Drainage Department' },
    { keys: ['footpath', 'pavement', 'sidewalk'], category: 'Damaged Footpath', severity: 'LOW', priority: 'LOW', department: 'Roads and Infrastructure Department' },
  ];

  const match = guesses.find((g) => g.keys.some((k) => name.includes(k)));
  const chosen = match || { category: 'Other Civic Issue', severity: 'MEDIUM', priority: 'MEDIUM', department: 'General Civic Affairs Department' };

  return {
    category: chosen.category,
    description: `A ${chosen.category.toLowerCase()} was detected in the uploaded image (demo heuristic analysis - no Gemini API key configured).`,
    severity: chosen.severity,
    priority: chosen.priority,
    confidence: match ? 0.55 : 0.35,
    department: chosen.department,
    reason: 'Estimated using a local demo heuristic because GEMINI_API_KEY is not configured. Configure it in .env for real AI-based image analysis.',
  };
}

/**
 * Validates and normalizes an AI (or mock) response against the app's
 * allowed enums. NEVER trust raw AI output - this function is the single
 * gate everything must pass through before being stored or shown.
 */
function validateAndNormalize(raw) {
  const errors = [];

  let category = typeof raw.category === 'string' ? raw.category.trim() : '';
  if (!ISSUE_CATEGORIES.includes(category)) {
    errors.push(`Invalid category "${category}", defaulting to "Other Civic Issue"`);
    category = 'Other Civic Issue';
  }

  let severity = typeof raw.severity === 'string' ? raw.severity.trim().toUpperCase() : '';
  if (!SEVERITY_LEVELS.includes(severity)) {
    errors.push(`Invalid severity "${severity}", defaulting to "MEDIUM"`);
    severity = 'MEDIUM';
  }

  let priority = typeof raw.priority === 'string' ? raw.priority.trim().toUpperCase() : '';
  if (!PRIORITY_LEVELS.includes(priority)) {
    errors.push(`Invalid priority "${priority}", defaulting to "MEDIUM"`);
    priority = 'MEDIUM';
  }

  let confidence = Number(raw.confidence);
  if (Number.isNaN(confidence) || confidence < 0 || confidence > 1) {
    errors.push(`Invalid confidence "${raw.confidence}", defaulting to 0.4`);
    confidence = 0.4;
  }

  const description = typeof raw.description === 'string' && raw.description.trim()
    ? raw.description.trim().slice(0, 500)
    : 'No description provided by AI.';

  const department = typeof raw.department === 'string' && raw.department.trim()
    ? raw.department.trim()
    : 'General Civic Affairs Department';

  const reason = typeof raw.reason === 'string' && raw.reason.trim()
    ? raw.reason.trim().slice(0, 300)
    : 'No reason provided.';

  return {
    category,
    description,
    severity,
    priority,
    confidence,
    department,
    reason,
    validationWarnings: errors,
  };
}

/**
 * Main entry point used by controllers. Tries Gemini first; falls back to
 * the local heuristic mock if Gemini is not configured or the call fails,
 * so the demo never hard-crashes on a missing API key.
 */
async function analyzeImage({ imagePath, mimeType, originalName }) {
  let raw;
  let aiSource = 'gemini';

  try {
    raw = await callGemini({ imagePath, mimeType });
  } catch (err) {
    console.warn(`[aiService] Falling back to mock analysis: ${err.message}`);
    aiSource = 'mock';
    raw = mockAnalyze({ originalName });
  }

  const normalized = validateAndNormalize(raw);
  return { ...normalized, aiSource };
}

module.exports = { analyzeImage, validateAndNormalize, mockAnalyze };
