# Technician Job Workflow — Field Validation Protocol

Status: required before controlled MVP release  
Target device: Samsung Android phone with the installed FieldKit Pro PWA  
Scope: Work tab, job-linked service calls and audits, evidence photos, report snapshots, backup/restore and offline behavior

## Safety before testing

- Export a complete FieldKit Pro backup and confirm the file is available outside the app.
- Record the installed app build and existing unit, call, HVAC audit and equipment audit counts.
- Use a non-critical test asset and clearly labelled test data.
- Do not clear browser/app storage, uninstall the PWA, or reset IndexedDB as a troubleshooting shortcut.
- Keep the original production records untouched. If a test fails, stop and preserve the device state and logs.

## Test matrix

| ID | Test | Pass criteria |
|---|---|---|
| JOB-01 | Open Work tab | Existing Home, Log, Units, PM, HVAC Audit and Equipment Audit remain accessible; no login is required. |
| JOB-02 | Create job with an asset | Job saves locally with stable ID, asset ID, site snapshot, brand/model/serial/type snapshot, complaint, revision and initial status history. |
| JOB-03 | Create draft without an asset | Draft can be saved with a complaint, but service and audit actions remain unavailable until an asset is linked. |
| JOB-04 | Activate a job | Only the explicitly active job receives new service/audit links; active context survives app close/reopen. |
| JOB-05 | Save service call | Asset and complaint prefill from the active job; saved call links to the correct job; job revision increments. |
| JOB-06 | Save HVAC audit | Asset and job-time identity snapshot prefill; HVAC audit stays in its existing audit collection and links to the correct job. |
| JOB-07 | Save equipment audit | Asset and job-time identity snapshot prefill; equipment audit stays in its existing collection and links to the correct job. |
| JOB-08 | Capture job details | Initial condition, diagnosis, work, readings, parts, labor, restrictions and follow-up survive navigation and app restart. |
| JOB-09 | JPEG/PNG/WebP evidence | Photo stages to IndexedDB, read-back verifies, reference appears on the correct job and preview opens. |
| JOB-10 | Samsung HEIC/HEIF evidence | Original photo is decoded and converted to JPEG with correct orientation; no crash or persistent memory growth; photo preview works. |
| JOB-11 | Attachment failure | Invalid/oversized photo is rejected; failed job save rolls back the reference and removes the staged photo or records a recoverable orphan. Existing photos remain intact. |
| JOB-12 | Offline evidence access | After the app and required decoder assets are prepared, switch offline, restart the PWA and open saved job photos without network access. |
| JOB-13 | Finalize customer report | Report contains job/asset identity, complaint, readings, diagnosis, work, parts, labor, restrictions, follow-up, linked service call, linked inspections and photo evidence. |
| JOB-14 | Report staleness | Adding or changing job data, linking another record or adding a photo marks the issued report stale; it is never silently rewritten. |
| JOB-15 | Corrected report | A correction reason is required; prior frozen report remains in history; refreshed report contains the new revision. |
| JOB-16 | Print report | Printed report includes linked service/audit summaries and evidence photos; images finish loading before print opens. |
| JOB-17 | Complete/reopen job | Completion is blocked until a current report exists; completed/cancelled jobs are read-only; explicit reopen creates a new status-history entry. |
| JOB-18 | Backup/export | Export contains jobs, linked records, current and historical report snapshots, and all referenced evidence-photo blobs. |
| JOB-19 | Backup/restore | Restore to a test profile preserves IDs, links, snapshots and photos; a backup with a missing referenced photo is rejected safely. |
| JOB-20 | Legacy regression | Existing units, service calls, HVAC audits, equipment audits, PM records, nameplate scans and photos remain readable and unchanged. |

## Data integrity checks

After the workflow:

- Compare unit, service-call, HVAC-audit and equipment-audit counts with the pre-test baseline.
- Confirm each new service call and audit has the intended `jobId`, and each job has the reciprocal reference.
- Confirm each job's asset ID matches every linked record's asset ID.
- Confirm no historical record was automatically assigned to a new job.
- Confirm each attachment key resolves to a photo blob and is referenced by the intended job/report snapshot.
- Confirm report history still contains the previous frozen snapshot after a correction.
- Confirm no failed test leaves a partially saved job or deletes a previously referenced photo.

## Release acceptance

A test passes only when the expected result is observed on the installed Samsung PWA. Source tests and green CI do not count as device validation.

**Release gate:** all applicable tests JOB-01 through JOB-20 pass; no record loss, cross-job linking, missing evidence, stale report marked current, or offline-start regression. Record the app build, test date, device/Android version, results, and any defects before requesting release approval.

## Current scope limitations

- Active job context is device-local; cloud sync and multi-device conflict resolution are not implemented.
- A job supports one linked service-call record in this phase; multiple linked inspections are supported.
- Saved inspections are reviewed read-only from the job. Editing an existing audit is not implemented; create a new audit under the active job instead.
- Evidence photo attachments support JPEG, PNG and WebP directly; HEIC/HEIF is converted to JPEG.
- A browser print dialog can be used to save the customer report as PDF; there is no server-generated PDF service.
