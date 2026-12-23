# Third-Party Software, Model and Asset Notices

**Status: INCOMPLETE — this inventory is not legal clearance for commercial release.**

This inventory distinguishes what can be verified from the current repository snapshot from items whose provenance still needs evidence. An open-source license does not create a subscription fee, but it can impose attribution, notice, source-offer, or relinking obligations.

## Identified components

| Component | Repository path / delivery | Identified version and license | Evidence / obligations |
|---|---|---|---|
| ONNX Runtime Web | Embedded in `ocr/paddle.js`; companion runtime files are `ocr/ort-wasm-simd-threaded.mjs` and `ocr/ort-wasm-simd-threaded.wasm` | The embedded bundle notice identifies ONNX Runtime Web **1.31.1**, MIT | The embedded bundle contains the Microsoft copyright and MIT notice. Full MIT text is included in `licenses/onnxruntime-MIT.txt`. Preserve the copyright and permission notice in distributions. The companion WASM artifacts should remain associated with this exact runtime build; their individual build provenance has not yet been independently recorded. |
| libheif-js | Loaded as a separate, pinned script from jsDelivr and cached locally for offline HEIC/HEIF use | **1.23.7**, LGPL-3.0 | Package metadata identifies the version and license. The corresponding LGPL-3.0 text is included in `licenses/libheif-js-LGPL-3.0.txt`. The decoder is loaded separately and is not intentionally modified. Before distribution, verify all LGPL obligations for the exact browser build and its included libheif/libde265 components. |

## Unverified — do not treat as cleared for redistribution

| Component / asset | Repository path | What remains unverified |
|---|---|---|
| OCR adapter / wrapper | `ocr/paddle.js` | The bundle's embedded notice identifies ONNX Runtime Web, but does not establish the independent source, version, authorship or license of the `window.PaddleOCR` adapter/wrapper. Do not infer that the complete file is licensed under PaddleOCR's project license from its global name alone. |
| OCR detection model | `ocr/det.onnx` | Exact upstream model name/version, conversion provenance, model card, training-data terms, commercial use and redistribution permission. |
| OCR recognition model | `ocr/rec.onnx` | Exact upstream model name/version, conversion provenance, model card, training-data terms, commercial use and redistribution permission. |
| OCR dictionary | `ocr/dict.txt` | Exact upstream source/version and license; confirm it is covered by the same model distribution terms before redistribution. |
| Barcode helper | `ocr/zx.js` | Code resembles a bundled ZXing-family implementation, but exact package, version, build provenance and applicable license have not been established from repository evidence. |
| App icons | `icon-192.png`, `icon-512.png` | Original author/source and confirmation that all embedded artwork is original or properly licensed. |
| Optional Gemini API integration | `index.html` — user supplies and stores their own Google API key; image and prompt are sent to `generativelanguage.googleapis.com` when online AI scanning is used | Not bundled as a local SDK and not called unless a key is supplied and the user invokes the feature. It is still subject to Google's API terms, account eligibility, regional availability, data-use rules and changing quotas/pricing. A free tier is not a lifetime no-cost guarantee; linking billing can make usage chargeable. Do not represent this integration as guaranteed free or suitable for confidential equipment/customer data without a separate review. |
| Optional Supabase cloud reporting | `index.html` — user supplies a Supabase project URL, publishable key and account credentials; report data is sent to that project only after sign-in and explicit report-send action | Not configured by default and not required for offline use. It creates a separate service-account relationship and acceptance of Supabase's binding Terms of Service. The current terms specify California governing law, individual arbitration, and for customers located in Asia an ICC arbitration seat in Singapore; commercial customers may be responsible for ICC/arbitrator fees. The Free plan has quotas and inactivity pauses; paid plans and usage charges exist. No FieldKit Pro subscription is embedded, but this is not a zero-contract, zero-jurisdiction or guaranteed-zero-cost option. Hosting region and cross-border data flows depend on project configuration. |

## Release gates

1. Obtain authoritative source URLs, exact release tags/commits and package manifests for every unverified runtime, model, dictionary, barcode bundle and asset.
2. Verify commercial-use and redistribution rights for model weights and dictionary files, not only the framework's source-code license.
3. Include all required copyright, license, NOTICE and attribution material in the shipped app and any downloadable distribution.
4. Keep replaceable LGPL components separate where practical; preserve the corresponding source and build/relink information required by the applicable license. Obtain legal review of the exact distribution method.
5. Pin every third-party version. Do not introduce floating CDN imports or runtime dependencies without a separate review.
6. Record original authorship and permissions for FieldKit Pro code, UI, icons, diagrams and written content.
7. Re-run this inventory whenever a bundled asset or dependency changes.

**Strict user requirement:** no third-party subscription, paid API, royalty, overage, recurring fee, external account contract or avoidable foreign dispute forum. The identified MIT and LGPL licenses do not themselves require subscription payments, but they impose legal conditions. Optional Gemini and Supabase integrations require acceptance of provider terms; Gemini unpaid-tier data-use conditions and Supabase California-law / Singapore-arbitration provisions are material. The current app does not automatically configure or pay for these services, but their presence means the product cannot be represented as having zero third-party contractual or jurisdictional exposure. Keep both integrations disabled/removed from any release that must satisfy the strict requirement.

An absent license file does not prove infringement, but it also does not prove permission to redistribute. Do not claim the product is copyright-clear until the unverified items and release gates above are resolved.
