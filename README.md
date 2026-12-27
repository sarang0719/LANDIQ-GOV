# LANDIQ GOV

Local workspace opens directly at http://127.0.0.1:4180 without a login prompt. Anonymous visitors share the local demo drafts. Officer review endpoints retain role checks.

Smart Deed Studio supports Tamil Unicode and English rich text, preliminary template insertion, explicit database saves, immutable version history and restoring an older version into the editor. Save after restoring to create a new version. Concurrent edits produce a conflict message.

Export PDF opens the browser print dialog. Choose Save as PDF. A4 print styles include the draft content. The browser provides Tamil font rendering.

## Run

Use Node 24, Java 21, Maven, PostgreSQL with PostGIS, and a dedicated Keycloak 26.8.4 runtime for officer access. Set KC_HOME and PG_BIN then run scripts/start-local.sh. This starts the local stack and applies the idempotent database schema. Existing installation can use .local/run.sh.

Run npm run build and npm test to validate the frontend and browser workflows. Drafts are preliminary and use synthetic records. Legal template review remains a separate requirement.

## Terrain sources and accuracy

The six survey numbers, owner labels, review flags and square boundaries are synthetic. The centres are manually chosen demo locations near the named villages. PostGIS constructs the parcels in UTM 44N, stores WGS84 polygons and returns GeoJSON. The browser projects the boundary and image into the same Web Mercator patch.

Imagery is Sentinel-2 cloudless by EOX IT Services GmbH, containing modified Copernicus Sentinel data 2020. Each offline JPEG is cropped from the 2020 mosaic. The imagery is licensed separately under CC BY-NC-SA 4.0. The cropped imagery uses that same license. [EOX Maps](https://maps.eox.at/) · [Sentinel-2 cloudless](https://s2maps.eu/) · [Imagery license](https://creativecommons.org/licenses/by-nc-sa/4.0/)

The sampled elevation grid comes from Mapzen Terrain Tiles on AWS. The renderer applies 2× vertical exaggeration for readability. Buildings and title boundaries require separate authorized sources. [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) · [Elevation credits and source licenses](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

The image patches and grids are bundled for offline rendering. To regenerate them, run `python3 scripts/collect-terrain.py` with Pillow, curl and internet access.

## Document reader and map

AI Document Reader accepts PDF, PNG and JPEG up to 10 MB. PDF.js reads embedded text, with Tesseract English and Tamil OCR for scanned pages. Maximum 10 pages and 20 megapixels per rendered image. OCR language models load over the internet on first use. Document content stays in the browser. Review extracted text before comparing labelled survey and owner fields with the synthetic registry. This comparison does not establish authenticity.

Land Search includes a Leaflet map with street/satellite controls and synthetic survey outlines. Licensed real survey layers require provider onboarding and credentials. 1acre's data licensing request is at https://1acre.in/buy-land/api-data. No 1acre credentials have been issued or connected.
