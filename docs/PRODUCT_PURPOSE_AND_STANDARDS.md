# FieldKit Pro: technician-first product purpose and engineering baseline

**Status:** Product and engineering guidance  
**Applies to:** FieldKit Pro PWA, data model, offline behavior, integrations, tests and releases  
**Certification statement:** This document is standards-informed guidance. It does not claim FieldKit Pro is certified or conforms to any listed standard.

## 1. Product purpose

FieldKit Pro is an offline-first field-service and equipment-intelligence tool for HVACR and commercial-kitchen technicians. Its purpose is to reduce wasted technician time while improving technical accuracy, safety awareness, traceability and service-record integrity.

The product is successful only when a technician can complete a representative service visit with fewer steps and less elapsed time than their existing process, without reducing accuracy, safety controls or record integrity.

### Primary service journey

1. Find or identify the equipment asset.
2. Open or create one service job linked to that asset and site.
3. Record the reported complaint and initial condition once.
4. Capture nameplate data, readings, photographs and evidence.
5. Perform the correct equipment-specific inspection or diagnostic workflow.
6. Record diagnosis, corrective action, parts, labor/time, restrictions and follow-up.
7. Generate the service report from the same job record.
8. Save safely offline and synchronize later without data loss or duplication.

### Technician test for every feature

A feature must measurably improve one or more of:
- Time to find equipment, understand history, inspect, repair or close out a job.
- Accuracy and provenance of equipment information and measurements.
- Safety awareness and traceability of findings and actions.
- Reliability of local saving, attachments, export, backup and synchronization.
- Usefulness of the service record to the technician, supervisor or customer.

Reject or defer features that add navigation, duplicate data entry, cognitive load or maintenance cost without a measurable field benefit.

## 2. Standards-informed reference framework

Use the current applicable editions, verify the scope and obtain licensed copies where normative requirements are needed. Do not copy protected standards text into the product.

| Reference | How it informs FieldKit Pro | Scope limitation |
|---|---|---|
| ISO 55000:2024 / ISO 55001:2024 | Asset-management vocabulary, lifecycle value, risk, decision-making, data and knowledge management. | These are asset-management system references, not HVAC technical specifications. |
| ISO 14224:2016 | Equipment taxonomy and structured reliability, failure and maintenance data. | Its formal scope is petroleum, petrochemical and natural-gas industries. Treat as a useful data-model reference only where appropriate; do not claim sector conformity for all HVACR assets. |
| IEC 60300-3-10:2025 | Maintainability, maintenance programmes and maintenance information management. | Guidance for maintenance programme design; does not replace OEM procedures. |
| IEC 60300-3-11:2009 | Reliability-centred maintenance and failure-management policy. | Use as RCM guidance, not as an automatic source of maintenance intervals. |
| ISO 45001:2018 | Hazard identification, risk assessment, worker participation, operational controls and continual improvement. | The app supports organizational/site safety processes; it does not replace permits, lockout/tagout, competent-person judgment or local law. |
| ISO 9001:2026 | Process approach, controlled documented information, performance evaluation and continual improvement. | Management-system principles; not a product certification or equipment technical standard. |
| OWASP MASVS and MASTG | Mobile security verification covering storage, cryptography, authentication, network, platform, code quality, resilience and privacy. | Tailor the control set to the actual PWA, browser, device and connected-service threat model. |
| W3C WCAG 2.2 | Accessible names/labels, keyboard and focus behavior, contrast, error identification and assistive-technology support. | Test actual user flows; automated checks alone do not establish accessibility. |

Official reference pages:
- [ISO 55000:2024](https://www.iso.org/standard/83053.html)
- [ISO 55001:2024](https://www.iso.org/standard/83054.html)
- [ISO 14224:2016](https://www.iso.org/standard/64076.html)
- [IEC 60300-3-10:2025](https://webstore.iec.ch/en/publication/65334)
- [IEC 60300-3-11:2009](https://webstore.iec.ch/en/publication/1296)
- [ISO 45001:2018](https://www.iso.org/standard/45001)
- [ISO 9001:2026](https://www.iso.org/standard/62085.html)
- [OWASP MASVS](https://mas.owasp.org/MASVS/)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)

HVAC, refrigeration, electrical, gas, pressure, steam, water, sanitation and food-safety requirements must come from applicable jurisdictional rules, approved site procedures and exact manufacturer documentation. Never invent acceptance limits, charge quantities, test methods or PM intervals.

## 3. Product and data architecture rules

### One job context; one canonical asset identity
- The service job is the central work context.
- Asset, site, complaint, readings, nameplate evidence, inspection, diagnosis, actions, parts, labor/time and report must be linked to that job.
- Capture site and asset identity once and reuse it throughout the workflow.
- Existing asset and service history must be searchable and directly reopenable.

### Equipment-specific engineering remains distinct
- HVAC, refrigeration, commercial cooking, dishwashing and laundry require distinct inspection logic.
- Keep their checklists and technical rules separate internally.
- Present a unified technician-facing workflow that selects the correct technical process without making the technician hunt through separate modules.

### Data provenance and integrity
- Use stable identifiers, explicit record types, timestamps, schema versions and provenance.
- Preserve original nameplate images and raw OCR output.
- OCR and AI are assistive only. Show extracted values for review; never silently overwrite technician-confirmed values.
- Record edits and corrections transparently where auditability matters.
- A success message may appear only after durable storage is verified.

### Offline-first and synchronization
- Core job capture, asset lookup from local records, inspections, attachments and service reporting must not depend on internet access.
- Use transactional durable storage, attachment integrity checks, idempotent synchronization, visible conflicts and recoverable backups.
- Distinguish offline-capable functions from network-dependent AI/cloud functions in the UI.
- A readiness check must prove the actual runtime capability (load, initialize and perform a smoke test), not merely the presence of a cache entry.
- Never silently discard a local record or attachment during sync, migration or retry.

### Safe evolution
- Preserve existing data and architecture unless a reviewed change is necessary.
- Require migration tests, rollback/recovery planning and backup verification before schema changes.
- No destructive storage reset as a generic troubleshooting step.
- Do not introduce cloud/backend complexity unless it directly supports the job workflow and passes privacy/security review.

## 4. Release acceptance gates

A green CI run is necessary but not sufficient.

1. **Job journey:** End-to-end tests from asset selection through complaint, evidence, inspection, work record, report export and reopen.
2. **Inspection:** HVAC and equipment-family routing, validation, save/reopen and history tests.
3. **Offline:** Create, edit, save, attach, export, restart, reconnect and sync tests, including duplicate and conflict cases.
4. **OCR:** Real-image fixtures for every supported format; runtime decoder verification; field-level accuracy measurement; technician confirmation; no loss of original image on failure.
5. **Data recovery:** Backup, restore and migration tests using realistic records and attachments.
6. **Security and privacy:** OWASP MASVS/MASTG review proportionate to the PWA and configured services; secrets, local data, network flows and privacy controls reviewed.
7. **Accessibility:** WCAG 2.2 checks for labels, focus, contrast, errors, keyboard and assistive technology.
8. **Real device:** Installed Android PWA regression on supported hardware, including weak/no connectivity and app restart.
9. **Time saved:** Compare defined technician tasks against the current process. Initial target: at least 20% lower median completion time, without reduced record accuracy or safety controls.

## 5. Delivery priority

- **P0:** Data integrity, offline reliability, OCR/HEIC runtime correctness, backup/restore, privacy/security.
- **P0:** One continuous job context and service-report closeout.
- **P1:** Fast asset search by site, tag, QR, brand, model and serial; direct reopen of jobs and inspections.
- **P1:** Maintenance scheduling and asset lifecycle traceability.
- **P2:** OEM-aware technical references, troubleshooting evidence and advanced analytics.

Defer decorative dashboards, redundant modules and speculative AI features until P0/P1 are proven.

## 6. Repository and release discipline

- Keep `main` protected; work on isolated branches and draft PRs.
- Review source, tests, data migrations, privacy/security and regression results before merge.
- Do not merge or deploy solely because CI is green.
- Do not describe the app as field-ready until real-device and technician-workflow evidence exists.
- Do not claim ISO certification or conformity without a formal scope review and independent assessment.

## 7. Definition of done

A representative HVACR or commercial-kitchen service visit can be completed with fewer steps and less elapsed time than the technician's baseline process. The asset, job, evidence, inspection and report remain accurate, linked, recoverable and traceable, including when the device is offline.
