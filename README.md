# LANDIQ GOV

Local citizen workspace for exploring six fictional Tamil Nadu parcel records.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the loopback address printed by Vite. The workspace loads its icons, fonts and geometry locally. Drag a parcel in the digital twin to rotate it. Select the plan view to inspect the same illustrative boundary from above.

## Available workflows

- Search by survey, village or district and open a land identity profile.
- Rotate a Three.js parcel model, zoom and toggle its boundary.
- Edit a preliminary deed in Tiptap using English or Tamil Unicode. Drafts and watched parcels persist in this browser's local storage.
- Inspect sample boundary review flags, export a text parcel report and calculate an estimate with a user-entered sample rate.
- Read a sample ownership history for a selected parcel, check an approval reference against sample approvals, follow sample registration applications and review sample audit entries.
- Check a sample document reference and browse a read-only sample document register. Nothing is uploaded or encrypted in this workspace.
- See fixed rule checks over the sample records (boundary review, approval status, document verification, application stage). These are labelled as rules, not fraud detection.
- Review read-only sample user accounts and security events, both clearly labelled as illustrative, and save a parcel boundary preference in this browser under Settings.

Angular and TypeScript power the UI, with Tailwind CSS, Angular Material and GSAP. The full service menu follows the intended platform structure. The remaining services open a status page until their backend milestones are built.

## District lookup proxy

`GET /api/districts?lgd_code=<code>` calls the TNGIS district list through a server-side proxy in `vite.config.ts`. It runs under `npm run dev` and `npm run preview`. Set `TNGIS_APP_NAME` in the server environment to the app name issued through the authorized integration process. Without it the endpoint returns `503 not-configured`. The variable must not use the `VITE_` prefix, so it stays out of the browser bundle.

## Verification

```sh
npm run build
npm test
```

Playwright uses installed Google Chrome. For bundled Chromium, run `npx playwright install chromium` and `PW_CHANNEL=chromium npm test`. The suite starts a loopback server on port 4187.

## Development scope

This iteration establishes the local interface and parcel workflow. Its fixed fixtures, illustrative 3D geometry, sample review labels and editable draft text support demonstration only. Use fictional information in the editor. Local storage is device-specific and accessible to other users of the same browser profile.

The next service milestone covers Keycloak MFA, server-enforced roles and a Spring Boot parcel API backed by PostgreSQL/PostGIS. Later milestones cover Cesium georeferencing, FastAPI document processing, approval workflows, Wazuh monitoring and container deployment. Government APIs, survey data and certification require an authorized integration process.
