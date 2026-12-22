# FieldKit Pro v46 — Offline-First HVACR, Refrigeration, Kitchen & Laundry Field Toolkit

FieldKit Pro is an offline-first Progressive Web App for HVACR, refrigeration, commercial kitchen, industrial food-production and laundry maintenance technicians.

## Current app functions

- Equipment register with manual asset identity, nameplate photo capture/upload and technician-reviewed values.
- PaddleOCR-based local nameplate recognition; parser safety rules prevent arbitrary tokens, capacity values and component-current values from being guessed into unrelated fields.
- Verbatim raw OCR transcript retained separately from normalized/extracted notes.
- PNG/JPEG support plus HEIC/HEIF decoding through native browser support or the pinned libheif-js 1.23.7 decoder. The app verifies the decoder API and exact version before reporting runtime readiness.
- Offline HEIC support requires the decoder to be cached. JPEG/PNG offline OCR does not depend on that optional codec.
- HVAC Audit: 20 equipment families with generic equipment-specific PM tasks, evidence and local audit records.
- Refrigeration, kitchen and laundry Equipment Audit: 29 equipment families across eight groups, including industrial food-production lines.
- Service log, PM scheduler, calculators, printing, local backup and restore.
- Backup v46 preserves HVAC and Equipment Audit collections, unknown future database collections, report queue metadata and IndexedDB photo attachments; imported identifiers and image data are validated before use.
- Queued report images are stored in IndexedDB rather than localStorage; report sync supports duplicate guards, in-flight locks, retry and 204 acknowledgements.
- Local-first data storage. Equipment, service and audit records remain on the device unless the user explicitly uses a configured cloud feature.

## Offline cache and upgrade behavior

- The v45 feature release intentionally retains the existing fieldkit-pro-v41-offline-ocr cache namespace so prepared OCR model files are not unnecessarily downloaded again.
- New core-shell modules are cached during service-worker installation.
- The universal nameplate interpreter refreshes online and falls back to the last cached copy offline.
- The optional HEIC decoder is downloaded from the pinned libheif-js@1.23.7 CDN source when prepared or first needed online, then cached under the same-origin OCR path.
- Offline preparation reuses already cached OCR models and reports the remaining missing assets. Do not clear site data or uninstall the PWA to resolve ordinary update issues.

## Cloud and AI status

Cloud reporting is not production-connected. The Supabase report intake, RLS, private storage and report-analysis worker remain an unmerged draft in PR #12. Do not assume a Supabase project, Edge Function, database webhook, secrets or production auth are deployed.

The current optional manual Gemini BYOK flow is still browser-side and stores the supplied key in local browser storage. This does not meet the approved target architecture of server-side-only Gemini access. Treat secure AI proxy migration, server-side rate limiting and production privacy/retention controls as release blockers before commercial deployment. Never commit API keys or service-role credentials.

## Files

- index.html — active PWA entry point.
- sw.js — offline cache and service-worker routes.
- manifest.json — PWA manifest.
- ocr/ — OCR runtime, models, dictionary and image helpers.
- hvac-audit.js — HVAC equipment audit module.
- equipment-audit.js — refrigeration, foodservice and laundry audit module.
- third-party-notices.html and licenses/ — third-party notices and libheif-js license.
- docs/ — audit scope, safety boundaries and source-reference indexes.
- privacy.html, terms.html — draft legal pages; publisher identity, jurisdiction, retention and legal review remain incomplete.
- fieldkit_pro.html — legacy alternate HTML; index.html is the active PWA entry point.

## Validation

GitHub Actions runs the universal nameplate, parser provenance, HEIC conversion and decoder runtime API validation, HVAC Audit, Equipment Audit, backup migration/import-safety, service-worker lifecycle, parser refresh and cache-preservation tests. You can run the tests locally with Node.js 20:

    node tests/universal-nameplate.test.js
    node tests/fieldkit-v43-parser.test.js
    node tests/heic-image.test.js
    node tests/heic-runtime.test.js
    node tests/hvac-audit.test.js
    node tests/equipment-audit.test.js
    node tests/backup-migration.test.js
    node tests/backup-import-safety.test.js
    node tests/report-queue.test.js
    node tests/offline-cache.test.js
    node tests/offline-cache-preservation.test.js
    node --check ocr/heic-image.js
    node --check hvac-audit.js
    node --check equipment-audit.js
    node --check sw.js

Automated tests and mock fixtures do not prove OEM compliance, actual recognition accuracy, browser/device compatibility, safe live equipment operation, penetration-test results, cloud deployment or legal compliance.

## Android / installed-PWA field validation

1. Export a backup before an app update.
2. Open the installed app while online and allow the service worker to update.
3. Check offline OCR readiness. If only the HEIC decoder is missing, JPEG/PNG OCR may still be ready.
4. Run Prepare offline OCR files while connected; already cached OCR models should be reused.
5. Test JPEG, PNG and a real HEIC/HEIF camera photo; verify orientation and actual plate text.
6. Test airplane mode after preparation.
7. Save an equipment record and both audit types; close/reopen and verify persistence.
8. Export and restore a backup containing units, service calls, HVAC audits, Equipment Audits and nameplate photos.
9. Report failures with exact device/browser, file format, online/offline state, error text and non-sensitive test data.

## Safety and privacy boundaries

OCR and AI values are assistive only. Verify critical electrical, refrigerant, pressure, gas, steam, chemical, sanitation and process values against the physical nameplate, exact OEM documentation and approved site procedures. Generic audit checklists are not OEM-issued or OEM-approved. Qualified human review is mandatory. Do not submit site-sensitive information or equipment photos unless authorised.


## Isolated integration validation

The combined HEIC runtime and nameplate normalization branch is validated through the `fix/**` regression workflow path. This branch is not a production deployment.
