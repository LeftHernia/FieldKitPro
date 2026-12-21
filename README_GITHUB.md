# FieldKit Pro v38 — Offline-First HVACR & Commercial Kitchen Field App

Optimized for **https://github.com/LeftHernia/FieldKitPro** and GitHub Pages hosting.
Package size is kept **under 24 MB** (both ZIP and every individual file).

## v38 hardening changes
- **Fixed auto-fill crash (`put0`):** v14 threw a `TypeError` on a removed `#f_name` element after filling fields, which blocked the scan summary and raw OCR transcript from showing. Fixed and guarded safely; manual **Site Location** (`#f_site`) is never overwritten.
- **Stronger offline dataplate acquisition:**
  - Caps high-res processing canvas (`<= 3200 px`) to prevent mobile browser crashes on large camera photos.
  - Revokes temporary `ObjectURL` handles after load/error to prevent memory leaks.
  - Automatic adaptive contrast enhancement with clear pass-by-pass progress status.
  - Cleaner GitHub Pages compatibility: ONNX Runtime (`PaddleOCR`) automatically runs single-threaded without needing custom COOP/COEP headers.
- **Polished auto-fill parser (`parsePlate` + `fix` + `finish`):**
  - Expanded manufacturing date formats (`DOM`, `PROD DATE`, `MFG DATE`, `MFD`, `YR/MO`, `YYYY-MM`, `MM/YYYY`).
  - Improved multi-voltage parsing (e.g., `208/230`, `208-230/460`, `380-415`, `400/230`).
  - Avoids duplicating `mfgDate` inside *Other Notes*.
  - Added **Re-fill from Other Notes** button so technicians can edit or paste raw OCR text and re-run auto-fill offline in one tap.
  - Always preserves the complete raw OCR transcript inside *Other Notes* for verification.
- **Reliable offline caching (`sw.js`):**
  - **Cache-first** for heavy static ML/OCR assets (`ocr/*`, icons) for instant offline startup and zero wasted cellular data.
  - **Network-first** for `index.html` so updates on GitHub Pages propagate automatically when online.
  - Live readiness check now reads `__offline-assets-status.json` **and** verifies every cached file.
- **GitHub 24 MB limit compliance:**
  - Removed the redundant `tess/` folder (~5.93 MB compressed / 10.52 MB uncompressed). PaddleOCR (`ocr/`) remains the primary, layout-aware offline engine with orientation detection, deskewing, tiled deep-scan, spatial key-value matching, and ZXing barcode/QR reading.
  - Added `.nojekyll` for clean GitHub Pages serving.

## v38 safety and data-integrity changes
- Electrical frequency is retained as read; 80 Hz is never silently converted to 60 Hz.
- MCA, RLA, FLA and LRA are stored and displayed separately; they are not merged into total current.
- Motor/heater kW values are not summed or inferred from equipment type. Only explicit plate values should populate ratings.
- Clearing the registration form also clears pending scan/photo state.
- Service-log add/delete operations roll back in memory when local storage cannot save.
- Backup export includes IndexedDB full-resolution nameplate photos. Import validates the payload and asks before replacing existing records/photos.
- Calculators validate required positive inputs, provide separate superheat/subcooling modes, and use the selected 50/60 Hz frequency for capacitor estimates.
- Manufacturer, country-of-origin and manufacturing-date entry boxes remain removed; printed metadata is retained in Other Notes.

## Deploy to GitHub Pages
1. Back up your existing equipment records first (**Tools → Backup → Export**).
2. Upload the **contents** of this ZIP (not the nested ZIP itself) to the root of `https://github.com/LeftHernia/FieldKitPro` (or push via Git).
3. In GitHub repo **Settings → Pages**, set Source to your default branch (e.g. `main`) and folder `/ (root)`.
4. Open the live GitHub Pages URL once **while online** so the Service Worker downloads and caches all offline OCR assets.
5. In the **Units** tab, tap **Check offline OCR readiness** to verify every file is cached.
6. Test in **Airplane Mode**: close/reopen the app, scan a nameplate, confirm fields auto-fill and raw text is kept in *Other Notes*, enter Site Location manually, and save.

## File Size Summary
Every file is well below GitHub's 25 MB web upload limit (largest file: `ocr/ort-wasm-simd-threaded.wasm`, ~14.2 MB uncompressed / ~3.8 MB compressed), and the complete ZIP archive is under 24 MB.
