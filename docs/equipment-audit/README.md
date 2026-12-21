# FieldKit Equipment Audit v1

## Scope

A data-driven, offline-capable PM/audit workflow for residential, commercial and industrial refrigeration; commercial kitchen and foodservice equipment; and commercial/industrial laundry equipment.

### Equipment families

- Residential: household refrigerator/freezer; household freezer; room/residential split AC.
- Commercial refrigeration: reach-in/undercounter; prep table/chef base; walk-in cooler/freezer; display case/multideck; commercial ice machine; blast chiller/shock freezer.
- Commercial/industrial refrigeration: multiplex compressor rack; industrial cold store/blast freezer/process room; industrial process chiller/glycol package.
- Commercial kitchen: fryer/pressure fryer; commercial/combi oven; range/griddle/charbroiler/salamander; steam kettle/tilting braising pan; dishwasher/glasswasher/pot washer; mixer/slicer/grinder/food processor; coffee/espresso machine.
- Industrial food production: industrial batch cooking/kettles/bratt pans; rack/rotary/conveyor ovens; industrial mixing, grinding, slicing and emulsifying lines; flight/conveyor dishwashing; clean-in-place (CIP) skids.
- Laundry: commercial washer/washer-extractor; commercial/industrial tumble dryer; flatwork ironer/press/finisher; industrial laundry line/tunnel washer/press; dry-cleaning/solvent recovery.

## Audit behavior

- Shared safety, isolation, identity, nameplate, condition, controls, functional verification and closeout tasks.
- Equipment-family-specific inspection tasks, evidence fields and reading capture.
- Pass, Attention/defect, N/A and Not checked statuses. Not checked is never treated as Pass.
- Nameplate capture preserves voltage/range, phase, frequency, current/component rating, power/capacity, refrigerant/charge, fuel/steam/pressure and water/chemical references as applicable.
- Registered equipment can prefill asset identity; records are saved locally under DB.equipmentAudits.
- No automatic diagnosis, universal limits, model decoding or universal calendar intervals are supplied.

## Safety and technical boundaries

This generic manufacturer-style checklist is not issued or approved by any OEM and is not a substitute for the exact model/revision IOM, approved site PM plan, HACCP/food-safety program, pressure-equipment inspection regime, fire code, chemical SDS or local law.

- Electrical, gas, steam, pressure vessel, refrigerant, solvent and hazardous-area work must be performed only by appropriately qualified/authorized persons.
- Apply site lockout/tagout and verify every relevant energy source, including electrical, gas, steam, water, hydraulic, pneumatic, refrigerant and stored energy.
- Never bypass guards, door interlocks, emergency stops, high limits, pressure relief or other safety devices.
- Do not vent refrigerant or solvent. Follow refrigerant-specific and solvent-specific recovery, handling, environmental and fire-safety requirements.
- Food-contact equipment cleaning/sanitation and temperature acceptance must follow the validated site food-safety plan and OEM procedure; no generic temperature limits are embedded.
- Industrial laundry and process lines require approved line-stop, interlock, guarding and change-control procedures.
- Intervals say OEM/site schedule, condition-based or statutory; the app does not invent one-size-fits-all frequencies.
- Ratings from unit, compressor, fan, heater, motor, burner, pressure vessel and control-panel plates must retain their component identity. MCA, MOCP/MOP, RLA, LRA, FLA and measured current are not interchangeable.

## Source reference index

The following references informed checklist structure. They are not blanket instructions for all makes/models; always retrieve the exact installed model's current manual and revision.

### Refrigeration
- Copeland, Condensing Units for Cold Chain Refrigeration: https://www.copeland.com/en-us/products-solutions/compression-technologies-systems/condensing-units
- True Manufacturing service, installation and technical manual library: https://www.truemfg.com/support/resource-library/
- Danfoss, Commercial Refrigerators and Freezers: https://www.danfoss.com/en/industries/food-and-beverage/dcs/commercial-refrigerators-and-freezers/
- Daikin Saudi Arabia, condensing-unit product/manual downloads: https://www.daikin-ksa.com/en_us/products/product.html/JEHCCU-CM1.html
- Frigoblock industrial refrigeration system guide: https://www.frigoblock.com.tr/klavuzlar/industrial-refrigeration.pdf
- Empura reach-in refrigerator/freezer service and installation manual: https://cdn.restaurantsupply.com/pdf/E/m/p/Empura-Reach-In-Refrigerators-Freezers-O_M.pdf

### Commercial kitchen
- Wells drop-in refrigerated cold pans operations manual: https://manuals.plus/m/3c8c6cf145969ee7cd6a0f18f22b49c40f464f87479a50f9ce199d114afe5af3
- OSHA machinery classification includes commercial/industrial machinery categories: https://www.osha.gov/sic-manual/3585
- Kitchen task structure is generic in v1; obtain exact appliance OEM manuals for limits and test procedures.

### Industrial food production and commercial kitchen
- Electrolux Professional, Equipment Safeguarding and Preservation Guide for Professional Kitchens: https://www.electroluxprofessional.com/gb/customer-care/equipment-safeguarding-and-preservation-guide/ . The official guide covers equipment families including fryers, boiling pans, ovens, conveyor dishwashers, blast chillers and cold units. It is an idle-period preservation guide, not a substitute for the exact model service manual or a universal PM interval.
- Winterhalter STR rack conveyor dishwasher Operating Instructions: https://s3.amazonaws.com/zcom-media/sites/a0i0L00000VH4TSQA1/media/mediamanager/STR_operating-instructions_INT_en.pdf . This is specific to the STR model family; its contents include safety, daily/monthly maintenance and care, service-only maintenance and technical data. Do not generalize its limits or procedures to other dishwashers.
- No public, model-specific OEM source has yet been verified for every industrial cooking line, processing machine and CIP skid family in this v1 catalogue. Their tasks remain generic prompts; technicians must use the installed machine's exact OEM IOM, approved process validation and chemical SDS.

### Commercial and industrial laundry
- Continental Laundry Solutions equipment manual library (washers, dryers and ironers): https://continental-laundry.com/services-support/technical-service/equipment-manuals/
- UniMac maintenance and safety guidance: https://unimac.com/support/maintenance-safety-tips/
- Alliance Laundry Systems washer-extractor operation/maintenance manual: https://docs.alliancelaundry.com/tech_pdf/production/f232223en.pdf
- Dexter Laundry T-300 commercial washer operator/maintenance manual: https://www.dexter.com/upl/downloads/products/vended/documents/t-300-operators-manual-50-hz-lower-extract-models.pdf
- Electrolux Professional WB6 washer-extractor maintenance poster: https://tools.electroluxprofessional.com/Mirror/Doc/ELS/WI/Poster_WB6%20-20-27-35%20GB.pdf?version=1731655327
- OSHA commercial laundry equipment classification: https://www.osha.gov/sic-manual/3582

## Validation

Run:
- node tests/equipment-audit.test.js
- node --check equipment-audit.js

Automated tests verify family coverage, task integrity, unique IDs, summary logic, required-field validation and rendered UI. They do not prove OEM compliance, live equipment safety, actual field performance, browser compatibility or Android installed-PWA behavior.
