const fs = require('fs');
const path = require('path');
const turf = require('@turf/turf');

// Node 18+ has global fetch; fall back to node-fetch for older runtimes.
const fetchFn = typeof fetch === 'function' ? fetch : require('node-fetch');

const BOUNDARY_FILE = process.env.WARD_BOUNDARY_FILE
  || path.join(__dirname, '..', 'data', 'boundaries', 'bengaluru-wards-demo.geojson');

let cachedBoundaries = null;

function loadBoundaries() {
  if (cachedBoundaries) return cachedBoundaries;
  try {
    const raw = fs.readFileSync(BOUNDARY_FILE, 'utf-8');
    cachedBoundaries = JSON.parse(raw);
  } catch (err) {
    console.warn(`[locationService] Could not load boundary file at ${BOUNDARY_FILE}: ${err.message}`);
    cachedBoundaries = { type: 'FeatureCollection', features: [] };
  }
  return cachedBoundaries;
}

/**
 * Uses OpenStreetMap Nominatim to reverse-geocode a lat/lng into a human
 * readable address and city. This service is intentionally isolated behind
 * this function so it can be swapped for Google Maps / Mapbox / a paid
 * provider later without touching any controller code.
 */
async function reverseGeocode(latitude, longitude) {
  const url = process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org/reverse';
  const query = `${url}?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`;

  try {
    const res = await fetchFn(query, {
      headers: { 'User-Agent': 'CivicAI-Hackathon-App/1.0 (educational demo)' },
    });
    if (!res.ok) throw new Error(`Nominatim responded ${res.status}`);
    const data = await res.json();
    const addr = data.address || {};
    return {
      address: data.display_name || 'Address unavailable',
      city: addr.city || addr.town || addr.village || addr.county || 'Unknown city',
      raw: addr,
    };
  } catch (err) {
    console.warn(`[locationService] Reverse geocoding failed: ${err.message}`);
    return {
      address: 'Unable to resolve address automatically',
      city: 'Unknown',
      raw: null,
      error: err.message,
    };
  }
}

/**
 * Finds which ward/constituency polygon (if any) contains the given point,
 * using turf's point-in-polygon geospatial method against whatever GeoJSON
 * boundary file is currently loaded (demo or official - see data/boundaries).
 */
function identifyBoundary(latitude, longitude) {
  const boundaries = loadBoundaries();
  const point = turf.point([longitude, latitude]);

  for (const feature of boundaries.features || []) {
    try {
      if (turf.booleanPointInPolygon(point, feature)) {
        return {
          ward: feature.properties?.ward || 'Unassigned',
          constituency: feature.properties?.constituency || 'Unassigned',
          source: feature.properties?.source === 'official' ? 'official' : 'demo',
        };
      }
    } catch (e) {
      // Skip malformed features rather than crashing the whole lookup.
      continue;
    }
  }

  return { ward: 'Unassigned', constituency: 'Unassigned', source: 'unresolved' };
}

function identifyWard(latitude, longitude) {
  return identifyBoundary(latitude, longitude).ward;
}

function identifyConstituency(latitude, longitude) {
  return identifyBoundary(latitude, longitude).constituency;
}

/**
 * One-shot helper combining reverse geocoding + boundary resolution,
 * used by the /api/location/identify-area endpoint and the complaint
 * creation pipeline.
 */
async function identifyArea(latitude, longitude) {
  const [geocode, boundary] = await Promise.all([
    reverseGeocode(latitude, longitude),
    Promise.resolve(identifyBoundary(latitude, longitude)),
  ]);

  return {
    latitude,
    longitude,
    address: geocode.address,
    city: geocode.city,
    ward: boundary.ward,
    constituency: boundary.constituency,
    boundarySource: boundary.source,
  };
}

module.exports = {
  reverseGeocode,
  identifyWard,
  identifyConstituency,
  identifyBoundary,
  identifyArea,
};
