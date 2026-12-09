# Ward / Constituency Boundary Data

This folder holds GeoJSON `FeatureCollection` files used by
`services/locationService.js` to determine which ward and constituency a
GPS coordinate falls inside, using point-in-polygon geospatial logic.

## Files

- `bengaluru-wards-demo.geojson` — **DEMO DATA ONLY**. A small, clearly
  fictional set of ward polygons roughly covering central Bengaluru,
  included only so the hackathon demo has something to resolve GPS
  coordinates against. These are NOT official BBMP ward boundaries and
  must not be presented to end users as authoritative.

## Replacing with official data

To use real ward/constituency boundaries:

1. Obtain official ward boundary GeoJSON from your city/state open-data
   portal (e.g. BBMP GIS data, Survey of India, or a state Election
   Commission constituency shapefile converted to GeoJSON).
2. Each Feature's `properties` must include at least:
   - `ward` (string) — ward name or number
   - `constituency` (string) — constituency name
   - `source` (string) — set to `"official"` so the app can distinguish
     it from demo data in `boundarySource` on each complaint.
3. Drop the file in this folder and point `WARD_BOUNDARY_FILE` in `.env`
   at it (see `.env.example`).
4. Restart the server. No code changes are required — `locationService.js`
   loads whichever file is configured and runs the same point-in-polygon
   logic against it.

The app will only ever label a resolved ward/constituency as `"official"`
when the matched polygon's `source` property says so; otherwise it is
labeled `"demo"` so nobody can mistake placeholder data for real
government boundaries.
