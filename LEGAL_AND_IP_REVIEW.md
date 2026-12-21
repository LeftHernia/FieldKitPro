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
