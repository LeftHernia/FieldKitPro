# Third-Party Software, Model and Asset Notices

**Status: INCOMPLETE — do not treat this file as legal clearance.**

A repository-tree review found no top-level LICENSE, NOTICE, or component license inventory at the time of this review. The bundled OCR runtime and model files are binary/minified assets; their exact upstream versions, model provenance, redistribution terms and required notices have not yet been verified from authoritative source manifests.

| Component / asset | Repository path | Provenance / license status |
|---|---|---|
| PaddleOCR runtime bundle | `ocr/paddle.js` | Upstream source/version and applicable license text not established from this repository snapshot. |
| OCR detection model | `ocr/det.onnx` | Model card, training data provenance, license and redistribution permission not established. |
| OCR recognition model | `ocr/rec.onnx` | Model card, training data provenance, license and redistribution permission not established. |
| ONNX Runtime Web WASM | `ocr/ort-wasm-simd-threaded.mjs`, `ocr/ort-wasm-simd-threaded.wasm` | Exact build/version and bundled notice not established. |
| Barcode helper | `ocr/zx.js` | Exact upstream version and license not established. |
| App icons | `icon-192.png`, `icon-512.png` | Original author/source and any embedded third-party artwork not documented. |
| Supabase JS import | Edge Function source | Imported from the public esm.sh CDN at runtime; exact resolved package version should be pinned and reviewed for production. |

## Required before commercial release
1. Identify the exact upstream repository, release/version and license for every bundled runtime, model, WASM binary, icon, font and asset.
2. Confirm that model weights and training-data-derived artifacts may be redistributed commercially in the intended app stores and regions.
3. Include required copyright, attribution, NOTICE and license texts in the distribution.
4. Pin dependency versions; avoid floating imports such as `@supabase/supabase-js@2` for production.
5. Record original authorship and assignment/permission for all proprietary code, UI, diagrams, icons, written content and commissioned work.
6. Search trademarks and app-store naming; do not imply endorsement or affiliation with equipment manufacturers.
7. Re-run this audit whenever OCR models, libraries, fonts, icons or other assets change.

This inventory is deliberately conservative. An absent license file does not prove infringement, but it also does not prove permission to redistribute. Obtain source manifests and legal review before claiming the product is copyright-clear.
