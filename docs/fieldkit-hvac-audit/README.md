# FieldKit HVAC Audit v1

## Purpose

FieldKit HVAC Audit adds an offline-capable, equipment-family-specific preventive-maintenance audit workflow to FieldKit Pro. It is a generic field checklist with explicit OEM/manual and site-plan precedence. It is **not** represented as a manufacturer-issued or universally compliant checklist.

## Supported equipment families

1. Self-contained / packaged room air conditioner
2. Mini-split / multi-split
3. PACU / packaged air-conditioning unit
4. Rooftop unit (RTU)
5. Air-source heat pump (split or packaged)
6. Air handling unit (AHU)
7. VRF / VRV
8. Make-up air unit (MUA)
9. Precision / computer-room AC (CRAC/CRAH)
10. PTAC / PTHP
11. Ducted split AC
12. Water-source heat pump
13. Chiller (air-cooled or water-cooled)
14. Cooling tower
15. Boiler / hydronic heating plant
16. Fan coil unit (FCU) / terminal unit
17. Ventilation / exhaust fan
18. Dedicated outdoor air system (DOAS)
19. Energy recovery ventilator / heat recovery ventilator (ERV/HRV)
20. Evaporative cooler

Every family receives a common safety/identity/condition/closeout section plus equipment-specific tasks. Each task includes action, suggested planning interval and acceptance/recording guidance. Intervals are deliberately expressed as OEM/site schedule, seasonal or condition-based rather than invented universal calendar intervals.

## Safety and technical constraints

- Follow the exact unit and component OEM IOM, approved site PM plan, local code and employer safety procedures.
- Electrical isolation must account for remote feeds, heaters, stored energy and other sources. Only authorized personnel perform electrical work.
- Refrigerant work must be performed by appropriately authorized personnel with compliant recovery and handling; never vent refrigerant or blindly add charge.
- Gas train, combustion, heat exchanger and venting tasks are restricted to qualified personnel.
- Critical cooling/IT loads require site change control and approved test windows.
- Never bypass a safety device or leave a temporary override active at handback.
- No generic universal pass limits are supplied for superheat, subcooling, delta-T, static pressure, current, pressure or temperature. Compare readings to the matched OEM data, approved design and commissioning baseline.
- MCA, MOCP/MOP, RLA, LRA, FLA and measured current remain distinct fields; values must be taken from the correct unit/component nameplate.

## Reference sources used to shape the checklist

These sources are reference material, not blanket authority for every model:

- PNNL, Unitary HVAC Equipment maintenance checklist: https://www.pnnl.gov/projects/om-best-practices/unitary-hvac-equipment
- ASHRAE Handbook, Chapter 40, Operation and Maintenance Management: https://handbook.ashrae.org/handbooks/A23/SI/A23_Ch40/a23_ch40_si.aspx
- Trane Precedent rooftop-unit IOM index: https://support.trane.com/hc/en-us/articles/39757039366029-Precedent-Installation-Operation-and-Maintenance-Manuals-IOM
- Vertiv Liebert CRV/CRD10 User Manual, nameplate/component information: https://www.vertiv.com/4992f9/globalassets/products/thermal-management/in-row-cooling/liebert-crv-in-row-cooling-system-10-40kw/liebert-crv-crd10_user-manual_sl-70637_rev7_01-23_web.pdf
- GREE PTAC/PTHP Owner's Manual, unit nameplate and maintenance context: https://tradewinds.greecomfort.com/assets/our-products/ptac-ii/documents/ptac-ii-owner-s-manual-a.pdf
- Trane RTHD IOM, unit identification/nameplate guidance: https://www.tranehk.com/files/Products/RTHD_IOM__AUG2018.pdf

## Nameplate reference capture

The audit form records exact transcribed nameplate fields separately: rated voltage/range, phase, frequency, refrigerant, factory charge, MCA, MOCP/MOP, compressor RLA, compressor LRA, fan FLA, capacity and input power. Unknown values remain blank. Measured operating current belongs in test readings, not in a nameplate rating field. See [the nameplate reference index](nameplate-reference-index.md) for source examples.

## Validation

Run:

\`\`\`sh
node tests/hvac-audit.test.js
node --check hvac-audit.js
\`\`\`

Automated tests validate family coverage, task completeness, unique task IDs, summary logic, input validation and HTML rendering. They do not prove field safety, OEM compliance, real device rendering or actual maintenance execution.

## Known v1 boundaries

- This release provides an inspection checklist and audit record workflow, not an automated diagnosis or refrigerant charging calculator.
- OEM-specific maintenance intervals, acceptance limits, torque values, belt tensions, pressure targets and electrical test limits are not embedded. Those must be sourced from the exact manual/revision and installed configuration.
- The app's existing local persistence is used for audit records in v1. IndexedDB migration and cloud synchronization remain separate architecture work.
- A technician must review every item and record evidence/readings. “Not checked” is intentionally distinct from “Pass” and “N/A”.
