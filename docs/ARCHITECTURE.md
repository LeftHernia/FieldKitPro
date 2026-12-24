# FieldKit Pro Architecture

**Status:** Governing product architecture  
**Applies to:** The static PWA, local runtime, OCR, records, reports, backup/recovery, tests and release process.

FieldKit Pro is a technician-first, local-first Progressive Web App. Its architecture exists to make a field service visit faster, safer, more accurate and recoverable when connectivity is poor or absent.

## Product boundary

Supported technician domains:

1. HVACR — packaged units, split systems, chillers, heat pumps and air handlers.
2. Commercial refrigeration — walk-ins, reach-ins, ice machines, racks and condensing units.
3. Commercial kitchen equipment — cooking, holding, warewashing and related equipment.
4. Commercial laundry — washers, extractors, dryers and ironers.

Do not expand the product into industrial food-production process control, enterprise asset-management suites or cloud service management without explicit approval and measurable technician value.

## Four architecture domains

These are the four product architecture domains. Quality, documentation, security, privacy, licensing and release governance are cross-cutting controls, not a fifth runtime layer.

### 1. Frontend — PWA shell, technician UX and legal surface

**Primary files:** `index.html`, `fieldkit_pro.html`, `manifest.json`, icons, `sw.js`, `privacy.html`, `terms.html`, `third-party-notices.html`, `CNAME`.

Responsibilities:

- Present one linear service workflow: asset/site → job → complaint/initial condition → evidence/readings → inspection → diagnosis/work → report → save/export.
- Reuse the same asset and job context; avoid repeated identity entry and unnecessary navigation.
- Keep the PWA installable and usable offline for core technician work.
- Make network-dependent functions unmistakable and non-blocking to core work.
- Preserve accessibility, clear errors, safe update behavior and honest legal notices.

### 2. Backend — local runtime, queues and audit logic

**Primary files:** `report-queue.js`, `equipment-audit.js`, `hvac-audit.js`, plus small first-party browser-side helpers.

Responsibilities:

- Run equipment-specific checks while keeping HVAC and non-HVAC audit rules distinct internally.
- Manage local report queues, retry/idempotency and audit execution.
- Keep core operations independent of remote services.
- Never silently infer historical job links, discard queued reports or claim a remote submission succeeded without confirmation.

“Backend” does not imply a hosted server. A remote backend, account system, cloud sync service or third-party API is out of scope unless separately approved after privacy, security, legal, cost and reliability review.

### 3. AI & OCR — local nameplate evidence and human review

**Primary files:** `ai-review.js`, `ocr/`.

Responsibilities:

- Perform local OCR and deterministic field interpretation where technically reliable.
- Preserve original, unmodified photos and raw OCR text alongside technician-reviewed values.
- Show uncertain extraction as uncertain; never invent, auto-fill or silently overwrite a value.
- Keep electrical fields semantically separate: total/nameplate current, MCA, RLA, FLA, LRA, motor current and heater current.
- Require technician confirmation for uncertain or safety-critical values.

No external AI API, API-key entry, remote image upload or cloud AI dependency is part of the approved target architecture. Any future exception requires explicit approval.

### 4. Database & Recovery — durable local records and attachments

**Primary areas:** IndexedDB/localStorage schemas, `db-recovery.js`, migrations, backup/restore and attachment handling.

Responsibilities:

- Store assets, jobs, service calls, inspections, reports and evidence locally.
- Use transactional writes and confirm durable completion before showing success.
- Preserve image blobs and referential integrity across migrations, export, import and restore.
- Reject malformed or unsupported backup data safely; preserve recoverable raw data when parsing fails.
- Prevent duplicate records and silent attachment loss.
- Support the full lifecycle: save → close → reopen → export → backup → restore.

Local storage design must be tested against real browser quotas and device restarts. Cache presence is not proof that the application runtime or database is healthy.

## Canonical technician workflow

1. Identify the site and equipment once; reuse saved assets and history.
2. Open an existing job or create a service record.
3. Record complaint, symptoms and initial operating condition.
4. Capture nameplate photos, raw OCR, electrical readings and operating measurements.
5. Run the correct equipment-family inspection and safety checks.
6. Record diagnosis, work performed, parts, labor/time, restrictions and follow-up.
7. Generate the service report from that same record.
8. Save offline with verified write completion; reopen, export, back up and restore without data loss or duplication.

The user interface should feel like one workflow. Equipment-specific engineering remains modular behind it.

## Cross-cutting engineering and governance controls

- **Data integrity:** No guessed readings; preserve source evidence and provenance; no silent overwrite or data loss.
- **Offline reliability:** Verify script execution, DOM mounting, database readiness and OCR worker startup. Do not use Service Worker cache hits as a proxy for runtime health.
- **Service Worker changes:** Bump the cache version when required, use exact relative asset paths for both the GitHub Pages subpath and custom-domain root, clean old caches safely, and test installed-PWA update/hard refresh. Never delete user records as part of cache cleanup.
- **Privacy and security:** Minimize collection, keep site/customer evidence local by default, avoid secrets in browser storage, and document any network transfer before enabling it.
- **Licensing and provenance:** Verify exact upstream source, version, license, attribution and commercial redistribution rights for every third-party runtime, model, dictionary, WASM binary, icon and asset before shipping it. A zero-cost license may still impose obligations.
- **Cost and vendor exposure:** Avoid subscriptions, paid APIs, recurring services, external CDN runtimes, royalties and unnecessary provider contracts.
- **Scope discipline:** Every feature must reduce field time, improve accuracy/safety/traceability, or close a release blocker. Defer decorative dashboards, speculative AI and enterprise/cloud features.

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

## Nameplate evidence and electrical isolation

The unmodified uploaded nameplate File/Blob is stored under a separate original-photo key in the existing IndexedDB object store. The resized OCR preview remains under the asset ID key. This does not change the IndexedDB database version or object-store schema.

Full backup export serializes the original bytes with MIME metadata and filename. Restore reconstructs the Blob/File and validates every asset/report photo reference before replacing existing data. Asset save rollback restores the previous preview and original Blob; explicit asset deletion removes both photo keys only after the record deletion is durably saved. Job HTML report export embeds the original photo bytes and MIME metadata alongside the preview.

Electrical nameplate/operating fields remain separate: total current, MCA, MOP/MOCP, RLA, FLA, LRA, motor current and heater current. OCR fills blank fields only and flags disagreements. AI suggestions for populated fields are shown as conflicts and cannot overwrite technician-confirmed values.

## Release acceptance gates

A passing CI run is necessary but insufficient. Before controlled release, verify:

1. Real, imperfect nameplate photos and field-level OCR accuracy; no fabricated values.
2. JPEG/PNG and any explicitly supported image formats on actual target devices.
3. Airplane-mode startup, capture, save, close and cold restart.
4. Android installed-PWA update and hard refresh without loss of user data.
5. Save → close → reopen → export → full backup (including photo blobs) → wipe test profile → restore.
6. Equipment-specific safety checks, report correctness and end-to-end job workflow.
7. License/provenance, privacy, security and legal-notice review.
8. Measured technician task-time comparison. A 20% median-time reduction is a target, not a claim until measured.

A feature is done only when the workflow is measurably better and existing records remain accurate, linked and recoverable.
