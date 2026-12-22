# Samsung Installed-PWA Validation — HEIC/HEIF and Scan Safety

**Target:** FieldKit Pro preview built from PR #35 (PR #34 integration base plus scan-failure preservation).  
**Purpose:** Verify real-device behavior that automated CI cannot prove. This checklist is a test record, not a declaration that the release is field-ready.

## Before testing — protect existing records

1. Open the intended preview URL and confirm the FieldKit Pro screen loads.
2. Record the browser (Samsung Internet or Chrome), Android version, device model, app origin/URL, and visible app/build version if shown.
3. Export a FieldKit Pro backup from the app's Backup section. Confirm the downloaded JSON file exists before continuing.
4. Do **not** clear site data, clear cache/storage, uninstall the PWA, or import a test backup over real records during this test.
5. Use a non-critical test equipment record. Do not include customer-identifying information in screenshots or feedback.

## Test A — baseline JPEG and PNG

- Upload one JPEG nameplate photo.
- Upload one PNG nameplate photo.
- Confirm the image preview appears and OCR starts.
- Confirm the form remains usable and manually editable while OCR is running.
- Confirm the app does not report HEIC readiness as a prerequisite for JPEG/PNG.
- Record whether fields are accurate; do not treat OCR output as verified equipment ratings.

**Pass:** Both formats can be opened and processed without a HEIC decoder.  
**Fail:** Either format is blocked by HEIC readiness or cannot be prepared.

## Test B — HEIC/HEIF online preparation and upload

1. While connected, open the offline OCR readiness check.
2. If required, tap **Prepare offline OCR files** and keep the app open until it reports completion.
3. Run the readiness check again. Record the exact message.
4. Take a fresh HEIC/HEIF photo of a readable test nameplate using the phone camera.
5. Upload it through **Upload dataplate**. If available, also test the **Scan dataplate** camera path.
6. Check that the image preview is upright and not sideways, mirrored, cropped, or blank.
7. Compare extracted brand, model, serial, voltage, phase, frequency, current ratings, and power values with the physical plate. Blank fields are acceptable when the plate does not state that value; incorrect guessed values are not.
8. Repeat with a second HEIC/HEIF photo if possible, preferably a different orientation.

**Pass:** The HEIC/HEIF image opens, is displayed in the expected orientation, and OCR runs without a decoder error. Every extracted value is independently checked.  
**Fail:** Decoder/load error, blank or incorrectly oriented preview, app freeze, or unrelated JPEG/PNG regression.

## Test C — offline HEIC/HEIF after preparation

1. Only after Test B has completed successfully, enable Airplane mode. Confirm Wi-Fi and mobile data are off.
2. Fully close the PWA, then reopen it from the installed app icon.
3. Run the readiness check while offline.
4. Upload a previously prepared HEIC/HEIF test photo.
5. Upload a JPEG or PNG control photo.
6. Confirm both workflows behave as expected and that the app does not silently require a network request for the prepared decoder or OCR assets.

**Pass:** Prepared HEIC/HEIF and JPEG/PNG images can be opened and OCR can run offline after a cold restart.  
**Fail:** The decoder or OCR assets unexpectedly require a network connection, or the app crashes/freezes.

## Test D — form preservation on a failed scan

Use a non-critical test record only.

1. Enter recognizable temporary values into several equipment fields, but do not save the record.
2. Attempt to upload a HEIC/HEIF image that is not supported by the current decoder state, or otherwise reproduce an image preparation failure without changing app storage.
3. Confirm the error is displayed and every temporary field value remains unchanged.
4. If a failure cannot be reproduced safely, mark this test **Not tested**; do not clear app storage to force it.
5. Afterward, upload a valid image and confirm the successful scan flow still works.

**Pass:** An image load/decode/preparation failure does not erase the in-progress equipment form.  
**Fail:** Any pre-existing field value disappears or is replaced after the failed scan.

## Test E — data retention and recovery

- Close and reopen the installed PWA normally.
- Confirm the test equipment record and existing non-test records remain present.
- Confirm existing photos and service history remain accessible.
- Keep the exported backup untouched; do not run an import merely to prove the export exists.

**Pass:** Existing records and photos remain intact after ordinary app restart.  
**Fail:** Any previously saved record/photo disappears or becomes inaccessible.

## Results to capture

For each test, record **Pass / Fail / Not tested**, plus:
- Device model and Android version
- Browser and browser version
- App origin and build/version
- Image extension, MIME type if visible, approximate file size, and camera source
- Online/offline state and exact readiness/error message
- Whether image orientation was correct
- Which extracted fields were correct, blank, or incorrect (do not transcribe customer details)
- Whether unsaved form values and saved records remained intact

## Release gate

A successful GitHub Actions run proves the automated tests passed; it does **not** prove Samsung compatibility. Do not merge or deploy to production until the relevant device tests, backup/recovery checks, code review, and release gates have been completed and explicitly approved.
