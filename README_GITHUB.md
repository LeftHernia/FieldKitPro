# FieldKit Pro v39 — Offline-First HVACR & Commercial Kitchen Field App

FieldKit Pro is an offline-first Progressive Web App for HVACR, commercial refrigeration and commercial kitchen equipment technicians.

## Current app functions
- Equipment register with manual site location, nameplate image capture and upload.
- Online AI-assisted and offline PaddleOCR nameplate reading (accuracy must be verified).
- One Total Current / nameplate current-ratings box. Detected MCA, RLA, FLA and LRA are retained as labelled lines inside that same box; separate current-rating input boxes are removed.
- Other Notes groups remaining plate text by identification/origin, electrical/protection, refrigeration, pressure/temperature/capacity, certification/warnings and other printed data.
- Service log, PM scheduler, calculators, equipment reports, printing and local backup.
- Local-first data storage. Equipment records and service history remain on device unless the user chooses cloud reporting.

## v39 cloud report work
- Send Report builds a complete equipment-interface payload including all form values, OCR status/raw text and the attached nameplate image when present.
- User must confirm the upload notice before sending.
- Reports queue locally when cloud credentials are unavailable or the device is offline.
- Supabase Auth sign-in, private report intake Edge Function, database migration and private nameplate image bucket are included as a backend scaffold.
- Optional Gemini analysis worker creates advisory findings and recommended checks/corrective actions. It requires explicit server-side configuration and a Database Webhook.
- AI output is marked for human review. It must not autonomously operate equipment, approve hazardous work or mark a repair completed.

## Not yet production-connected
Cloud reporting is not live until a Supabase project is created, the SQL migration is applied, both Edge Functions are deployed, the exact production origin is configured, secrets are stored server-side, and a signed-in test account successfully submits a report. The analysis worker also requires a Gemini API key/model and Database Webhook. No credentials or service-role keys belong in this repository or PWA.

## Files
- `index.html` — active PWA.
- `sw.js` — offline cache.
- `manifest.json` — PWA manifest.
- `ocr/` — OCR runtime, models, dictionary and helper assets.
- `supabase/` — migrations, report intake, optional AI worker and setup notes.
- `privacy.html`, `terms.html` — draft legal pages; complete publisher identity, jurisdiction, retention and legal review before launch.
- `LEGAL_AND_IP_REVIEW.md` — preliminary risk review.
- `fieldkit_pro.html` — legacy alternate HTML; `index.html` is the active PWA entry point.

## Validation
Run `node tests/fieldkit-v39.test.js`. GitHub Actions also runs static checks and packages a complete offline ZIP on branch updates. These checks do not replace Android/iOS device tests, OCR accuracy trials, penetration testing or legal review.

## Install and offline test
1. Export a backup before updating.
2. Deploy only after review and confirm GitHub Pages publishing settings and custom-domain DNS.
3. Open the PWA online and wait for OCR assets to cache.
4. Run offline OCR readiness, then test in airplane mode.
5. Save a unit, close/reopen the app and confirm records persist.
6. Test cloud report submission with two accounts; verify account isolation and image access.
7. Export/restore a backup and test with full-resolution photos.

## Important safety and privacy limits
OCR and AI values are assistive only. Verify all critical ratings against the physical nameplate and OEM documentation. Reports may contain site details, serial numbers and equipment photos; submit only when authorised. AI recommendations require qualified human review.
