# Technician Job / Work-Order Data Model — Design Proposal

**Status:** Design only; not an implementation or migration.
**Base:** `main` at `6c4bdfdb8a874517bea349736d55f8b7d692741b`.
**Scope:** Local-first canonical service job that joins existing asset, service-call, inspection, evidence and report records without deleting or rewriting historical data.

## 1. Technician outcome

A technician starts one job, identifies or creates the asset, records the complaint once, captures readings and evidence, completes the correct technical inspection, records diagnosis and work, and produces one report from the saved job.

The workflow must not require the technician to re-enter site, asset identity or complaint when opening an inspection or generating a report.

Keep HVAC and commercial-equipment inspection engines separate internally. The job is the shared workflow and record owner; it is not a replacement for equipment-specific inspection logic.

## 2. Current main-branch facts

The active application stores a JSON database under localStorage key `fkp1`. Current collections are:

- `units` — equipment/asset register.
- `calls` — service-log entries, normally linked by `unit`.
- `hvacAudits` — HVAC inspection records, linked by `unitId`.
- `equipmentAudits` — refrigeration, kitchen and laundry inspection records, linked by `unitId`.

Nameplate images and other image payloads use the existing IndexedDB object store `i`; they are not part of the JSON database. The current audit modules append their audit record and call the shared `save()` function. The existing service report is assembled from a service-call record and its linked unit.

There is no canonical job record today. The current independent records cannot reliably prove that a particular call and audit belong to the same service visit.

## 3. Proposed canonical record

Add one top-level `jobs` collection. A job owns the service-visit context and links existing records; it does not duplicate whole audit checklists or image bytes.

Example shape (illustrative; field names and validation are subject to review):

```json
{
  "id": "job_<stable-id>",
  "schemaVersion": 1,
  "status": "in_progress",
  "createdAt": "2026-12-22T06:00:00.000Z",
  "updatedAt": "2026-12-22T06:15:00.000Z",
  "revision": 4,
  "unitId": "existing-unit-id-or-null",
  "siteSnapshot": "Building / room / line",
  "assetSnapshot": {
    "brand": "As recorded at job start",
    "model": "As recorded at job start",
    "serial": "As recorded at job start",
    "equipmentType": "As recorded at job start"
  },
  "complaint": {
    "reported": "Customer-reported symptom",
    "reportedAt": "2026-12-22T06:00:00.000Z",
    "source": "customer"
  },
  "initialCondition": "Technician observations before work",
  "readings": [
    {
      "id": "reading_<stable-id>",
      "point": "Suction pressure",
      "value": "value exactly entered",
      "unit": "unit exactly selected/entered",
      "capturedAt": "2026-12-22T06:05:00.000Z",
      "source": "manual",
      "verified": true
    }
  ],
  "attachmentRefs": [
    {
      "id": "attachment_<stable-id>",
      "store": "i",
      "key": "jobimg_<job-id>_<attachment-id>",
      "mediaType": "image/jpeg",
      "capturedAt": "2026-12-22T06:07:00.000Z",
      "purpose": "nameplate | condition | reading | repair | other"
    }
  ],
  "diagnosis": "Evidence-based technician diagnosis",
  "workPerformed": "Corrective work actually completed",
  "parts": [],
  "labor": [],
  "operatingRestrictions": [],
  "followUp": [],
  "serviceCallId": "linked-call-id-or-null",
  "inspectionRefs": [
    {
      "kind": "hvac",
      "id": "existing-hvac-audit-id",
      "checklistVersion": "1.0.0"
    }
  ],
  "statusHistory": [
    {
      "from": "draft",
      "to": "in_progress",
      "at": "2026-12-22T06:01:00.000Z",
      "reason": "Technician started work"
    }
  ],
  "report": {
    "generatedAt": null,
    "snapshot": null
  },
  "sync": {
    "state": "local_only",
    "idempotencyKey": "stable-job-id"
  }
}
```

### Field rules

- `unitId` is the link to the existing asset. It may be null while a job is a draft; the job cannot be represented as asset-linked until the technician selects or creates the asset.
- `siteSnapshot` and `assetSnapshot` preserve what the technician saw at the time of the job. They do not silently overwrite the current asset master record.
- The live asset remains the source for current asset details; the snapshot is historical report context.
- Readings preserve their original value, unit, timestamp and provenance. OCR/AI suggestions must never overwrite a technician-confirmed value without an explicit user action.
- Photos remain in IndexedDB. The job stores references only. Never place base64 image data in localStorage job records.
- Parts and labor should be structured entries, not one concatenated text field, while still allowing a short description and manual entry.
- `inspectionRefs` point to existing audit records. The full checklist and evidence remain owned by the appropriate audit engine.
- `serviceCallId` and `inspectionRefs` are nullable until those records are created.
- `report.snapshot` is created only when the technician explicitly generates/finalizes the report. It is a frozen copy of report-relevant job facts, not a second editable source of truth.
- `sync.state` is local-only/pending/synced/conflict metadata for future synchronization. No remote sync behavior is introduced in this data-model phase.

## 4. Backward-compatible migration

The first implementation must be additive and idempotent:

1. When loading the existing database, ensure `jobs` is an array. If missing, initialize it to `[]`.
2. Add a `dataSchemaVersion` marker only after validating the existing database shape. Do not reinterpret or rename the current backup `version` field.
3. Preserve `units`, `calls`, `hvacAudits`, `equipmentAudits`, all unknown future collections and all IndexedDB photo keys.
4. Do not manufacture jobs for historical calls or audits. Their original relationship may not be provable. Leave their optional `jobId` absent.
5. New service calls and audits created inside a job may include an optional `jobId`; old paths continue to save without it.
6. Re-running migration must not create duplicate jobs, alter record IDs, rewrite timestamps or modify historical data.
7. Backup export/import must round-trip `jobs`, preserve unknown collections and retain attachment references. Import must reject dangling job attachment references or report them explicitly without silently discarding records.

## 5. Save integrity and attachment ordering

The current JSON database save is one localStorage write. A job update and any linked service-call/audit metadata should be assembled in memory and committed through one verified `save()` call; on failure, restore the previous in-memory objects.

IndexedDB photos and localStorage records are separate stores and cannot be treated as one atomic transaction. Use a staged sequence:

1. Write the new photo to IndexedDB under a unique job attachment key.
2. Verify the photo can be read back.
3. Add its reference to the job and commit the JSON database.
4. If the JSON save fails, remove only the newly staged attachment; never delete an existing attachment.
5. If cleanup fails, retain an identifiable orphan for a later safe cleanup task. Do not risk deleting a referenced image.

Do not clear storage, delete prior photos, or overwrite existing attachments as part of migration.

## 6. Audit-engine integration

Keep `hvac-audit.js` and `equipment-audit.js` as separate technical engines. Introduce a small optional job context:

- When opened from a job, preselect the job's `unitId` and populate identity fields from the asset without overwriting technician edits.
- When saving from a job, attach `jobId` to the audit and append its reference to the job in the same logical save.
- If either audit is opened outside a job, preserve today's save behavior.
- Reopen an existing inspection from the job by its stored audit ID. Do not create a new audit when the user only wants to review an existing one.
- Do not infer historical job IDs or rewrite the inspection's checklist content.

## 7. Service-call and report integration

- A job-created service call includes `jobId` and the existing `unit` link so the current service-log view remains functional.
- The job owns the complaint and initial condition. The service call should link to the job and must not require the complaint to be retyped.
- The final service report is rendered from the job plus its linked asset and inspections. It must clearly distinguish measured facts, technician findings, work completed, parts, labor, restrictions and follow-up.
- A report snapshot is immutable after finalization. Corrections create a new revision with an audit trail; they do not silently rewrite a report already issued.
- Legacy service calls continue to use the existing report path until a technician explicitly creates or links a job.

## 8. Status and future sync rules

Initial local statuses: `draft`, `in_progress`, `on_hold`, `completed`, `cancelled`.

- Every status change records timestamp, previous status, new status and reason.
- A completed job is read-only by default; reopening requires an explicit action and a new revision.
- Stable job IDs and monotonically increasing local revisions support later idempotent sync.
- Do not build conflict resolution around last-write-wins. Future sync must detect divergent revisions and present a reviewable conflict.
- Do not claim a job is cloud-synced while only local storage is available.

## 9. Implementation sequence

1. Add pure schema/validation helpers and migration tests only.
2. Extend backup migration/import tests to round-trip jobs and preserve unknown data.
3. Add optional `jobId` links to service calls and both audit engines with rollback tests.
4. Build the job workspace around the existing modules; keep all edits attached to one active job context.
5. Add attachment staging and restart/reopen tests.
6. Build report rendering from the canonical job and freeze the report snapshot on explicit finalization.
7. Add end-to-end offline, duplicate-save, restart, attachment and conflict tests.
8. Test on the installed Android PWA before merging.

No UI redesign or schema implementation should begin until this design is reviewed. PR #24 remains navigation-only.

## 10. Acceptance tests for the model

- Legacy database without `jobs` migrates to `jobs: []` and all old records remain byte/value-equivalent.
- Repeated migration is idempotent.
- Unknown collections survive migration and backup round-trip.
- A job can start as a draft with no asset, then link to one existing asset without copying or changing that asset.
- A job cannot link to a nonexistent asset.
- Creating a service call and an audit from a job stores the same stable `jobId` and preserves existing unit links.
- A failed save rolls back all linked localStorage changes.
- A failed photo write or failed job save does not lose existing photos or leave a false attachment reference.
- Restart/reopen restores the job, linked inspections, readings and attachment references.
- OCR/AI values cannot silently replace technician-confirmed readings or asset identity.
- One finalized report is generated from the job data and can be reopened without re-entry.
- Legacy service calls and audits remain readable and printable.
- No data is sent to cloud services without explicit consent and a configured, approved endpoint.

## 11. Explicit non-goals for this phase

- Replacing the current database or migrating all historical records into jobs.
- Combining HVAC and equipment-specific audit logic into one checklist engine.
- Building a cloud backend, user accounts, dispatch, invoicing or technician GPS tracking.
- Automatically inventing readings, acceptance limits, parts, labor, PM intervals or OEM procedures.
- Storing photo binaries or large OCR payloads inside the job JSON record.
