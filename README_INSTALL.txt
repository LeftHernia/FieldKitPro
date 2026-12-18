# FieldKit Pro — offline web build

Open the app in a modern browser at the deployed web URL. For dependable offline use, open it once while online and wait for the offline OCR engine to cache.

## Offline nameplate workflow
- Scan or upload a JPG, PNG, or WebP dataplate photo.
- The app preprocesses the image locally and runs Tesseract OCR from the bundled local assets.
- It runs layout, sparse-text, and high-contrast passes; a 180-degree retry is added when OCR confidence is low.
- The raw OCR text is shown for review and stored with the equipment record.
- Field mapping is conservative: unlabeled decimal values are not treated as amperage; MCA, RLA, FLA, and LRA stay separate.
- OCR engine confidence is only a reading-quality signal. Verify every extracted value against the physical nameplate.
- Equipment save performs a localStorage read-back check and reports storage errors instead of silently failing.

## Offline package size
Current repository payload is approximately 11 MB based on the checked file sizes (well below the 24 MB ceiling). The two local Tesseract core builds are retained for browser compatibility. The exact deployed transfer size may differ slightly because hosting compression and headers are not part of repository file sizes.

## Cache behavior
The service worker precaches the app shell and all local OCR files, serves cached local assets first, and uses the cached app shell when offline navigation fails. External AI links still require internet.
