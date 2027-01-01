# FieldKit Pro — 2027 Execution Playbook

**Status:** Proposed operating playbook; review required before adoption.
**Scope:** Product execution, engineering workflow, quality gates and 2027 sequencing.
**Repository baseline:** `main`; this document does not authorize implementation changes, merging, deployment, legal edits or scope expansion.

## 1. Product operating principle

FieldKit Pro is an offline-first Technician Field Operations System for HVACR, commercial refrigeration, commercial kitchen and commercial laundry technicians.

The product is judged by how reliably it helps a technician complete a real maintenance or service workflow—not by feature count, AI novelty or visual complexity.

**Primary rule:** Make the existing technician workflow more reliable and useful before expanding the feature set.

## 2. Non-negotiable product principles

1. Core technician workflows remain useful without internet access.
2. Durable local records and original evidence must survive reloads, restarts, updates, export and restore.
3. One canonical equipment identity is reused across nameplate, PM, inspection, diagnostic and service history.
4. Technician-confirmed information is authoritative. OCR and AI assist; they do not silently overwrite confirmed values.
5. Measurements retain their value, unit, time and provenance. Never invent missing readings or technical limits.
6. Equipment-specific inspection logic remains technically distinct while the technician-facing workflow stays coherent.
7. Network-dependent capabilities must be clearly identified and must not block core offline work.
8. Every feature must reduce field time, improve accuracy/safety/traceability, or close a verified release blocker.
9. Preserve backward compatibility. Destructive migrations and storage resets are not routine fixes.
10. No master-branch changes, merges, deployments, legal changes or scope expansion without explicit owner approval.

## 3. Engineering Knowledge Base

Maintain a structured, version-controlled knowledge base as the reusable source of product and engineering context.

| Area | Required contents |
|---|---|
| Product vision | Purpose, users, boundaries, success measures and non-goals |
| Architecture | Frontend, local runtime, AI/OCR, storage/recovery and dependencies |
| Technician workflows | Asset intake, PM, inspection, diagnosis, service record and report |
| OCR and AI | Extraction rules, field mapping, confidence, review and failure behavior |
| Technical standards | Equipment taxonomy, field definitions, units, provenance and OEM references |
| Testing and quality | Fixtures, regression coverage, device matrix and acceptance evidence |
| Bugs and decisions | Reproduction, impact, root cause, approved decision and rejected alternatives |
| Releases | Version, cache, build identity, release gates, rollback and known limitations |

Existing governing documents remain authoritative where they already define a subject:
- `docs/ARCHITECTURE.md`
- `docs/PRODUCT_PURPOSE_AND_STANDARDS.md`
- `docs/TECHNICIAN_JOB_MODEL_DESIGN.md`
- `README_GITHUB.md`

This playbook complements those documents; it does not silently supersede them. Resolve conflicts through a reviewed documentation change.

## 4. Nine-stage engineering production line

Every material change follows the same process:

1. **Identify the technician problem.** State who experiences it, when it occurs and what measurable friction or risk exists.
2. **Research the requirement.** Gather workflow evidence, existing behavior, relevant OEM or standards references and constraints.
3. **Inspect the current architecture.** Identify affected modules, data structures, storage, service-worker behavior, dependencies and existing tests.
4. **Define acceptance criteria.** Specify expected behavior, failure behavior, backward-compatibility requirements and observable test evidence before coding.
5. **Implement the smallest safe change.** Avoid unrelated refactoring, new dependencies and speculative abstractions.
6. **Run automated tests.** Add or update focused unit, integration, migration and regression coverage.
7. **Validate technician scenarios.** Test realistic records, poor-quality nameplates, offline operation, reload/restart and supported Android PWA behavior as applicable.
8. **Document the result.** Record changed behavior, test evidence, limitations, known risks and recovery instructions.
9. **Obtain approval and release deliberately.** A passing CI run is not release approval. Keep changes in an isolated branch and reviewable PR until explicitly approved.

## 5. Six release gates

A release candidate must pass all applicable gates. A gate is not passed by assertion; attach test output, screenshots, fixtures or reproducible steps.

| Gate | Required evidence |
|---|---|
| Frontend and workflow | Correct technician journey, responsive UI, clear errors, accessibility and no unnecessary re-entry |
| Local runtime and storage | Verified durable saves, reopen behavior, attachment integrity, backup/restore and safe failure handling |
| AI and OCR | Field-level accuracy on verified fixtures, correct units/mapping, uncertainty handling and no silent overwrite |
| Database and compatibility | Existing records preserved, idempotent migrations, unknown data retained and rollback/recovery tested |
| Offline operation | Airplane-mode startup, capture, save, close, cold restart and offline report/inspection paths |
| Regression and release | Existing workflows remain functional; CI, real-device checks, privacy/security/licensing and release notes reviewed |

These six gates are an operating summary. The more detailed acceptance lists in the governing architecture and product standards documents remain in force.

## 6. Priority order

### P0 — Reliability and data integrity
- Existing equipment record preservation.
- Verified durable record saves and safe failure behavior.
- Original nameplate and attachment preservation.
- Offline startup, capture, save and restart.
- Backup/restore and backward compatibility.
- PM and service-history integrity.
- OCR field mapping and technician review.
- Legal, privacy, security and third-party provenance blockers required for release.

### P1 — Complete technician workflow
- Consistent site and asset context.
- Equipment-specific PM and inspection behavior.
- Measurements, symptoms, diagnosis and work records.
- Traceable service reports and history.
- Fast equipment lookup and safe rescan behavior.

### P2 — Technical intelligence
- Better nameplate coverage and measured OCR improvements.
- Structured technical references and OEM-aware assistance.
- Evidence-based diagnostic support.
- Reporting and useful maintenance insights.

### Deferred unless separately approved
- Cloud accounts, cloud synchronization and remote backend services.
- Paid AI APIs or external image uploads.
- Speculative autonomous agents.
- Enterprise dispatch, invoicing or asset-management scope.
- Decorative dashboards and features without demonstrated technician value.

## 7. 2027 sequencing

### Q1 — Reliability and MVP foundation
Stabilize existing-record behavior, local persistence, image evidence, offline operation, PM/service history, OCR mapping and regression coverage. Validate the complete workflow on real Android devices. Do not treat a calendar target as permission to bypass release gates.

### Q2 — Technical intelligence
Expand tested equipment/nameplate coverage, improve field-level OCR accuracy, strengthen measurement capture and add verified technical references where they reduce technician effort.

### Q3 — Controlled online AI assistance
Evaluate online assistance for document interpretation, troubleshooting and report drafting. Keep it optional, transparent and separate from core offline functionality. Require privacy, security, cost and accuracy review before enabling any external transfer.

### Q4 — Product maturity
Use technician feedback and field evidence to improve usability, onboarding, compatibility, documentation and release discipline. Evaluate wider distribution only after product and compliance gates are satisfied.

Quarterly sequencing is a planning guide, not a commitment to ship every listed capability.

## 8. Measurement

Track outcomes rather than counting features.

| Measure | Definition |
|---|---|
| Record integrity | Successful save/reopen and no unintended record loss or duplication |
| Attachment integrity | Original images and referenced files remain retrievable |
| Offline success | Core workflows complete in airplane mode and after cold restart |
| OCR field accuracy | Correctly extracted and correctly mapped fields divided by verified test fields |
| Review safety | Uncertain/conflicting values are visible and confirmed values are not silently replaced |
| Workflow completion | Representative service job can be completed and reopened with linked evidence |
| Regression health | Previously working workflows continue to pass |
| Technician time | Median completion time compared with a documented baseline, without reduced accuracy or safety |

A 20% median task-time reduction remains a target from the product standards document, not a verified performance claim. Establish a baseline before reporting improvement.

## 9. AI usage and human authority

AI may help analyze requirements, draft code, generate test cases, organize references and summarize feedback. It must not become the source of truth for equipment facts or release decisions.

- Verify technical facts against exact OEM documentation, applicable requirements and approved site procedures.
- Keep raw OCR and original image evidence separate from reviewed fields.
- Treat confidence as a review aid, not proof of correctness.
- Never allow AI to fabricate readings, refrigerant charges, limits, intervals or completed work.
- Require human review for safety-critical values and external data transfers.
- Do not add an agent or automation unless it removes a demonstrated recurring burden.

## 10. Repository and approval discipline

- Authoritative repository: `LeftHernia/FieldKitPro`.
- `main` remains the source of truth.
- All work starts from a known base and remains isolated in a branch and reviewable PR.
- Do not merge or deploy without explicit owner approval.
- PR #71 remains held and must not be merged, retargeted or modified as part of this playbook.
- No legal page, privacy notice, terms, third-party notice or Gumroad listing changes without separate explicit approval.
- No new dependency, cloud integration, data migration or licensing commitment without review and approval.
- Keep the GitHub Pages build within the established size budget (target maximum 24 MB).

## 11. Definition of done

A representative technician can identify an asset, record a service visit, capture evidence and measurements, complete the correct inspection, document diagnosis and work, produce a useful report, save offline, close and reopen the application, and recover the record without unintended loss, duplication or silent alteration.

The workflow must be demonstrably accurate, recoverable and easier to complete than the documented baseline. Until that evidence exists, describe the product as under development rather than field-ready.
