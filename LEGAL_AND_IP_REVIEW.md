# FieldKit Pro — preliminary IP, privacy and product-risk review

This is an engineering risk review, not legal advice or a legal opinion. It cannot certify that the product is free of copyright, trademark, patent, privacy, consumer-protection or other claims.

## Findings from Steps 7–13 Master Pack
- The SQL and JavaScript are generic implementation patterns, but ownership and third-party provenance cannot be established from the ZIP alone.
- The Android and iOS screen-guard examples are platform-specific snippets. Validate them against current Android/Apple policies and actual native project versions before distribution.
- The README explicitly says the pack is private. Keep backend SQL, security code, pricing strategy and deployment secrets out of the public Pages repository. This repo branch currently contains a backend scaffold for review; move private deployment material to a private repository before a public production release.
- The example marketing claim that offline OCR will auto-fill every listed field is not substantiated. Do not publish it as a guaranteed capability.
- The example user-feedback row contains a real-looking brand/model identifier. Treat it as sample data only and replace it with synthetic test fixtures or permissioned submissions.
- The SQL in the pack enables RLS but has incomplete policies for licenses, license devices and organisations. Enabling RLS without appropriate policies can make data inaccessible; broad or missing organisation membership policies can also create future access-control mistakes.
- The sample iOS code only overlays while screen capture is active; it does not block hardware-button screenshots. The Android public owner override method is not a secure authorisation mechanism by itself.
- The screen-capture code does not make anti-sharing guarantees. Do not advertise absolute piracy prevention.

## Product and legal safeguards
1. Maintain a third-party component inventory with exact versions, source URLs, SPDX license, required notices and modifications. Preserve license texts for OCR models, WASM, fonts, icons and JS dependencies.
2. Verify trademarks and app-store naming before launch. Avoid implying affiliation with OEM brands whose equipment plates may be scanned.
3. Use only technician/customer data collected with a lawful basis and clear notice; minimise, encrypt in transit and at rest, apply least privilege, retention and deletion controls.
4. Obtain explicit consent before uploading equipment photos, site names, serial numbers or service records. Offer export and deletion.
5. Avoid guaranteeing diagnosis or corrective actions. State that AI output is decision support and must be verified by a qualified technician.
6. Review local privacy, cybersecurity, consumer and data-transfer requirements in each launch market (including Saudi Arabia and the Philippines if serving users there), plus Google Play and Apple App Store rules.
7. Conduct a qualified legal review before monetisation or enterprise contracts.

## Copyright conclusion
No evidence in the ZIP alone establishes that it is copied from a protected third-party work. Equally, the ZIP does not establish clean ownership or license compliance. A complete audit requires the full repository, OCR model cards and weights, dependency manifests, asset origins, icon/font licenses, and contributor/contractor agreements.

## Additional review of the uploaded Steps 7–13 package

### Step 7 — Anti-sharing and licensing
- The checklist's Play Integrity / App Attest ideas are plausible controls, not guarantees. Integrity checks can fail for legitimate devices and must have a recovery/support path.
- The sample licensing SQL enables RLS but supplies no client policies for `licenses` or `license_devices`. Client reads/writes will not work safely until policies and server-side seat-count transactions are designed.
- A comment saying a 14-day offline lease is signed is not an implementation. The server must issue and verify signed leases, handle clock rollback and revocation, and protect private signing keys.
- Do not promise that the app "cannot be shared" or that integrity checks stop every sideload/clone.

### Step 8 — Screen capture protection
- Android `FLAG_SECURE` is a platform control that can restrict screenshots and non-secure display capture, but the supplied public owner override method is not secure authentication. The owner claim must be verified server-side and the method must not be callable as an unauthenticated UI toggle.
- The iOS sample overlays the app while screen capture/recording is active; it explicitly cannot block hardware-button screenshots. Market it as a recording privacy overlay, not screenshot prevention.

### Step 9 — Cloud sync
- The supplied adapter is a queue skeleton, not production sync. It lacks sign-in/session handling, conflict resolution, server-side idempotency, delete propagation, multi-tenant membership, photo upload and recovery monitoring.
- The supplied `orgs` table has RLS enabled but no organisation policies or membership table. The owner-only unit/call policies do not enforce organisation membership. Do not deploy as enterprise multi-tenant security.
- The new v39 report scaffold is deliberately user-scoped and private by default; it is not an enterprise organisation sync implementation.

### Step 10 — Feedback
- Collect only reports the technician is authorised to share. Avoid real customer/site identifiers in public issue trackers. Keep serials and plate images private and establish deletion/retention.

### Step 11 — Release process
- The 16-plate / zero-failure target is a minimum regression gate, not proof of broad OCR accuracy. Build a permissioned, representative dataset across manufacturers, languages, damaged plates, glare, skew and low light. Record false positives separately from missed fields.

### Step 12 — Marketing
- The sample hook claiming offline auto-fill of `Made in` conflicts with the current product design, which intentionally has no separate origin/manufacturing-date boxes. Update all future marketing to say those printed details are retained in Other Notes.
- Do not claim banking-grade automatic crop or guaranteed field extraction until measured against a documented test set on real Android devices.

### Step 13 — Monetisation
- The proposed subscription prices and revenue milestones are hypotheses, not validated demand or financial forecasts. Validate willingness to pay and ongoing OCR/AI/cloud costs before making financial commitments.

## Privacy-law considerations for intended markets
- Saudi Arabia's PDPL includes requirements and conditions for transfers/disclosures of personal data outside the Kingdom, including an adequate protection assessment and limiting transfer to the minimum necessary. Choose the Supabase region and AI provider based on a documented data-flow and transfer assessment; do not assume a global cloud region is automatically compliant. See the [official SDAIA PDPL text](https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf).
- The Philippine Data Privacy Act requires reasonable and appropriate organisational, physical and technical safeguards and lawful, transparent, proportionate processing. See the [National Privacy Commission's Act text](https://privacy.gov.ph/DATA-PRIVACY-ACT/).
- The publisher must identify the actual data controller/legal entity, lawful basis, processors, retention, user rights contact, incident process and cross-border locations before collecting production reports. The current policy/terms still contain legal-entity and governing-jurisdiction placeholders.

## Overall legal/IP conclusion
The supplied ZIP and repository do not establish a clean chain of title or complete third-party license compliance. No one can responsibly guarantee "no future lawsuit." The appropriate release gate is a verified software/model/asset bill of materials, source and license notices, contributor assignments, trademark search, privacy data-flow review and qualified local legal review. The current policy and terms are drafts, not signed-off legal documents.
