# FieldKit Pro — 2027 Execution Playbook

**Status:** Proposed operating control; review required before adoption into main.
**Source of truth:** LeftHernia/FieldKitPro.
**Baseline:** Existing docs/ARCHITECTURE.md and docs/PRODUCT_PURPOSE_AND_STANDARDS.md remain governing documents. This playbook operationalizes them; it does not replace them.

## 1. Product commitment

Build FieldKit Pro as a dependable offline-first **Technician Field Operations System** for HVACR, commercial refrigeration, commercial kitchen and commercial laundry technicians.

Optimize for a complete, traceable service visit—not feature count:

**Site + asset → job → complaint / initial condition → nameplate and evidence → readings → equipment-specific inspection → diagnosis and work → report → verified save / export / recovery.**

The technician should not re-enter the same equipment identity or move between disconnected tools to finish the job.

## 2. Non-negotiable engineering principles

1. **Local-first reliability:** core technician workflows work without internet. Network-dependent services are clearly identified and never block core work.
2. **One canonical asset and job context:** reuse identity, evidence and history across the service journey.
3. **Data integrity before convenience:** no silent overwrite, guessed values, duplicate records or unverified save-success messages.
4. **Human authority:** OCR/AI proposes and explains; the technician reviews. Confirmed values are not silently replaced.
5. **Evidence preservation:** retain original photos, raw OCR, technician corrections and attachment links through save, migration, export and restore.
6. **Modular technical rules, unified UX:** equipment-family logic stays distinct internally while the technician sees one coherent workflow.
7. **Small, reviewable changes:** inspect the existing architecture, define acceptance criteria, change the smallest surface and test regressions.
8. **Cost, privacy and provenance discipline:** no new paid API, cloud dependency, external runtime or third-party asset without explicit approval and legal/security/licensing review.
9. **Release by evidence:** a green CI run alone does not establish field readiness.

## 3. Nine-stage delivery process

Every meaningful change follows this sequence. A stage may be marked not applicable only with a written reason.

| Stage | Required action | Evidence / output |
|---|---|---|
| 1. Identify the field problem | Describe the technician, task, failure/friction and current workaround. | Problem statement and field scenario. |
| 2. Research the requirement | Check applicable OEM documentation, site procedure, standards, browser/device constraints and existing behavior. | Sources, assumptions and unresolved questions. |
| 3. Inspect architecture | Trace current UI, data model, persistence, OCR/runtime, Service Worker and tests before changing code. | Affected files and dependency/data-flow note. |
| 4. Define acceptance criteria | Specify expected behavior, failure behavior, backward compatibility and measurable pass/fail tests. | Testable acceptance checklist. |
| 5. Implement the smallest change | Keep scope narrow; preserve established patterns and data contracts. | Isolated branch and focused diff. |
| 6. Run automated tests | Run relevant unit, integration, regression, static and build checks available to the change. | Commands, results and run links. |
| 7. Validate real technician scenarios | Exercise new and existing records, offline/restart paths, realistic photos and Android installed-PWA behavior where relevant. | Scenario matrix, evidence and known limitations. |
| 8. Document and review | Update relevant docs, risks, decisions, test evidence and rollback/recovery notes. | Review-ready PR with traceable evidence. |
| 9. Obtain approval and release | Product owner explicitly approves merge/deploy after all applicable gates pass. | Recorded approval and release note. |

No implementation should begin with an unverified assumption about the current code. If the source, test environment or device is unavailable, mark that validation as **not run** rather than implying success.

## 4. Six release gates

All applicable gates must pass before a change is considered release-ready.

### Gate A — Frontend and technician workflow
- [ ] Complete task is possible without duplicate identity entry or unnecessary navigation.
- [ ] Existing and new record paths are both covered.
- [ ] Inputs, labels, validation, error states and accessibility are usable on target screens.
- [ ] The interface distinguishes local capability from network-dependent capability.
- [ ] No success state is shown before the underlying operation succeeds.

### Gate B — Backend / local runtime / storage operations
- [ ] Runtime initializes deterministically; readiness proves actual capability, not merely cached files.
- [ ] Writes are transactional or have explicit rollback/recovery behavior.
- [ ] Queues and retries are safe and idempotent; remote success is never assumed.
- [ ] Failure paths preserve recoverable data and explain what the technician can do next.

### Gate C — AI and OCR
- [ ] Realistic, imperfect images are tested for every supported image format/device path.
- [ ] Original image and raw OCR evidence are preserved.
- [ ] Field classification and units are correct; electrical fields remain semantically separate.
- [ ] Uncertainty and conflicts are visible; no fabricated or silently overwritten values.
- [ ] Technician confirmation is required for uncertain or safety-critical extracted values.
- [ ] Accuracy is measured by field, not described as working based on one successful sample.

### Gate D — Database and backward compatibility
- [ ] Existing records open and remain editable without loss or unintended transformation.
- [ ] Schema changes have explicit migration, rollback and recovery tests.
- [ ] Attachments and record references remain intact.
- [ ] Save → close → reopen → export → backup → restore is verified with representative data.
- [ ] Duplicate prevention and partial-failure behavior are tested.

### Gate E — Offline and device resilience
- [ ] Airplane-mode startup and core workflow are verified.
- [ ] Capture, save, close and cold restart work offline.
- [ ] Android installed-PWA update and hard refresh do not erase user data.
- [ ] Cache cleanup does not delete user records.
- [ ] Weak connectivity and reconnect behavior are tested for any network-dependent feature.

### Gate F — Regression, safety and release governance
- [ ] Relevant existing tests pass; new regression tests cover the reported defect.
- [ ] Unrelated HVACR, refrigeration, kitchen and laundry workflows remain intact.
- [ ] Privacy, security, legal notices and third-party license/provenance are reviewed when affected.
- [ ] Performance and package-size constraints remain satisfied; GitHub Pages deployable build stays below 24 MB.
- [ ] CI results, manual checks, limitations and rollback notes are attached to the PR.
- [ ] Product owner approval is recorded before merge or deployment.

## 5. Priority order

Do not advance to lower priorities while a higher-priority data-integrity or field-readiness blocker remains.

| Priority | Workstream | Completion evidence |
|---|---|---|
| P0.1 | Existing-record safety and durable persistence | Existing assets/jobs survive rescan, edit, reload, restart, export and restore. |
| P0.2 | Offline core workflow | Full representative job can be completed offline and recovered after restart. |
| P0.3 | Photo and attachment integrity | Original evidence remains linked and recoverable through all lifecycle operations. |
| P0.4 | OCR correctness and field mapping | Field-level test corpus, correct units/semantics, uncertainty handling and regression coverage. |
| P0.5 | Service workflow and PM history | Asset → job → inspection/PM → work → report remains one coherent record journey. |
| P1 | Asset search, barcode/QR and technician efficiency | Faster asset retrieval with verified identity and no duplicate creation. |
| P2 | Online AI assistance and advanced intelligence | Optional, clearly network-dependent assistance with technician review and privacy approval. |
| P3 | Advanced analytics and automation | Only after real usage demonstrates value and core reliability is proven. |

## 6. 2027 roadmap

Quarter labels are planning windows, not promises to ship regardless of quality.

- **Q1 — Reliability and controlled MVP:** close P0 integrity, offline, recovery, OCR and complete-job workflow gaps; establish baseline field tests and release gates.
- **Q2 — Technical intelligence:** improve equipment-family workflows, structured PM history, evidence quality and source-grounded technical references.
- **Q3 — Online AI assistance:** introduce only high-value optional assistance after privacy, security, cost and network-boundary review; AI never becomes the authority for saved equipment facts.
- **Q4 — Product maturity:** measure technician task-time improvement, reduce friction, improve maintainability and decide next scope from real usage evidence.

## 7. Held work and change control

- **PR #71 remains held and must not be merged without explicit product-owner approval.**
- Its required review points remain: existing-unit rescan preserves identity/history/confirmed values; clearForm(true) is limited to the new-record path after image preparation; OCR fills eligible blanks only on existing units; regression tests distinguish new and existing record flows.
- Do not modify main, merge or deploy without explicit approval.
- Strategy/documentation changes belong on isolated branches and reviewable PRs.
- Do not silently change the approved product boundary, data model, storage architecture, third-party dependency policy or release target.

## 8. Measurement and reporting

Report status as **Pass / Fail / Blocked / Not Run** with evidence. Do not use an unsupported percentage as a substitute for test results.

Track at minimum:
- Successful save and reopen rate.
- Offline job completion and cold-restart success.
- Data/attachment loss and duplicate-record incidents (target: zero).
- OCR field-level accuracy by equipment family and image quality.
- PM/service history retrieval and report correctness.
- Android/browser compatibility and PWA update safety.
- Build/package size against the 24 MB target.
- Median technician task time versus a documented baseline, with accuracy and safety held constant.

A 20% median task-time reduction may be used as an initial product target, but it must remain labelled **target** until measured with a defined sample and repeatable method.

## 9. First execution cycle

1. Inventory the current repository and reconcile existing architecture/product standards before creating duplicate documentation.
2. Build a P0 issue register with file paths, reproduction steps, owner, acceptance criteria and linked tests.
3. Revalidate the held PR #71 requirements against current source and CI evidence; do not merge it.
4. Establish the real-device offline/save/reopen/backup/restore test protocol.
5. Select one P0 defect, implement the smallest isolated fix and complete all applicable release gates.
6. Review the evidence with the product owner before any merge or deployment.

## 10. Decision rule

When schedule, feature scope and reliability conflict, choose **reliability and data integrity**. FieldKit Pro earns trust when a technician can depend on it during a real service visit—not when its feature list is longer.
