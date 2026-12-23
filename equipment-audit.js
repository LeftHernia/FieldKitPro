/* FieldKit Equipment Audit v1
 * Refrigeration, foodservice and laundry equipment. Generic field workflow only;
 * exact OEM manuals, site plans, food-safety requirements and local law take precedence.
 */
(function(root,factory){
  var api=factory(root);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root){root.FieldKitEquipmentAudit=api;root.fkEquipmentAuditFamilyChanged=api.familyChanged;root.fkEquipmentAuditBuild=api.build;root.fkEquipmentAuditSetStatus=api.setStatus;root.fkEquipmentAuditSave=api.save;root.fkEquipmentAuditUnitChanged=api.unitChanged;}
})(typeof window!=="undefined"?window:(typeof globalThis!=="undefined"?globalThis:this),function(root){
"use strict";
var F={
"domestic-fridge":{group:"Residential refrigeration",label:"Household refrigerator / freezer",tasks:[
["Cabinet and doors","Inspect cabinet, leveling, door alignment, hinges, handles and seals.","Per OEM / condition-based","Doors close and seal without damage."],
["Air path and heat rejection","Inspect condenser access, ventilation clearances, condenser fan if fitted and dust accumulation.","Per OEM schedule","Airflow clearances meet the matched manual."],
["Evaporator and defrost","Inspect accessible evaporator area, frost pattern, drain and defrost operation without defeating guards.","Per OEM / symptom-based","No abnormal ice accumulation or blocked drainage."],
["Water system","Inspect filter, inlet tubing, dispenser and ice-maker connections for leaks where fitted.","Each visit","No leaks; filter type and replacement date recorded."],
["Controls and temperatures","Record compartment temperatures, setpoints, ambient conditions and alarm history.","After service / trend-based","Compare with product requirements and OEM specifications."],
["Electrical and functional check","Inspect cord, plug, grounding, controls, compressor start sequence and abnormal noise.","Authorized inspection","No damaged wiring, overheating or abnormal cycling."]
]},
"domestic-freezer":{group:"Residential refrigeration",label:"Household chest / upright freezer",tasks:[
["Cabinet and lid / door","Inspect cabinet, lid/door seal, hinges, latch, leveling and corrosion.","Per OEM / condition-based","Seal continuous; lid or door closes correctly."],
["Condenser ventilation","Inspect condenser area, fan if fitted and installation clearances.","Per OEM schedule","Heat rejection path is clear."],
["Evaporator and frost","Inspect frost distribution, evaporator area and defrost system where fitted.","Per OEM / symptom-based","No abnormal frost build-up or blocked airflow."],
["Drain and water ingress","Inspect defrost drain, drain pan and floor condition where applicable.","Each visit","No blocked drain or water damage."],
["Temperature and controls","Record cabinet temperature, setpoint, ambient and alarm history.","After service / trend-based","Compare with stored-product requirements and OEM data."],
["Electrical and operation","Inspect supply cord, grounding, controls, compressor and abnormal noise.","Authorized inspection","No electrical damage or unsafe operating condition."]
]},
"residential-ac":{group:"Residential refrigeration & comfort cooling",label:"Room air conditioner / residential split AC",tasks:[
["Filters and indoor coil","Inspect and clean filters; inspect accessible coil and blower condition.","Per OEM / site schedule","Filter fitted correctly; air path unobstructed."],
["Condensate","Inspect pan, drain, pump and insulation; perform controlled drainage check.","Each visit","No overflow, leakage or backflow."],
["Outdoor heat exchanger","Inspect coil, fan, guard, base and clearances.","Per OEM schedule","No obstruction, blade damage or abnormal vibration."],
["Refrigerant circuit","Inspect accessible pipework, insulation, supports and leak indicators.","Condition-based","No blind charging; use model-specific leak and service procedure."],
["Electrical and controls","Inspect isolator, wiring, terminals, protection, sensors and fault history.","Authorized inspection","No heat damage, loose connections or bypassed protection."],
["Performance record","Record mode, setpoint, indoor/outdoor conditions, return/supply temperatures and operating readings.","After service","Compare with exact OEM performance data and baseline."]
]},
"reach-in":{group:"Commercial refrigeration",label:"Reach-in / undercounter refrigerator or freezer",tasks:[
["Cabinet, doors and gaskets","Inspect panels, hinges, closers, gaskets, drawer slides and door heaters where fitted.","Each visit","Doors self-close/seal; no damaged gasket or panel."],
["Condenser and ventilation","Inspect/clean condenser using OEM-approved method; check fan and air clearances.","Per OEM/site schedule","Condenser airflow unobstructed; fan secure."],
["Evaporator and defrost","Inspect evaporator, fan guards, drain, defrost termination and heater condition where accessible.","Per OEM schedule","No abnormal ice, blocked drain or fan obstruction."],
["Temperature control","Record product/air temperatures, setpoint, alarm history and door-open condition.","Each visit","Compare with food-safety plan and unit specification; no generic limit assumed."],
["Refrigerant and electrical","Inspect accessible lines for damage/oil evidence; inspect wiring, contactors and protective devices safely.","Authorized / condition-based","No visible damage; refrigerant work by authorized personnel."],
["Sanitation and handback","Inspect cleanability, condensate management and housekeeping; restore panels and guards.","Each visit","Food-contact and hygiene requirements followed."]
]},
"prep-table":{group:"Commercial refrigeration",label:"Refrigerated prep table / chef base / saladette",tasks:[
["Food-zone and pans","Inspect pans, lids, rail, divider bars, food-zone surfaces and drain paths.","Each visit","Cleanable surfaces intact; no standing water."],
["Cabinet and seals","Inspect drawers/doors, gaskets, slides, hinges and insulation condition.","Each visit","Seals intact and closures operate correctly."],
["Condenser and evaporator","Inspect condenser airflow, evaporator fans, coil condition and defrost drainage.","Per OEM schedule","Airflow clear; no abnormal ice or water accumulation."],
["Temperature performance","Record rail/product-zone and base temperatures, setpoint, ambient and loading condition.","Each visit","Compare to site food-safety plan and OEM data."],
["Electrical and refrigeration","Inspect wiring, controls, leak indicators and service history.","Authorized / condition-based","No unapproved refrigerant adjustment or safety bypass."]
]},
"walk-in":{group:"Commercial refrigeration",label:"Walk-in cooler / freezer",tasks:[
["Room envelope and doors","Inspect panels, vapor seals, floor, door closer, hinges, gaskets, heater and pressure relief where fitted.","Each visit","No panel damage, condensation path or unsafe door condition."],
["Evaporator and defrost","Inspect coil, fans, guards, drain pan/line, trap and defrost termination/heaters.","Per OEM/site schedule","Airflow clear; drain and defrost sequence operate as designed."],
["Condensing unit","Inspect condenser coil, fan, mounting, vibration, oil evidence and service clearances.","Per OEM schedule","Heat rejection path clear; no visible damage."],
["Controls and alarms","Review controller settings, sensor placement, alarm history, door alarm and remote monitoring.","Each visit","Settings match approved site specification; alarms documented."],
["Temperature and product condition","Record representative room/product temperatures, ambient, door traffic and operating mode.","Each visit","Compare with HACCP/site limits and approved design; no generic food limit imposed."],
["Refrigerant and electrical","Record circuit identity and authorized readings; inspect wiring/protection and leak evidence.","Authorized / condition-based","Keep circuits and component ratings distinct; no blind charging."]
]},
"display-case":{group:"Commercial refrigeration",label:"Display case / multideck / deli case",tasks:[
["Case air path","Inspect return-air grille, discharge air curtain, honeycomb, shelves and product loading clearance.","Each visit","Air curtain is not blocked by product or signage."],
["Coils and fans","Inspect evaporator/condenser as applicable, fan motors, guards and coil cleanliness.","Per OEM schedule","Fans operate correctly; coil clean and unobstructed."],
["Drain and condensate","Inspect pan, drain, trap, condensate pump and anti-sweat/defrost components.","Each visit","No overflow, blocked drain or uncontrolled condensation."],
["Glass, doors and lighting","Inspect doors, gaskets, glass heaters, anti-sweat controls and lighting.","Each visit","No damaged glass, seal or exposed wiring."],
["Temperature and controls","Record case/product temperatures, setpoint, ambient and defrost operation.","Each visit","Compare with product plan and OEM data."],
["Refrigeration circuit","Inspect circuit-specific leak indicators and record readings only under approved procedure.","Condition-based","No universal pressure or superheat target."]
]},
"ice-machine":{group:"Commercial refrigeration",label:"Commercial ice machine / flaker / nugget ice",tasks:[
["Water quality and filtration","Inspect water supply, filter, pressure/flow where specified, treatment and leak points.","Per OEM/site water plan","Filter and water treatment match OEM requirements."],
["Food-zone sanitation","Clean and sanitize bin, chute, water circuit and food-contact parts per exact sanitation procedure.","Per OEM / hygiene plan","Approved chemicals, contact time and rinse steps followed."],
["Evaporator and harvest","Inspect evaporator condition, harvest mechanism, curtain/probe and cycle sequence.","Per OEM schedule","No abnormal scale, damage or harvest fault."],
["Condenser and ventilation","Inspect condenser, fan, air filter and installation clearance.","Per OEM schedule","Heat rejection path clear."],
["Drain and bin","Inspect drain slope, air gap where required, bin switch, lid and overflow.","Each visit","Drainage unobstructed; bin protection operates."],
["Production verification","Record ice type, cycle/harvest times, ambient and water conditions, and production observation.","After service","Compare with exact model production chart; no generic output promise."]
]},
"rack":{group:"Commercial & industrial refrigeration",label:"Multiplex rack / parallel compressor system",tasks:[
["Plant condition and safety","Review work authorization, plant-room ventilation, emergency procedures, leak detection and access.","Before work / each visit","Site emergency plan available; hazards controlled."],
["Compressors and oil management","Inspect compressor condition, vibration, oil level/management, heaters and isolation valves.","Per OEM/site schedule","Record compressor identity and OEM limits; no assumed oil target."],
["Condenser / gas cooler","Inspect heat exchanger, fans, pumps, water circuit where fitted, controls and approach trend.","Per OEM schedule","Cleanliness and operation compared with design baseline."],
["Receivers, vessels and relief","Inspect vessel condition, supports, labels, relief devices and inspection status.","Statutory / OEM schedule","Qualified inspection; never isolate or obstruct relief path."],
["Circuit controls and safeties","Review suction groups, floating head, staging, defrost coordination, transducers and alarm history.","Each visit","Setpoints and safety settings match approved design."],
["Leak detection and refrigerant","Review leak detector status, logs, refrigerant inventory and repair history.","Site / legal schedule","Follow refrigerant-specific law and qualified-person procedures."],
["Trend and performance","Record circuit, compressor, suction/discharge conditions, superheat/subcooling and energy trend with conditions.","Trend-based","Compare each circuit to OEM/design data; do not apply generic limits."]
]},
"industrial-coldroom":{group:"Commercial & industrial refrigeration",label:"Industrial cold store / blast freezer / process room",tasks:[
["Insulated envelope","Inspect panels, vapor barrier, floor heating where fitted, doors, seals and pressure relief.","Each visit","No structural damage, trapped moisture or unsafe door."],
["Evaporators and defrost","Inspect coil banks, fans, guards, drains, defrost heaters/hot-gas valves and sequence.","Per OEM/site schedule","Defrost sequence and drainage verified against design."],
["Plant and compressors","Inspect compressor package, oil system, separators, vessels, pumps and vibration.","OEM / condition-based","Component-specific records and limits retained."],
["Refrigerant safety","Review gas detection, ventilation, emergency stops, relief discharge and response plan.","Each visit / statutory","Site-specific refrigerant risk plan current; qualified personnel only."],
["Controls and redundancy","Review PLC/BMS alarms, interlocks, standby equipment, power failure response and historian trends.","Each visit","Redundancy and alarms tested only under approved change control."],
["Thermal and process record","Record room/product temperatures, load, pull-down/defrost state and operating conditions.","Each visit","Compare with process specification and approved operating envelope."]
]},
"industrial-chiller":{group:"Commercial & industrial refrigeration",label:"Industrial process chiller / glycol package",tasks:[
["Heat exchangers and flow","Inspect evaporator/condenser, strainers, pumps, flow switches and fluid condition.","Per OEM/site schedule","Flow and fluid condition meet design/OEM requirements."],
["Compressors and oil","Inspect compressor package, oil system, vibration, heaters and operating history.","Per OEM schedule","Record per-compressor values and matched OEM limits."],
["Refrigerant circuit","Inspect vessels, piping, insulation, leak detection, relief devices and refrigerant inventory.","Qualified / statutory","No venting; pressure equipment and refrigerant rules followed."],
["Controls and safeties","Review controller, sensors, freeze protection, flow proving, trips and alarm history.","Each visit","Never bypass safeties; test under approved procedure."],
["Electrical and drives","Inspect MCC/VFD, terminals, motor cooling, grounding and protection under isolation.","Authorized inspection","Ratings transcribed per component; no live work unless authorized."],
["Performance and water quality","Record entering/leaving fluid temperatures, flow, load, ambient and approach trends.","Trend-based","Compare with design and OEM performance data."]
]},
"blast-chiller":{group:"Commercial refrigeration",label:"Blast chiller / shock freezer",tasks:[
["Cabinet and door","Inspect insulation, door gasket, latch, hinges, probe entry and panel seals.","Each visit","Door seals and probe ports intact."],
["Evaporator and airflow","Inspect evaporator, fans, guards, coil cleanliness and airflow path.","Per OEM schedule","No obstruction, abnormal ice or fan contact."],
["Condensate and defrost","Inspect pan, drain, trap, defrost controls and heater where fitted.","Each visit","Drain and defrost operate as designed."],
["Core probe and controls","Inspect probe, cable, calibration status, controller and cycle history.","Each visit","Probe condition and calibration traceable."],
["Cycle performance","Record product/core probe, cabinet temperature, load, cycle and time data.","Each cycle test","Compare with validated HACCP process and OEM cycle data."]
]},
"cooking-hot":{group:"Commercial kitchen equipment",label:"Fryer / pressure fryer",tasks:[
["Oil system and filtration","Inspect tank, drain valve, filter pan, pump, hoses, seals and oil return path.","Each visit","No oil leaks; filtration components correctly assembled."],
["Heating system","Inspect electric elements or gas burners, ignition, combustion air and exhaust path.","Qualified / OEM schedule","Heating system matches exact model and fuel configuration."],
["Temperature control","Verify controller/sensor condition and temperature indication using approved calibrated method.","Per OEM schedule","Compare with OEM tolerance; do not invent a universal tolerance."],
["High-limit and interlocks","Verify high-limit, door/pressure interlocks and other safety devices using OEM test procedure.","OEM schedule / authorized","Never bypass or defeat a safety control."],
["Pressure system where fitted","Inspect lid, gasket, locking mechanism, pressure relief and pressure-related components.","OEM / qualified schedule","Pressure vessel and safety devices handled only by qualified personnel."],
["Electrical / gas integrity","Inspect wiring, grounding, contactors or gas train/leak test by approved procedure.","Authorized inspection","No exposed conductors, gas leak or unapproved repair."]
]},
"cooking-oven":{group:"Commercial kitchen equipment",label:"Commercial oven / combi oven",tasks:[
["Cavity and door","Inspect cavity, racks, hinges, gasket, latch, glass and insulation.","Each visit","Door seals and closes correctly; no sharp/damaged surfaces."],
["Heating and combustion","Inspect electric elements or gas burners, ignition, flame supervision and venting.","Qualified / OEM schedule","Combustion checks by qualified personnel; no generic gas settings."],
["Steam and water system","Inspect water treatment, inlet, generator, descaling circuit, drain and steam seals where fitted.","Per OEM / water plan","Water quality and descaling chemicals follow OEM."],
["Fans and airflow","Inspect fan wheel, motor, guards, reversing sequence and circulation path.","Per OEM schedule","No rubbing, loose parts or abnormal vibration."],
["Sensors and controls","Review temperature probes, core probe, controller, recipes and fault history.","Each visit","Record calibration/reference instrument and deviations."],
["Safety and function","Verify door switches, overtemperature protection and approved operating sequence.","OEM / authorized","Do not bypass safety interlocks."]
]},
"cooking-range":{group:"Commercial kitchen equipment",label:"Range / griddle / charbroiler / salamander",tasks:[
["Cooking surface and structure","Inspect plate, grates, burners, reflectors, grease tray, welds and supports.","Each visit","No cracks, loose parts or unsafe grease accumulation."],
["Gas train or electric heat","Inspect valves, regulators, ignition, flame supervision or elements/contactors.","Qualified / OEM schedule","Fuel/electrical configuration matches exact model."],
["Temperature and controls","Verify thermostats, indicators and zone response using approved method.","Per OEM schedule","Compare with model-specific tolerance."],
["Ventilation and grease","Inspect hood interface, grease path, filters and exhaust/make-up air operation.","Site fire / hygiene plan","Do not operate where required ventilation or suppression is impaired."],
["Safety devices","Check flame-failure, high-limit, tip-over or other fitted protection per OEM.","OEM schedule","No safety device bypass."]
]},
"steam-kettle":{group:"Commercial kitchen equipment",label:"Steam kettle / tilting braising pan",tasks:[
["Vessel and jacket","Inspect vessel, jacket, welds, insulation, corrosion and pressure/temperature identification.","Each visit","No visible damage or unauthorized modification."],
["Pressure and relief","Inspect pressure gauge, relief valve, regulator and jacket pressure controls.","Qualified / statutory","Pressure equipment inspection and setpoints by authorized personnel."],
["Heat source","Inspect steam supply/condensate or electric/gas heating package and isolation.","Qualified / OEM schedule","No leaks; correct energy source and isolation."],
["Tilt and lid mechanism","Inspect trunnions, gearbox, handwheel/actuator, lid, hinges and safety stops.","Each visit","Movement controlled; no excessive play or damaged stops."],
["Controls and safety","Verify thermostat, low-water protection, interlocks and emergency controls per OEM.","OEM schedule","Never bypass low-water or pressure protection."]
]},
"warewasher":{group:"Commercial kitchen equipment",label:"Commercial dishwasher / glasswasher / pot washer",tasks:[
["Wash chamber and hygiene","Inspect chamber, curtains, racks, filters, strainers, spray arms and nozzles.","Each visit","No blocked jets or food debris; sanitation plan followed."],
["Wash and rinse systems","Inspect pumps, arms, rinse booster, pressure and flow components.","Per OEM schedule","Compare pressure/flow with model manual."],
["Heating and temperature","Record wash/rinse temperatures and booster/boiler status using calibrated method.","Each visit","Compare with validated sanitation plan and OEM; no invented threshold."],
["Chemical dosing","Inspect detergent/rinse aid containers, pumps, tubing, injection points and alarms.","Each visit","Correct chemical and concentration per supplier/site plan."],
["Drain and water treatment","Inspect drain pump, air gap where required, softener/filter and leaks.","Each visit","Drainage and water quality meet installation requirements."],
["Electrical and safety","Inspect door switches, heaters, wiring, grounding and emergency controls safely.","Authorized inspection","No exposed wiring or defeated interlock."]
]},
"food-prep":{group:"Commercial kitchen equipment",label:"Mixer / slicer / grinder / food processor",tasks:[
["Food-contact components","Inspect bowl, blade, attachments, guards, seals and product-contact surfaces.","Each visit","Cleanable, intact and assembled per OEM."],
["Drive and transmission","Inspect motor, gearbox, belt, couplings, bearings, lubrication and vibration.","Per OEM schedule","Lubricant and adjustment per exact manual."],
["Interlocks and guards","Inspect guard, bowl lock, lid switch, emergency stop and safe-start controls.","Each visit / OEM test","Machine must not run with guard/interlock defeated."],
["Electrical integrity","Inspect plug/isolator, cable, grounding, controls and signs of overheating.","Authorized inspection","No damaged cable or exposed conductor."],
["Functional check","Run approved unloaded/controlled test; record noise, vibration and speed/function.","After service","No abnormal operation; guards refitted."]
]},
"coffee":{group:"Commercial kitchen equipment",label:"Coffee / espresso machine",tasks:[
["Water treatment","Inspect inlet, filter, softener, bypass setting and leak points.","Per water plan","Water specification and cartridge match OEM."],
["Boiler and pressure","Inspect boiler, level control, pressure gauge, safety valve and insulation.","Qualified / OEM schedule","Pressure equipment serviced by authorized personnel."],
["Group heads and valves","Inspect gaskets, screens, solenoids, steam valves, hot-water tap and leaks.","Per OEM schedule","No steam/hot-water leaks or damaged seals."],
["Pump and hydraulics","Inspect pump, motor, pressure regulation and drain tray.","Per OEM schedule","Compare operating data with exact model manual."],
["Electrical and controls","Inspect heating elements, contactors, wiring, controller and grounding safely.","Authorized inspection","No overheating or exposed conductors."]
]},
"washer":{group:"Commercial laundry equipment",label:"Commercial washer / washer-extractor",tasks:[
["Door and interlocks","Inspect door, gasket, lock, locking feedback and emergency release per OEM test.","Each shift / OEM plan","Door cannot open or cycle start with unsafe door condition."],
["Water and drain","Inspect inlet hoses, valves, filters, chemical lines, drain valve/pump and leaks.","Each visit","No leaks, kinked hoses or blocked drain."],
["Drum, bearings and suspension","Inspect drum, bearings, seals, shock absorbers, springs, anchor bolts and vibration.","Per OEM schedule","No abnormal movement, noise or looseness."],
["Drive and motor","Inspect belt/direct drive, pulley, motor, inverter cooling and fault history.","Per OEM schedule","Drive condition and alignment meet exact manual."],
["Heating and process","Inspect electric/steam heating, temperature sensing, level sensing and program function.","Qualified / OEM schedule","Heating source and process settings match approved program."],
["Chemical dosing","Inspect dispenser, external pumps, tubing, injection points and chemical compatibility.","Each visit","No leaks or incompatible chemical connections."],
["Electrical and safety","Inspect grounding, disconnect, wiring, guards, emergency stop and safety circuit.","Authorized inspection","Do not bypass interlocks or operate without guards."]
]},
"dryer":{group:"Commercial laundry equipment",label:"Commercial / industrial tumble dryer",tasks:[
["Lint and airflow","Inspect lint screen, compartment, drum, exhaust duct, fan and make-up air path.","Per OEM / fire plan","Lint accumulation removed; airflow unobstructed."],
["Heating and combustion","Inspect gas burner/ignition/flame supervision or electric elements and contactors.","Qualified / OEM schedule","Combustion and venting checked by qualified personnel."],
["Drum and drive","Inspect drum, rollers, bearings, belt, motor, idlers and vibration.","Per OEM schedule","No abnormal noise, rubbing or belt damage."],
["Temperature and controls","Review temperature sensors, cycle control, overtemperature and airflow proving.","OEM schedule","Safety controls function; no defeated limit."],
["Exhaust and fire risk","Inspect exhaust termination, duct condition, access and fire/lint risk controls.","Site fire plan","No unsafe exhaust discharge or combustible lint buildup."],
["Electrical and gas safety","Inspect isolator, grounding, wiring and gas train under authorized procedure.","Authorized inspection","No leaks, heat damage or exposed conductors."]
]},
"ironer":{group:"Commercial & industrial laundry",label:"Flatwork ironer / press / finisher",tasks:[
["Roller / heated chest","Inspect roll/chest surface, padding, coverings, guards and heat distribution.","Per OEM schedule","No exposed damaged surface or unsafe hot zone."],
["Feed and hand protection","Inspect feed table, finger guard, emergency bar, foot controls and stop circuit.","Each visit / OEM test","All operator-protection devices work; never bypass."],
["Drive and bearings","Inspect chain, belt, gearbox, bearings, lubrication and vibration.","Per OEM schedule","Drive condition and lubrication match manual."],
["Heating and exhaust","Inspect steam/electric/gas heating, condensate return, insulation and ventilation.","Qualified / OEM schedule","No steam/gas leak or unsafe surface condition."],
["Scrapers and output","Inspect ribbons, tapes, scrapers, discharge and linen path.","Per OEM schedule","No entanglement, snagging or damaged guide."]
]},
"industrial-laundry":{group:"Commercial & industrial laundry",label:"Industrial laundry line / tunnel washer / press",tasks:[
["Line safety and interlocks","Review lockout points, emergency stops, guarding, access doors and line interlocks.","Before work / each visit","Safety chain and guarding verified; no bypass."],
["Process vessels and transfer","Inspect tunnel modules, doors, transfer mechanism, press and structural supports.","Per OEM schedule","No cracks, leaks, loose supports or unsafe movement."],
["Water, steam and chemicals","Inspect water, steam, condensate, dosing, recirculation, drains and leak containment.","Each visit","Chemical and utility connections labeled and leak-free."],
["Drive and mechanical train","Inspect motors, gearboxes, couplings, chains, bearings, vibration and lubrication.","Per OEM schedule","Use exact OEM lubricant, torque and adjustment data."],
["Controls and production","Review PLC/HMI alarms, recipes, sensors, process records and line synchronization.","Each visit","Changes controlled; no unauthorized safety logic edits."],
["Electrical and utilities","Inspect MCC/VFD, grounding, disconnects, compressed air and utility isolation.","Authorized inspection","Component ratings and isolation points documented."]
]},
"industrial-cooking-line":{group:"Industrial food production",label:"Industrial cooking line / batch kettle / bratt pan",tasks:[
["Vessel and pressure boundary","Inspect cooking vessel, jacket, welds, insulation, tilting supports, pressure/steam connections and identification.","Each visit","No cracks, leaks, unauthorized modifications or unverified pressure condition."],
["Heating and utilities","Inspect steam, gas or electric heating package, isolation, condensate return, burners/elements and ventilation.","Qualified / OEM schedule","Energy source and utility settings match exact OEM documentation."],
["Agitation and drive","Inspect agitator, scraper, gearbox, seals, bearings, guards and interlocks where fitted.","Per OEM schedule","No abnormal vibration, leakage, exposed drive or unsafe movement."],
["Temperature and process controls","Review product probes, vessel sensors, controller, recipe limits, batch records and alarm history.","Each batch / site plan","Compare to validated process and OEM procedure; no generic cooking limits."],
["Tilting, discharge and guarding","Inspect tilt actuator, discharge valve, lid, guards, emergency stops and safe access.","Each visit","Movement and discharge controls operate safely; guards/interlocks are intact."],
["Cleaning and hygiene","Inspect drainability, spray devices, product-contact surfaces and approved cleaning/sanitation records.","Per hygiene plan","Validated sanitation method and chemical/SDS requirements followed."]
]},
"industrial-oven":{group:"Industrial food production",label:"Industrial rack / rotary / conveyor oven",tasks:[
["Thermal chamber and insulation","Inspect chamber, doors, seals, insulation, racks, conveyor and structural supports.","Each visit","No damage, hot-gas leakage or unsafe access condition."],
["Heating and combustion","Inspect gas burner/ignition/flame supervision or electric heating elements, exhaust and combustion air.","Qualified / OEM schedule","Combustion and exhaust checks by qualified personnel using exact OEM limits."],
["Air circulation and drive","Inspect circulation fans, motors, belts, bearings, conveyor drive, chain tension and guards.","Per OEM schedule","Airflow and movement match design; no rubbing or exposed moving parts."],
["Temperature and process controls","Review zone sensors, product probes, controller, recipe, overtemperature limits and process records.","Each visit","Compare with validated product/process specification and OEM tolerance."],
["Safety systems","Test door interlocks, emergency stops, conveyor pull-cords, overtemperature and fire/suppression interfaces per approved procedure.","OEM / site safety plan","No bypassed safety circuit; fire protection remains available."],
["Cleaning and exhaust","Inspect crumb/grease collection, exhaust path, filters and cleanability.","Per hygiene / fire plan","No unsafe residue buildup or obstructed exhaust."]
]},
"industrial-food-processing":{group:"Industrial food production",label:"Industrial mixer / grinder / slicer / emulsifier / processing line",tasks:[
["Product-contact assembly","Inspect bowls, blades, augers, seals, hoppers, screens, product-contact surfaces and removable parts.","Each visit","Components are intact, traceable and assembled per OEM hygiene procedure."],
["Drive train and bearings","Inspect motors, gearboxes, couplings, belts, chains, lubrication and vibration.","Per OEM schedule","Correct OEM lubricant and adjustment; no abnormal noise or movement."],
["Guarding and safety controls","Inspect interlocked covers, access doors, emergency stops, safe-speed controls and restart prevention.","Each visit / OEM test","No machine operation with guard/interlock defeated."],
["Process utilities","Inspect hydraulic, pneumatic, vacuum, chilled-water or other fitted utilities and isolation points.","Per OEM schedule","No leaks; utility conditions meet exact machine requirements."],
["Controls and recipe integrity","Review PLC/HMI faults, speed/temperature settings, batch records and change history.","Each visit","Recipe and safety logic changes controlled and authorized."],
["Hygiene and cleanability","Inspect drainage, washdown rating, ingress protection, cleaning method and post-clean inspection.","Per sanitation plan","Do not expose non-rated components to washdown; approved chemicals used."]
]},
"industrial-dishwashing":{group:"Industrial food production",label:"Industrial flight / conveyor dishwasher and pot-wash line",tasks:[
["Conveyor and mechanical handling","Inspect conveyor, racks/carriers, drive, sprockets, chain, guides, curtains and jam protection.","Each visit","No damaged carriers, unsafe pinch points or abnormal drive behavior."],
["Wash and rinse circuits","Inspect pumps, spray headers, nozzles, filters, strainers, booster and recirculation circuits.","Per OEM schedule","Flow and pressure verified against exact model manual."],
["Thermal and sanitation controls","Record wash/rinse temperatures, chemical concentration and approved verification method.","Each shift / validated plan","Acceptance follows validated sanitation plan and local requirements; no generic limit assumed."],
["Chemical and water treatment","Inspect dosing pumps, chemical lines, softener, filtration, conductivity controls and leak containment.","Each visit","Correct chemicals and concentration per OEM and chemical supplier SDS."],
["Steam / electric heating","Inspect steam valves/traps or electric elements, contactors, temperature controls and insulation.","Qualified / OEM schedule","No steam/electrical leak or exposed hazardous surface."],
["Safety and line interlocks","Test guards, access-door switches, emergency stops, conveyor stop and drain/overflow protections.","OEM / site plan","No bypassed interlock; isolate before intrusive work."]
]},
"industrial-cip":{group:"Industrial food production",label:"Food-production clean-in-place (CIP) skid and wash system",tasks:[
["Tank and vessel integrity","Inspect solution tanks, lids, vents, level devices, supports, welds and identification.","Each visit","No leakage, corrosion damage or unauthorized modification."],
["Pumps and flow path","Inspect supply/return pumps, seals, strainers, valves, spray devices, pipework and flow instrumentation.","Per OEM schedule","Flow path and valve configuration match approved P&ID."],
["Chemical dosing and compatibility","Inspect chemical storage, dosing, concentration measurement, labels, bunding and SDS availability.","Each visit","Chemical identity, concentration and compatibility follow validated site procedure."],
["Temperature and process instrumentation","Review temperature, conductivity, flow, pressure, timing and recipe sensor calibration.","Per validation plan","Calibration and process limits trace to validated sanitation program."],
["Controls and sequence","Review PLC/HMI recipe, valve matrix, return verification, alarms and batch history.","Each cycle / site plan","No unauthorized recipe or safety-interlock change."],
["Drainage and effluent","Inspect drain, return recovery, spill containment, neutralization and waste discharge records.","Per environmental plan","Wastewater and chemical disposal meet site and local requirements."]
]},
"drycleaning":{group:"Commercial & industrial laundry",label:"Dry-cleaning machine / solvent recovery system",tasks:[
["Process containment","Inspect vessel, door seal, pipework, filters, pumps and secondary containment.","Each visit","No solvent leakage or uncontrolled vapor release."],
["Solvent and vapor safety","Review solvent identity, detection, ventilation, recovery and emergency response.","Each visit / statutory","Follow solvent-specific SDS, OEM and local environmental/fire rules."],
["Distillation and recovery","Inspect still, condenser, separator, temperature controls and residue handling.","Qualified / OEM schedule","No generic operating temperature or pressure assumed."],
["Filtration and waste","Inspect filter housing, cartridges, sludge handling and waste records.","Per OEM / environmental plan","Waste handled by approved procedure."],
["Electrical and ignition controls","Inspect hazardous-area equipment, bonding/grounding, interlocks and controls.","Authorized specialist","No non-rated equipment or ignition source introduced."]
]}
};
var COMMON=[
["Authorization and risk review","Confirm work order, asset, access, permit, hazards, stored energy, hot surfaces, pressure, chemicals and required PPE.","Before work","Stop if authorization, isolation or safe access is uncertain.","safety"],
["Isolation and zero-energy verification","Identify electrical, gas, steam, water, hydraulic, pneumatic, refrigerant and stored-energy sources; isolate and verify using site procedure.","Before intrusive work","Only authorized persons perform isolation; verify each relevant energy source.","safety"],
["Asset and component identity","Record unit tag, manufacturer, exact model/serial, installed options and separate component identities.","On onboarding / when changed","Transcribe from the correct plate; unknown values remain blank.","identity"],
["Nameplate and ratings","Capture voltage/range, phase, frequency, current ratings, power, refrigerant/charge or fuel/steam data as applicable.","On onboarding / when changed","Keep MCA/MOCP/RLA/LRA/FLA, motor ratings and measured current distinct; never infer.","identity"],
["Condition and housekeeping","Inspect enclosure, mounting, corrosion, leaks, vibration, cleanliness, service access and visible damage.","Each visit","Photograph and record defects; no unsafe operation.","condition"],
["Controls, alarms and records","Review controller settings, fault history, alarms, interlocks, maintenance history and calibration records.","Each visit","Do not change protected settings without approval.","controls"],
["Functional verification","Run only approved tests; record operating mode, load, ambient, product/process conditions, instrument and units.","After service / scheduled test","Compare with exact OEM data, validated process and site baseline; no universal limits.","performance"],
["Closeout and handback","Refit guards/panels, remove tools, restore approved configuration, clear temporary overrides and report outstanding defects.","Before handback","No safety device left bypassed; restrictions and follow-up documented.","closeout"]
];
function tasks(type){var f=F[type];if(!f)return[];return COMMON.concat(f.tasks.map(function(t){return[t[0],t[1],t[2],t[3],"equipment"]})).map(function(t,i){return{id:type+"-"+i,section:t[4],title:t[0],action:t[1],interval:t[2],acceptance:t[3]}})}
function families(){return Object.keys(F).map(function(id){return{id:id,group:F[id].group,label:F[id].label}})}
function summary(items){var r={total:items.length,pass:0,attention:0,na:0,not_checked:0};(items||[]).forEach(function(x){var s=x.status||"not_checked";if(Object.prototype.hasOwnProperty.call(r,s))r[s]++;else r.not_checked++});return r}
function validate(a){var e=[];if(!a||!F[a.equipmentType])e.push("Select a supported equipment family.");if(!a||!String(a.technician||"").trim())e.push("Technician name is required.");if(!a||!a.date)e.push("Inspection date is required.");if(!a||!String(a.site||"").trim())e.push("Site or asset location is required.");if(!a||!Array.isArray(a.items)||!a.items.length)e.push("Checklist items are missing.");return e}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function render(db){db=db||{};var groups={};families().forEach(function(f){(groups[f.group]=groups[f.group]||[]).push(f)});var opts=Object.keys(groups).map(function(g){return'<optgroup label="'+esc(g)+'">'+groups[g].map(function(f){return'<option value="'+f.id+'">'+esc(f.label)+'</option>'}).join("")+"</optgroup>"}).join("");var units=Array.isArray(db.units)?db.units:[],activeJobId=root.FieldKitJobSchema&&root.FieldKitJobSchema.getActiveJobId?root.FieldKitJobSchema.getActiveJobId(db):"",activeJob=activeJobId&&Array.isArray(db.jobs)?db.jobs.filter(function(j){return String(j.id)===String(activeJobId)})[0]:null,selectedUnitId=activeJob&&activeJob.unitId?String(activeJob.unitId):"";var hist=Array.isArray(db.equipmentAudits)?db.equipmentAudits.slice().sort(function(a,b){return String(b.date||"").localeCompare(String(a.date||""))}).slice(0,8):[];return'<h2>Refrigeration, Kitchen & Laundry Audit</h2><div class="c"><p class="m">Equipment-specific preventive-maintenance audit for residential, commercial and industrial refrigeration, foodservice and laundry assets. Generic checklist only: exact OEM IOM, approved site plan, food-safety plan, pressure-system rules and local law take precedence.</p><div class="fg2"><label class="m">Equipment family<select id="eka-type" onchange="fkEquipmentAuditFamilyChanged()"><option value="">Select equipment family</option>'+opts+'</select></label><label class="m">Registered asset<select id="eka-unit" onchange="fkEquipmentAuditUnitChanged()"><option value="">Manual asset entry</option>'+units.map(function(u){return'<option value="'+esc(u.id)+'"'+(String(u.id)===selectedUnitId?" selected":"")+'>'+esc(u.site||u.name||u.id)+'</option>'}).join("")+'</select></label><label class="m">Site / asset location<input id="eka-site" placeholder="Building, room, plant or line"></label><label class="m">Technician<input id="eka-tech" placeholder="Technician name"></label><label class="m">Inspection date<input id="eka-date" type="date" value="'+new Date().toISOString().slice(0,10)+'"></label><label class="m">Manufacturer<input id="eka-brand" placeholder="As printed on plate"></label><label class="m">Model number<input id="eka-model" placeholder="Exact model"></label><label class="m">Serial number<input id="eka-serial" placeholder="Exact serial"></label><label class="m">Asset / component tag<input id="eka-tag" placeholder="Site tag"></label><label class="m">OEM manual / revision / work order<input id="eka-ref" placeholder="Document number and revision"></label></div><h3>Nameplate and utility data</h3><p class="m">Record only printed or verified values. Multiple plates/components should be identified separately in notes.</p><div class="fg2"><label class="m">Voltage / range<input id="eka-voltage" placeholder="Exact plate wording"></label><label class="m">Phase<input id="eka-phase" placeholder="As printed"></label><label class="m">Frequency<input id="eka-frequency" placeholder="50 / 60 / 50/60 Hz"></label><label class="m">Current / component rating<input id="eka-current" placeholder="Rating type and component"></label><label class="m">Power / capacity<input id="eka-power" placeholder="Value, unit and rating condition"></label><label class="m">Refrigerant / charge<input id="eka-refrigerant" placeholder="Type, mass and unit if applicable"></label><label class="m">Fuel / steam / pressure data<input id="eka-utility" placeholder="Exact plate/manual data, if applicable"></label><label class="m">Water / chemical specification<input id="eka-water" placeholder="OEM/site requirement reference"></label></div><label class="m">Configuration, component plate IDs and operating context<textarea id="eka-notes" placeholder="Circuit/component identity, refrigerant type, heating source, line configuration, load, process and access restrictions..."></textarea></label><button class="b" onclick="fkEquipmentAuditBuild()">Load equipment checklist</button></div><div id="eka-checklist"><div class="c m">Select an equipment family to prepare the audit.</div></div>'+(hist.length?'<h3>Recent saved audits</h3>'+hist.map(function(a){var s=summary(a.items||[]);return'<div class="c"><b>'+esc(a.date)+' · '+esc(a.equipmentLabel||a.equipmentType)+'</b><div class="m">'+esc(a.site)+' · '+esc(a.technician)+'</div><p class="m">'+s.pass+' pass · '+s.attention+' attention · '+s.na+' N/A · '+s.not_checked+' not checked</p></div>'}).join(""):"")}
var draftType="",draftTasks=[];
function field(id){var e=typeof document!=="undefined"?document.getElementById(id):null;return e?e.value:""}
function familyChanged(){draftType=field("eka-type");draftTasks=[];var t=document.getElementById("eka-checklist");if(t)t.innerHTML='<div class="c m">Press Load equipment checklist to prepare the selected audit.</div>'}
function unitChanged(){var id=field("eka-unit"),db=root.DB||{},u=(db.units||[]).filter(function(x){return String(x.id)===String(id)})[0];if(!u)return;var m={"eka-site":u.site||u.name||"","eka-brand":u.brand||u.manufacturer||u.mfr||"","eka-model":u.model||"","eka-serial":u.serial||"","eka-tag":u.tag||u.assetTag||""};Object.keys(m).forEach(function(k){var e=document.getElementById(k);if(e&&m[k])e.value=m[k]})}
function build(){draftType=field("eka-type");draftTasks=tasks(draftType);var target=document.getElementById("eka-checklist");if(!target)return;if(!draftTasks.length){target.innerHTML='<div class="c bad">Select a supported equipment family.</div>';return}var groups=[["safety","Safety & authorization"],["identity","Asset identity and nameplate"],["condition","Condition"],["controls","Controls and records"],["performance","Functional performance"],["closeout","Closeout"],["equipment","Equipment-specific inspection"]];var html='<div class="c"><b>'+esc(F[draftType].label)+'</b><p class="m">Select Pass, Attention, N/A or Not checked for every task. Not checked is not a pass.</p>';groups.forEach(function(g){var a=draftTasks.filter(function(t){return t.section===g[0]});if(!a.length)return;html+="<h3>"+g[1]+"</h3>";a.forEach(function(t){html+='<div style="border-top:1px solid var(--ln);padding:9px 0"><b>'+esc(t.title)+'</b><div class="m">'+esc(t.action)+'</div><div class="m">Planning interval: '+esc(t.interval)+'</div><div class="m">Acceptance / record: '+esc(t.acceptance)+'</div><select data-eka-status="'+t.id+'"><option value="not_checked">Not checked</option><option value="pass">Pass</option><option value="attention">Attention / defect</option><option value="na">Not applicable</option></select><input data-eka-evidence="'+t.id+'" placeholder="Evidence, readings, defect reference (optional)"></div>'})});html+='<label class="m">Measured readings / process conditions<textarea id="eka-readings" placeholder="Include values, units, load, ambient, product/process conditions, instrument ID and calibration status."></textarea></label><label class="m">Defects, corrective actions and restrictions<textarea id="eka-defects" placeholder="Defect, risk, corrective action, parts, follow-up and operating restriction."></textarea></label><button class="b" onclick="fkEquipmentAuditSave()">Save equipment audit</button></div>';target.innerHTML=html}
function setStatus(id,value){if(!draftTasks.some(function(t){return t.id===id}))return;var e=document.querySelector('[data-eka-status="'+id+'"]');if(e&&["pass","attention","na","not_checked"].indexOf(value)>=0)e.value=value}
function save(){var items=draftTasks.map(function(t){var e=document.querySelector('[data-eka-evidence="'+t.id+'"]'),s=document.querySelector('[data-eka-status="'+t.id+'"]');return{id:t.id,section:t.section,title:t.title,action:t.action,interval:t.interval,acceptance:t.acceptance,status:s?s.value:"not_checked",evidence:e?e.value.trim():""}});var a={id:"eka-"+Date.now().toString(36),date:field("eka-date"),equipmentType:field("eka-type"),equipmentLabel:F[field("eka-type")]?F[field("eka-type")].label:"",unitId:field("eka-unit"),site:field("eka-site").trim(),technician:field("eka-tech").trim(),manufacturer:field("eka-brand").trim(),model:field("eka-model").trim(),serial:field("eka-serial").trim(),assetTag:field("eka-tag").trim(),manualReference:field("eka-ref").trim(),nameplate:{voltage:field("eka-voltage").trim(),phase:field("eka-phase").trim(),frequency:field("eka-frequency").trim(),current:field("eka-current").trim(),power:field("eka-power").trim(),refrigerant:field("eka-refrigerant").trim(),utility:field("eka-utility").trim(),water:field("eka-water").trim()},notes:field("eka-notes").trim(),readings:field("eka-readings").trim(),defects:field("eka-defects").trim(),items:items,summary:summary(items),savedAt:new Date().toISOString(),checklistVersion:"1.0.0"};var errors=validate(a);if(errors.length){alert(errors.join("\n"));return false}if(!root.DB){alert("Local database unavailable; audit was not saved.");return false}root.DB.equipmentAudits=Array.isArray(root.DB.equipmentAudits)?root.DB.equipmentAudits:[];var jobSchema=root.FieldKitJobSchema,activeJobId=jobSchema&&typeof jobSchema.getActiveJobId==="function"?jobSchema.getActiveJobId(root.DB):"",jobLink=null;if(activeJobId){a.jobId=activeJobId;try{jobLink=jobSchema.linkInspection(root.DB,activeJobId,{kind:"equipment",id:a.id,checklistVersion:a.checklistVersion})}catch(linkError){alert("Could not attach this equipment audit to the active job: "+linkError.message);return false}}root.DB.equipmentAudits.unshift(a);if(typeof root.save!=="function"||!root.save()){root.DB.equipmentAudits.shift();if(jobLink)jobSchema.rollbackInspection(jobLink);return false}alert("Equipment audit saved on this device.");if(typeof root.view==="function")root.view();return true}
return{version:"1.0.0",getFamilies:families,getChecklist:tasks,summarize:summary,validateAudit:validate,render:render,familyChanged:familyChanged,unitChanged:unitChanged,build:build,setStatus:setStatus,save:save,_families:F};
});
