# FieldKit Pro — Technician-First Offline Field Toolkit

FieldKit Pro is a local-first Progressive Web App for field technicians working across HVACR, commercial refrigeration, commercial kitchen equipment and commercial laundry.

**Primary objective:** reduce time spent identifying equipment, capturing nameplates and readings, completing inspections, documenting repairs and producing service reports—without sacrificing accuracy, safety, traceability or offline reliability.

The product is designed around a single service workflow, not a collection of disconnected utilities or a cloud-first service-management platform.

## Product scope

- **HVACR:** packaged units, split systems, chillers, heat pumps and air handlers.
- **Commercial refrigeration:** walk-in coolers/freezers, reach-ins, ice machines, racks and condensing units.
- **Commercial kitchen:** cooking, holding, warewashing and related commercial equipment.
- **Commercial laundry:** washers, extractors, dryers and ironers.

Industrial food-production process control, enterprise cloud service management and speculative AI features are outside the approved scope unless separately authorized.

## Core technician workflow

1. Identify site and equipment once; reuse saved assets and history.
2. Open an existing job or create a service record.
3. Record complaint, symptoms and initial operating condition.
4. Capture nameplate photos, raw OCR, readings and evidence.
5. Run the correct equipment-specific inspection and safety checks.
6. Record diagnosis, work performed, parts, labor/time, restrictions and follow-up.
7. Generate the service report from the same record.
8. Save offline with verified write completion; reopen, export, back up and restore without data loss or duplication.

## Four architecture domains

The governing architecture has four domains: **Frontend**, **Backend/local runtime**, **AI & OCR**, and **Database & Recovery**. Quality, documentation, privacy, security, licensing and release governance are cross-cutting controls. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for responsibilities, boundaries and release gates.

## Current implementation inventory

The current repository snapshot includes:

- Static PWA entry point at `index.html`, manifest, icons and Service Worker.
- Equipment register with manual identity fields, nameplate photo capture/upload and technician-reviewed values.
- Local OCR runtime, detection/recognition models, dictionary and barcode helper under `ocr/`.
- HVAC Audit and separate refrigeration/kitchen/laundry Equipment Audit modules.
- Service log, PM scheduler, calculators, printing, local backup/restore and report queue.
- IndexedDB-backed report-image attachments and regression tests for OCR, audits, backup safety, report queues and offline cache behavior.

This inventory describes code currently present; it is not a claim that every function has passed real-device or production acceptance testing.

## Removed integrations and remaining release blockers

PR #57 removed Gemini BYOK, Supabase cloud reporting and the
third-party libheif-js runtime decoder from the active application.

The current application uses local reporting, local export,
local backup/restore and native browser image decoding.

The HEIC/HEIF detector does not decode images. Where native browser
support is unavailable, technicians must retain the source image and
convert it locally to JPEG or PNG.

Historical third-party notices are retained for provenance.
They do not indicate an active runtime dependency.

Third-party OCR wrapper, model, dictionary, barcode helper and icon
provenance remains incomplete. Commercial redistribution is not
cleared until authoritative source versions, licenses, attribution
and redistribution permissions are verified.

## Data integrity and safety rules

- Never invent, infer or auto-fill OCR/nameplate readings.
- Preserve original photos and raw OCR separately from edited fields.
- Keep total/nameplate current, MCA, RLA, FLA, LRA, motor current and heater current distinct.
- Never silently overwrite technician-confirmed or safety-critical values.
- Confirm transactional durable storage before showing save success.
- Preserve records and photo blobs during migration, retry, export, import and restore.
- Treat OCR and checklists as assistive; verify safety-critical work against the physical equipment, exact OEM documentation and approved site procedures.
- Generic checklists are not OEM-issued or OEM-approved. FieldKit Pro does not replace permits, competent-person judgment or applicable law.

## Quality and release validation

Automated tests are necessary but do not establish field readiness. Release validation must include:

1. Real, imperfect nameplate photos and measured field-level OCR accuracy.
2. Supported image formats on actual target devices.
3. Airplane-mode startup, capture, save, close and cold restart.
4. Android installed-PWA update and hard refresh without data loss.
5. Save → close → reopen → export → full backup including photo blobs → restore.
6. Complete service workflow, equipment-specific inspection and report correctness.
7. Privacy, security, licensing/provenance and legal-notice review.
8. Measured technician task-time comparison. The 20% median-time reduction is a target, not a verified claim.

See [docs/PRODUCT_PURPOSE_AND_STANDARDS.md](docs/PRODUCT_PURPOSE_AND_STANDARDS.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Repository map

- `index.html`, `fieldkit_pro.html`, `manifest.json`, `sw.js` — PWA shell and frontend.
- `report-queue.js`, `hvac-audit.js`, `equipment-audit.js` — local runtime, report queue and equipment audit logic.
- `ai-review.js`, `ocr/` — local OCR and review.
- `db-recovery.js`, IndexedDB/localStorage schemas and backup/restore — database and recovery.
- `tests/`, `.github/workflows/`, `docs/`, `licenses/`, third-party notices — verification and governance.

## Project and repository discipline

- The GitHub repository `LeftHernia/FieldKitPro` on `main` is the source of truth.
- Keep changes isolated in branches and reviewable pull requests.
- Do not modify `main`, merge, close or retarget existing pull requests, or deploy without explicit approval.
- Preserve user data and existing approved work.
- Do not add frameworks, bundlers, cloud backends, paid APIs, external CDN runtimes or third-party assets without explicit approval and provenance review.

## Nameplate evidence and electrical isolation

- The unmodified uploaded nameplate File/Blob is stored separately from the resized OCR preview in the existing IndexedDB object store, using an original-photo key for the asset. No IndexedDB object-store/version migration is required.
- Full backup export serializes original bytes and MIME metadata; restore reconstructs the Blob/File and validates that every asset photo reference exists before replacing local data. Failed saves/imports retain prior photo evidence.
- Job HTML report export includes the original nameplate image bytes and MIME metadata alongside the preview.
- Total current, MCA, MOP/MOCP, RLA, FLA, LRA, motor current and heater current are distinct fields in the form, equipment record, reports and CSV. OCR fills blank fields only; conflicts are flagged and AI cannot replace a technician-entered value.
