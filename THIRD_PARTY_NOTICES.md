# Third-Party Software, Model and Asset Notices

**Status: INCOMPLETE — this inventory is not legal clearance for commercial release.**

This inventory distinguishes what can be verified from the current repository snapshot from items whose provenance still needs evidence. An open-source license does not create a subscription fee, but it can impose attribution, notice, source-offer, or relinking obligations.

## Identified components

| Component | Repository path / delivery | Identified version and license | Evidence / obligations |
|---|---|---|---|
| ONNX Runtime Web | Embedded in `ocr/paddle.js`; companion runtime files are `ocr/ort-wasm-simd-threaded.mjs` and `ocr/ort-wasm-simd-threaded.wasm` | The embedded bundle notice identifies ONNX Runtime Web **1.31.1**, MIT | The embedded bundle contains the Microsoft copyright and MIT notice. Full MIT text is included in `licenses/onnxruntime-MIT.txt`. Preserve the copyright and permission notice in distributions. The companion WASM artifacts should remain associated with this exact runtime build; their individual build provenance has not yet been independently recorded. |
| libheif-js | Historical integration, no longer loaded by the app | 1.23.7, LGPL-3.0 | License text retained in `licenses/libheif-js-LGPL-3.0.txt` for historical reference. |

## Unverified — do not treat as cleared for redistribution

| Component / asset | Repository path | What remains unverified |
|---|---|---|
| OCR adapter / wrapper | `ocr/paddle.js` | The bundle's embedded notice identifies ONNX Runtime Web, but does not establish the independent source, version, authorship or license of the `window.PaddleOCR` adapter/wrapper. Do not infer that the complete file is licensed under PaddleOCR's project license from its global name alone. |
| OCR detection model | `ocr/det.onnx` | Exact upstream model name/version, conversion provenance, model card, training-data terms, commercial use and redistribution permission. |
| OCR recognition model | `ocr/rec.onnx` | Exact upstream model name/version, conversion provenance, model card, training-data terms, commercial use and redistribution permission. |
| OCR dictionary | `ocr/dict.txt` | Exact upstream source/version and license; confirm it is covered by the same model distribution terms before redistribution. |
| Barcode helper | `ocr/zx.js` | Code resembles a bundled ZXing-family implementation, but exact package, version, build provenance and applicable license have not been established from repository evidence. |
| App icons | `icon-192.png`, `icon-512.png` | Original author/source and confirmation that all embedded artwork is original or properly licensed. |
| Gemini API | Historical integration, removed from the current app | No runtime integration |
| Supabase | Historical integration, removed from the current app | No runtime integration |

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
