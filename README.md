# LANDIQ GOV

A loopback-only parcel workspace with Keycloak MFA, a Spring Boot session and a PostgreSQL/PostGIS registry. Angular renders six synthetic land records over village-area satellite imagery.

## Local installation

Use Java 21, Maven 3.9, Node 24, Python 3, Chrome and PostgreSQL with the PostGIS extension available. Unpack a dedicated [Keycloak 26.8.4 distribution](https://github.com/keycloak/keycloak/releases/tag/26.8.4) into a writable directory. The launcher imports a realm into that distribution and uses its development database. The PostgreSQL cluster is created separately in this checkout.

```sh
npm ci
export KC_HOME=/absolute/path/to/keycloak-26.8.4
export PG_BIN=/absolute/path/to/postgresql/bin
./scripts/start-local.sh
```

Open [the workspace](http://127.0.0.1:4180/). The launcher binds PostgreSQL to port 55437, Keycloak to 8181 and Spring to 4180, all on loopback. Run it again to reuse existing records, passwords and OTP enrollments. Set `MVN` to select another Maven executable.

Use the local account `citizen` or `officer`. To retrieve just that account's password, run the following locally. Replace the final argument with `officer` for the review workspace.

```sh
python3 -c 'import json,sys;print(json.load(open(".local/credentials.json"))[sys.argv[1]])' citizen
```

On first sign-in, scan the Keycloak QR code using an authenticator and enter the six-digit code. Subsequent sign-ins require the password and authenticator. Open Land Search and try `125/2A` or `Melur`.

## Workflows

Both roles can search by survey, village or district, open a parcel, rotate or zoom its satellite terrain, switch to the plan view, save a draft or watch a parcel. Drafts and watch lists persist per identity in the local browser. The calculator uses an editable sample rate. Reports describe synthetic records.

Officers can open the flagged parcel queue. Spring checks the officer role before serving the queue. The signed-in identity comes from the OIDC authorization-code flow. The confidential client and tokens stay on the server. Logout uses a CSRF-protected POST and ends the Keycloak session. The DB application role can read the parcel table. Bootstrap credentials, OTP test keys and browser sessions are confined to the ignored local state directory.

## Terrain sources and accuracy

The six survey numbers, owner labels, review flags and square boundaries are synthetic. The centres are manually chosen demo locations near the named villages. PostGIS constructs the parcels in UTM 44N, stores WGS84 polygons and returns GeoJSON. The browser projects the boundary and image into the same Web Mercator patch.

Imagery is Sentinel-2 cloudless by EOX IT Services GmbH, containing modified Copernicus Sentinel data 2020. Each offline JPEG is cropped from the 2020 mosaic. The imagery is licensed separately under CC BY-NC-SA 4.0. The cropped imagery uses that same license. [EOX Maps](https://maps.eox.at/) · [Sentinel-2 cloudless](https://s2maps.eu/) · [Imagery license](https://creativecommons.org/licenses/by-nc-sa/4.0/)

The sampled elevation grid comes from Mapzen Terrain Tiles on AWS. The renderer applies 2× vertical exaggeration for readability. Buildings and title boundaries require separate authorized sources. [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) · [Elevation credits and source licenses](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

The image patches and grids are bundled for offline rendering. To regenerate them, run `python3 scripts/collect-terrain.py` with Pillow, curl and internet access.

## Verification

With the local stack running, run `npm test`. Playwright drives the real Keycloak login and MFA enrollment using dedicated test identities and calls the live Spring/PostGIS endpoints. The tests cover role boundaries, search, officer review, maps, persistence, export, mobile navigation, keyboard access, WebGL fallback and logout. Use `PW_CHANNEL=chromium` with a Playwright-managed Chromium installation if needed.

For local development, restart Spring after backend changes. After frontend edits, run `npm run build` and refresh the workspace. Spring serves the latest files from dist. HTTP and Keycloak development mode are for the local prototype. Official searches, legal verification, approvals and government data connections are future integrations.
