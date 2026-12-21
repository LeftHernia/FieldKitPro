# HVAC nameplate reference index

This index records publicly accessible manufacturer/manual/training examples that can be used to build source-traceable OCR and field-entry test fixtures. It is a reference index, not a claim that all model variants share the same plate.

## Source examples

### Trane XR13 split-system outdoor unit
- Source: Virginia Department of Housing and Community Development, Weatherization WDR/CAMS training, December 2025, page 43.
- Link: https://www.dhcd.virginia.gov/sites/default/files/DocX/weatherization/wdr-cams-training-12-2025.pdf
- Transcribed example fields: manufacturer Trane; product XR13; model 4TTB3036E1000AA; serial 14341UTM3F; 208/230 V; 1 phase; 60 Hz; MCA 22.0 A; max fuse/breaker 35 A; compressor RLA 16.7 A; compressor LRA 79.0 A; outdoor motor FLA 0.64 A; refrigerant R-410A; charge 6 lb 9 oz / 3.37 kg; design subcooling 11 ± 3°F.
- Test caution: keep compressor RLA, compressor LRA, outdoor motor FLA, MCA and maximum protection as separate semantic fields. Do not interpret these as interchangeable operating current values.

### GREE ETAC2 PTAC / heat-pump unit
- Source: GREE PTAC II Owner's Manual, page 3.
- Link: https://tradewinds.greecomfort.com/assets/our-products/ptac-ii/documents/ptac-ii-owner-s-manual-a.pdf
- Example model: ETAC2-12HP230V(A)-A; serial example 13516GA00123.
- Plate layout includes low/high design pressure, rated voltage, cooling/heating capacity, compressor RLA/LRA, indoor motor FLA, outdoor motor FLA, cooling and electric-heating BTU/h, amps and watts.
- Test caution: heating and cooling ratings may be separate. The model nomenclature can encode series, capacity, heat-pump type, voltage and revision; never derive missing plate values solely from the model string.

### Vertiv Liebert CRV / CRD10 precision cooling
- Source: Vertiv Liebert CRV/CRD10 User Manual, section 2.2 / nameplate description.
- Link: https://www.vertiv.com/4992f9/globalassets/products/thermal-management/in-row-cooling/liebert-crv-in-row-cooling-system-10-40kw/liebert-crv-crd10_user-manual_sl-70637_rev7_01-23_web.pdf
- Plate field layout includes unit ID, model, voltage/frequency, cooling capacity, indoor fan total HP/FLA, outdoor fan total HP/FLA, compressor LRA/RLA, refrigerant, high/low design pressure, MCA, MOP, associated outdoor model and serial number.
- Test caution: multi-component plates require preserving which motor or compressor each rating belongs to.

### Trane RTHD chiller
- Source: Trane RTHD Installation, Operation and Maintenance manual, Figure 1 / Unit Identification.
- Link: https://www.tranehk.com/files/Products/RTHD_IOM__AUG2018.pdf
- Unit plate field layout includes model, device model, serial, rated and selected cooling/heating capacity, input power, COP/EER, voltage and range, inrush current, LRA, max fuse/breaker, refrigerant/oil charge, compressor motor voltage/frequency/current, high/low design pressure, control voltage/frequency, weight and manufacturing date.
- Separate starter/control panel and compressor nameplates carry additional electrical and compressor data.
- Test caution: the unit, compressor and starter/panel plates are distinct sources and must not be merged without recording plate origin.

### Trane RTAG chiller
- Source: Trane RTAG catalog / IOM, Unit Identification - Nameplates.
- Link: https://www.trane.com/content/dam/Trane/Commercial/lar/es/product-systems/catalog/RTAG-SVX01H-EN.pdf
- Documentation identifies separate unit, compressor, evaporator and oil-separator nameplates. Unit fields include model, serial, nominal tonnage, compressor/fan quantity, rated voltage/frequency/phase, rated power, refrigerant/oil charge, weight and dimensions.
- Test caution: OCR must retain the component/plate context, not treat every extracted serial or electrical rating as belonging to the overall chiller.

### Trane Precedent rooftop packaged units
- Source: Trane Commercial HVAC Help Center, Precedent IOM index (updated October 27, 2026).
- Link: https://support.trane.com/hc/en-us/articles/39757039366029-Precedent-Installation-Operation-and-Maintenance-Manuals-IOM
- Provides model-family-specific rooftop heat-pump and packaged-unit IOM references.
- Test caution: retrieve the exact model-family and unit revision manual before assigning PM interval or acceptance criteria.

## OCR fixture policy

For every future fixture:
1. Preserve the original source image URL, source title, page/figure and access date.
2. Keep raw OCR verbatim.
3. Store expected fields with source-grounded values and units.
4. Keep component context (unit, compressor, indoor fan, outdoor fan, starter, evaporator, etc.).
5. Record ambiguity rather than forcing a value.
6. Never use a model-number decode as proof of a field absent from the dataplate.
7. Do not embed third-party copyrighted images in the repository unless the license/permission allows redistribution. Link to the original source instead.
