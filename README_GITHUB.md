# FieldKit Pro v38 — Offline-First HVACR & Commercial Kitchen Field App

FieldKit Pro is an offline-first Progressive Web App for HVACR, commercial refrigeration, and commercial kitchen equipment technicians.

## Current capabilities

- Equipment register with manual site-location entry and nameplate image capture/upload.
- Online Gemini-assisted nameplate reading and offline PaddleOCR reading after all OCR assets are cached.
- Equipment identity, electrical ratings, refrigeration data, water-pressure data, and Other Notes.
- Service log, service-report printing/copying, equipment sheets, and preventive-maintenance scheduling.
- Field calculators, AI prompt library, barcode/QR helper, Bluetooth device/printer support, and local data export.
- Local-first operation. Equipment records and service history remain on the device; there is no automatic cloud synchronization.

## v38 hardening changes

- Frequency is preserved exactly as read; 80 Hz is no longer silently rewritten to 60 Hz.
- MCA, RLA, FLA, and LRA are separate fields and remain separately labeled in OCR, saved records, cards, exports, audit reports, and printed equipment sheets.
- Generic operating current is not populated from MCA/RLA/FLA/LRA.
- Motor kW and heater kW are not added together to invent a total kW. Equipment type is not used to assume a missing motor/heater rating.
- Clearing the registration form also clears the pending scan image and OCR state, preventing a previous photo from being attached to a new unit.
- Service-log add/delete operations roll back in-memory changes when local storage cannot save.
- AI re-read/background review restores the previous record if saving fails.
- Manufacturer, country of origin, and manufacturing-date input boxes remain removed. Printed values are retained in Other Notes.
- Backup export includes full-resolution nameplate photos stored in IndexedDB. Import validates the payload and asks before replacing existing records and photos.
- Calculator inputs are validated; superheat and subcooling have separate modes; capacitor estimation supports 50 Hz and 60 Hz.
- Service worker cache and app diagnostics are aligned to v38. `.nojekyll` is included.

## Files

- `index.html` — active app entry point.
- `sw.js` — service worker and offline asset cache.
- `manifest.json` — PWA manifest.
- `ocr/` — PaddleOCR runtime, ONNX models, dictionary, and barcode helper.
- `privacy.html` and `terms.html` — policy and terms pages.
- `fieldkit_pro.html` — legacy alternate HTML file; `index.html` is the active PWA entry point.

## Install and offline test

1. Back up existing device records before updating.
2. Deploy the repository root to the intended GitHub Pages publishing source.
3. Open the published app online once and wait for the service worker to cache the OCR assets.
4. In Units, run **Check offline OCR readiness** and confirm all files are cached.
5. Test in airplane mode: reopen the app, scan a plate, review every extracted value, enter Site Location manually, and save a unit.
6. Close and reopen the app; confirm the unit and service history persist.
7. Export a backup and confirm the JSON contains both records and the full-resolution photos.

## Important verification limits

OCR and AI readings are assistive only. Always verify electrical, refrigerant, pressure, and safety ratings against the physical nameplate and OEM documentation before service work.

The app uses local device storage. Clearing browser/app data or changing devices can remove records unless a backup is kept. Offline OCR requires the first successful online cache download.

The custom domain and GitHub Pages publishing settings must be verified in repository Settings → Pages; the repository's CNAME and homepage metadata have historically pointed to different URLs. A source-code pass cannot confirm live DNS, Pages publishing, or Android camera/OCR behavior.
