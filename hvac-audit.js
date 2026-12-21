/* FieldKit HVAC Audit v1
 * Generic, OEM-aware PM workflow. Manufacturer instructions always take precedence.
 * No operating limits or service intervals are invented by this module.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.FieldKitHVACAudit = api;
    root.hvacAuditFamilyChanged = api.familyChanged;
    root.hvacAuditUnitChanged = api.unitChanged;
    root.hvacAuditBuild = api.build;
    root.hvacAuditSetStatus = api.setStatus;
    root.hvacAuditSave = api.save;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this), function (root) {
  "use strict";

  var FAMILIES = {
    "self-contained": { label: "Self-contained / packaged room AC", tasks: [
      ["Cabinet & air path","Inspect cabinet panels, seals, corrosion, vibration and service clearances.","Each visit","No loose panels, blocked clearances or abnormal vibration."],
      ["Filter & evaporator","Inspect, clean or replace filter; inspect evaporator for dirt, icing and damage.","Per OEM/site schedule","Filter fitted correctly; coil clean and airflow unobstructed."],
      ["Condenser & fan","Clean condenser using approved method; inspect fan, guard, blade and motor.","Per OEM/site schedule","Coil unobstructed; fan secure with no rubbing or abnormal noise."],
      ["Condensate","Inspect drain pan, drain outlet, trap and pump if fitted; verify drainage.","Each visit","No standing water, overflow, leaks or biological blockage."],
      ["Refrigeration circuit","Inspect accessible piping, insulation, service valves and evidence of oil/refrigerant leakage.","Each visit","No visible damage or leak indicators; do not top up without diagnosis."],
      ["Electrical & controls","Inspect disconnect, wiring, terminals, contactor, overload and controls under safe isolation.","Scheduled inspection","No overheating, looseness, damaged insulation or bypassed protection."],
      ["Functional test","Run in the permitted mode; record return/supply air temperatures, ambient conditions and operating current.","After service / scheduled test","Compare with OEM data and historical baseline; no universal delta-T or amp limit." ]
    ]},
    "mini-split": { label: "Mini-split / multi-split", tasks: [
      ["Indoor unit","Clean filters; inspect evaporator, blower wheel, louvers, casing and mounting.","Per OEM/site schedule","Air path clean; no abnormal noise, odor, water marks or loose mounting."],
      ["Drain system","Inspect drain pan, hose slope, insulation and condensate pump if fitted; perform controlled drain test.","Each visit","Free drainage with no leakage or backflow."],
      ["Outdoor unit","Inspect coil, fan, guard, base, corrosion, clearances and debris.","Per OEM/site schedule","Airflow unobstructed; fan secure and no coil damage."],
      ["Interconnecting pipework","Inspect line insulation, supports, flare/brazed joints and UV/mechanical damage.","Each visit","Insulation continuous; no oil staining or visible damage."],
      ["Electrical & communication","Inspect supply, isolators, terminals, interconnect wiring and communication fault history.","Scheduled inspection","Correct protective devices and wiring per matched model manual."],
      ["Inverter & controls","Review active/history fault codes; verify sensors, remote/controller and operating modes.","Each visit","No unexplained recurring faults; do not megger inverter electronics unless OEM permits."],
      ["Refrigerant circuit","Assess performance and leak indicators; use approved leak-detection method when warranted.","Condition-based / OEM schedule","No blind charging; use model-specific charge and commissioning procedure."],
      ["Performance test","Record indoor/outdoor conditions, mode, setpoint, return/supply temperatures and relevant service data.","After service / scheduled test","Compare against OEM performance tables and previous readings."]
    ]},
    "pacu": { label: "PACU / packaged air-conditioning unit", tasks: [
      ["Unit structure","Inspect base, panels, weather seals, lifting/support points and corrosion.","Each visit","No water ingress, structural damage or loose panels."],
      ["Filters & mixing section","Inspect filters, filter rack seals, outdoor/return air dampers and linkage.","Per OEM/site schedule","Filters seated; dampers move freely and seals intact."],
      ["Coils & drain","Inspect evaporator/condenser or water coils, drain pan, trap and access sections.","Per OEM/site schedule","Coils clean; drain flows and trap is correctly configured."],
      ["Fans & drives","Inspect supply/return/condenser fans, belts, sheaves, bearings, guards and vibration.","Scheduled inspection","Alignment/tension per OEM; no abnormal vibration or bearing noise."],
      ["Refrigeration circuits","Record circuit-specific pressures/temperatures where service ports and procedure permit; inspect leak evidence.","Condition-based / OEM schedule","Each circuit tracked separately; compare to OEM design conditions."],
      ["Electrical","Inspect each power circuit, compressor/fan ratings, terminals, contactors, overloads and protection.","Scheduled inspection","Circuit identity and ratings verified against actual nameplates and wiring diagram."],
      ["Controls & safeties","Test operating sequence, safeties, freeze protection, smoke/fire interface and alarms as authorized.","Scheduled functional test","Safety devices operate as designed; no defeated interlocks."],
      ["Heating section","If fitted, inspect electric heat stages or approved gas heat train, safeties and combustion venting.","Heating-season / OEM schedule","Only qualified personnel perform fuel/combustion work; readings within OEM limits."],
      ["Commissioning readings","Record airflow/static pressure, entering/leaving air or water temperatures, volts/amps and active alarms.","After service / scheduled test","Use model-specific design data; document test conditions."]
    ]},
    "rtu": { label: "Rooftop unit (RTU)", tasks: [
      ["Roof & curb","Inspect roof access, curb seal, flashing, supports, vibration isolation and water ingress.","Each visit","No unsafe access, damaged curb, roof leaks or loose supports."],
      ["Cabinet & panels","Inspect panels, hinges, latches, gaskets, corrosion and internal water marks.","Each visit","Panels secure; weather seals intact."],
      ["Filters & economizer","Inspect filters, rack bypass, outdoor/return dampers, linkage, actuator and economizer sensors.","Per OEM/site schedule","Correct filter fit; economizer operation follows control sequence."],
      ["Coils & condensate","Inspect evaporator/condenser coils, drain pan, trap, drain line and freeze protection.","Per OEM/site schedule","Coils clean; drains clear; no carryover or overflow."],
      ["Supply/exhaust fans","Inspect blower, belts, sheaves, bearings, motor base, guards and vibration.","Scheduled inspection","Alignment/tension per OEM; no rubbing or abnormal vibration."],
      ["Refrigeration circuits","Inspect each circuit, compressor mounting, piping, insulation and leak indicators.","Each visit / condition-based","Record circuit-specific readings; do not mix circuit values."],
      ["Electrical & disconnect","Inspect line/load terminals, disconnect, contactors, fuses/breakers, overloads and grounding.","Scheduled inspection","No heat damage or loose connections; verify against unit diagram/nameplate."],
      ["Gas heat (if fitted)","Inspect burner compartment, ignition, flame safeguard, gas train, venting and heat exchanger per OEM.","Heating-season / OEM schedule","Qualified gas technician only; no cracked heat exchanger, unsafe venting or gas leak."],
      ["Electric heat (if fitted)","Inspect elements, staging, airflow proving and high-limit protection per OEM.","Heating-season / OEM schedule","No damaged elements or bypassed limits; airflow interlocks work."],
      ["Controls & safeties","Review BAS alarms, smoke/fire shutdown, freeze stat, high/low pressure and fan interlocks.","Scheduled functional test","All safety functions verified and documented; never leave bypassed."],
      ["Performance","Record outdoor/return/supply conditions, static pressure, airflow evidence, voltage, current and stages.","After service / scheduled test","Compare with approved submittal and OEM performance data."]
    ]},
    "heat-pump": { label: "Air-source heat pump (split or packaged)", tasks: [
      ["Indoor/air handler","Inspect filter, indoor coil, blower, cabinet, drain and airflow path.","Per OEM/site schedule","Clean air path; drainage and airflow satisfactory."],
      ["Outdoor coil & fan","Inspect coil, fan, guard, base pan, defrost drainage and clearance.","Each visit","No obstruction, blade damage or blocked defrost drainage."],
      ["Reversing valve","Verify heating/cooling changeover and inspect wiring/coil; confirm no abnormal switching symptoms.","Seasonal / functional test","Correct mode transition per OEM sequence."],
      ["Defrost operation","Review defrost demand, sensor condition, termination and outdoor fan sequence under suitable conditions.","Heating-season / OEM schedule","Sequence matches model-specific logic; do not force test outside approved procedure."],
      ["Auxiliary heat","If fitted, inspect electric/gas auxiliary stages, airflow interlocks and high limits.","Heating-season / OEM schedule","Stages and safeties operate per OEM."],
      ["Refrigerant circuit","Inspect piping, insulation, joints and leak indicators; record circuit-specific data when appropriate.","Each visit / condition-based","No blind charging; use matched model charge and diagnostic procedure."],
      ["Electrical & controls","Inspect compressor/inverter supply, contactors, sensors, wiring and fault history.","Scheduled inspection","No overheating, damaged insulation or unresolved recurring alarms."],
      ["Seasonal performance","Record entering/leaving air, outdoor temperature, mode, stage, volts/amps and defrost events.","Heating and cooling seasonal checks","Compare with OEM performance tables at documented conditions."]
    ]},
    "air-handler": { label: "Air handling unit (AHU)", tasks: [
      ["Access & casing","Inspect access doors, seals, casing, supports, corrosion and internal cleanliness.","Each visit","No air/water leakage or loose access doors."],
      ["Filters","Inspect filter condition, fit, differential pressure where gauges exist and rack bypass.","Per site/OEM schedule","Correct filter grade and fit; record pressure drop."],
      ["Coils & drain pan","Inspect heating/cooling coils, fins, headers, valves, pan, trap and drain.","Per site/OEM schedule","Coils clean; no leaks, corrosion or standing water."],
      ["Fans & bearings","Inspect fan wheel, shaft, bearings, guards, vibration and alignment.","Scheduled inspection","No rubbing, abnormal noise or excessive vibration."],
      ["Belts & drives","Inspect belt wear/tension, sheaves, coupling, motor base and VFD.","Scheduled inspection","Settings and alignment per OEM; guards restored."],
      ["Dampers & actuators","Inspect outside/return/exhaust dampers, linkages, seals and actuator travel.","Scheduled functional test","Full commanded travel; correct fail position."],
      ["Electrical & controls","Inspect motor starter/VFD, disconnect, wiring, safeties, sensors and BAS points.","Scheduled inspection","No loose/overheated terminations; sensors checked against calibrated reference."],
      ["Airside performance","Record filter DP, fan speed, static pressure, airflow evidence and entering/leaving temperatures.","After service / scheduled test","Compare with design and trend baseline."]
    ]},
    "vrf": { label: "VRF / VRV system", tasks: [
      ["Indoor units","Inspect filters, coils, fans, drain pans, pumps, louvers and mounting across sampled/all units per plan.","Per OEM/site schedule","No blocked airflow, leaks or abnormal noise."],
      ["Outdoor modules","Inspect module coils, fans, base, clearances, corrosion and service access.","Each visit","Airflow unobstructed; module condition acceptable."],
      ["Refrigerant network","Inspect branch selector/BC controllers, joints, supports, insulation and oil/refrigerant leak evidence.","Each visit","No visible damage; network configuration matches approved design."],
      ["Controls & addressing","Review central controller, addressing, communications, schedules and alarm history.","Each visit","All indoor units accounted for; no unexplained communication faults."],
      ["Inverter/compressor","Review manufacturer diagnostic data, operating frequency, temperatures and fault history.","Condition-based / OEM schedule","Use OEM service software and limits; do not infer charge from generic pressure targets."],
      ["Condensate","Check drains, pumps, float switches and insulation sweating at indoor units.","Per site/OEM schedule","No overflow, backflow or ceiling damage."],
      ["Electrical","Inspect isolators, module supplies, terminals, grounding and interconnect wiring.","Scheduled inspection","Verify each module/circuit against its own nameplate and wiring diagram."],
      ["System performance","Record representative indoor conditions, outdoor conditions, modes, alarms and manufacturer diagnostic summary.","Seasonal / after service","Use OEM commissioning/diagnostic procedure and retain export where possible."]
    ]},
    "make-up-air": { label: "Make-up air unit (MUA)", tasks: [
      ["Intake & filters","Inspect intake hood, bird screen, filters, dampers and weather protection.","Each visit","Intake clear; filters seated; no water ingress."],
      ["Fan & drive","Inspect blower, belts, sheaves, bearings, guards, vibration and motor.","Scheduled inspection","No abnormal vibration/noise; drive set per OEM."],
      ["Heating section","If gas-fired, inspect burner, ignition, flame safeguard, gas train and venting; if electric/hydronic, inspect elements/coil.","Heating-season / OEM schedule","Qualified personnel only; safeties and airflow proving verified."],
      ["Dampers & interlocks","Check OA damper, actuator, hood/exhaust interlock and building pressure sequence.","Scheduled functional test","Correct sequence and fail position; no unsafe negative/positive pressure condition."],
      ["Electrical & controls","Inspect disconnect, motor starter/VFD, sensors, freeze protection and alarms.","Scheduled inspection","No bypassed safety or damaged wiring."],
      ["Airflow & balance","Record supply airflow/static pressure, discharge temperature and linked exhaust operation.","After service / seasonal","Compare to approved balance report and design intent."]
    ]},
    "precision-ac": { label: "Precision / computer-room AC (CRAC/CRAH)", tasks: [
      ["Room & redundancy","Verify active/standby status, alarms, setpoints and cooling coverage; inspect room conditions.","Each visit","No unacknowledged critical alarms; redundancy status recorded."],
      ["Filters & coils","Inspect filters, evaporator/condenser or chilled-water coil and air path.","Per OEM/site schedule","Correct filter fit; coils clean and airflow unobstructed."],
      ["Fans & drives","Inspect EC fans/VFDs, bearings, guards, vibration and fan failure alarms.","Scheduled inspection","Fan status and speed feedback agree with controller."],
      ["Condensate/humidification","Inspect drain, trap, pump, humidifier canister/cylinder, water supply and scale management if fitted.","Per OEM/site schedule","No leaks; humidification system maintained per OEM water-quality requirements."],
      ["Refrigeration/water circuit","Inspect refrigerant leak indicators or chilled-water valves, strainers, flow and insulation.","Each visit","Circuit values compared to OEM limits; no unauthorized adjustments."],
      ["Electrical & controls","Inspect dual feeds where fitted, breakers, terminals, sensors, alarms and network/BMS integration.","Scheduled inspection","Power path and alarm reporting verified without disrupting critical load."],
      ["Performance & resilience","Record return/supply temperature, humidity, airflow, load, alarms and standby transfer test if authorized.","Scheduled / approved test window","Use site change-control and OEM procedures; never interrupt critical cooling without authorization."]
    ]},
    "ptac": { label: "PTAC / PTHP", tasks: [
      ["Sleeve & cabinet","Inspect wall sleeve, grille, seals, chassis fit, corrosion and water ingress.","Each visit","Unit secure; no gaps or water entry."],
      ["Filters & coils","Clean filter; inspect indoor/outdoor coils and fan wheel.","Per OEM/site schedule","Airflow unobstructed; coil clean."],
      ["Condensate","Inspect base pan, drain path and condensate management arrangement.","Each visit","No overflow or leakage into occupied space."],
      ["Electrical & controls","Inspect cord/plug or hardwire connection, receptacle/disconnect, terminals and controller.","Scheduled inspection","No overheated plug/receptacle, damaged cord or loose terminals."],
      ["Heat pump / resistance heat","If fitted, verify changeover, outdoor fan, defrost and resistance heat stages per OEM.","Seasonal test","Heating stages and safeties operate as specified."],
      ["Performance","Record room/outdoor conditions, supply/return temperatures, operating mode and current.","After service / scheduled test","Compare with model-specific performance data."]
    ]},
    "ducted-split": { label: "Ducted split AC / split system", tasks: [
      ["Indoor section","Inspect filter rack, evaporator, blower, drain pan, trap and access panels.","Per OEM/site schedule","No bypass, coil fouling, water leakage or abnormal noise."],
      ["Outdoor section","Inspect condenser coil, fan, guard, base, mounting and clearances.","Each visit","Coil clear; fan secure; no obstruction."],
      ["Ductwork & insulation","Inspect accessible ducts, flexible connections, insulation, supports, leakage and dampers.","Scheduled inspection","No major leakage, crushed flex or damaged vapor barrier."],
      ["Refrigerant lines","Inspect suction/liquid line insulation, supports, joints and oil stains.","Each visit","No visible damage or leak evidence."],
      ["Electrical & controls","Inspect isolators, terminals, contactors, capacitors where fitted, overloads and thermostat/BMS.","Scheduled inspection","Components within OEM condition and ratings; no unsafe wiring."],
      ["Performance","Record return/supply temperatures, static pressure, airflow evidence, ambient and electrical readings.","After service / scheduled test","Compare with design and OEM data; no universal pass threshold."]
    ]},
    "water-source-hp": { label: "Water-source heat pump", tasks: [
      ["Airside","Inspect filter, coil, blower, cabinet, condensate pan and drain.","Per OEM/site schedule","Air path clean; drain clear."],
      ["Water circuit","Inspect hoses/piping, isolation valves, strainers, balancing valve, flow switch and leaks.","Each visit","No leaks; flow verified against unit requirements."],
      ["Heat exchanger","Inspect fouling/scaling indicators and entering/leaving water temperatures; follow OEM cleaning procedure.","Condition-based / OEM schedule","Approach/temperature difference evaluated against design and OEM limits."],
      ["Refrigeration circuit","Inspect compressor, piping and leak indicators; review fault history.","Condition-based","No blind charging or unapproved refrigerant work."],
      ["Electrical & controls","Inspect terminals, grounding, motor/compressor protection, thermostat and water safeties.","Scheduled inspection","Correct interlocks; no bypassed flow/low-temperature protection."],
      ["Performance","Record EWT/LWT, water flow evidence, entering/leaving air, volts/amps and mode.","After service / seasonal","Compare with approved selection data and baseline."]
    ]}
  };

  var COMMON = [
    ["Work authorization & hazard review","Confirm asset identity, work order, access permission, hazards, roof/ladder controls and required permits before work.","Before work","Work scope and hazards reviewed; stop if access or authorization is unsafe.","safety"],
    ["Electrical isolation","Identify all sources including remote feeds, heaters, crankcase heaters and stored energy; apply site lockout/tagout and prove absence of voltage using approved procedure.","Before intrusive work","Isolation verified by authorized person; never rely on controller OFF.","safety"],
    ["Pressure / refrigerant safety","Identify refrigerant and pressure hazards; use appropriate PPE, recovery equipment and legally authorized personnel.","Before refrigerant work","No venting; recovery and handling comply with applicable law and OEM procedure.","safety"],
    ["Visual condition","Inspect cabinet, mounting, corrosion, vibration, water ingress, access panels and service clearances.","Each visit","Defects photographed and recorded; no loose or unsafe components.","general"],
    ["Nameplate & configuration","Capture unit and component nameplates; verify model, serial, voltage, phase, frequency, refrigerant and installed options.","At onboarding / when changed","Transcribe exactly; unknown or illegible fields remain unknown and are flagged.","identity"],
    ["Filters & airflow","Inspect filters, racks, bypass, intake/exhaust paths and accessible obstructions.","Per OEM/site schedule","Correct filter specification and fit; record condition/pressure drop where available.","airside"],
    ["Coils & heat exchangers","Inspect accessible coils/heat exchangers for fouling, fin damage, corrosion, leaks and airflow/water-side obstruction.","Per OEM/site schedule","Cleaning method compatible with coil and OEM instructions.","thermal"],
    ["Electrical condition","Inspect visible wiring, terminals, disconnects, protective devices, grounding and signs of overheating under safe conditions.","Scheduled inspection","No exposed conductors, heat damage, loose connections or defeated protection.","electrical"],
    ["Controls & alarms","Review controller/BMS alarm history, sensor condition, setpoints and control sequence.","Each visit","Record unresolved alarms; verify sensors with calibrated reference when needed.","controls"],
    ["Functional verification","Run only approved operating tests; record ambient/entering/leaving conditions, operating mode and relevant readings.","After service / scheduled test","Compare to OEM data, commissioning baseline and trend; do not use generic limits.","performance"],
    ["Closeout & handback","Restore guards/panels, remove tools, clear temporary overrides, confirm safeties enabled and explain defects to responsible person.","Before handback","No safety device left bypassed; outstanding defects and restrictions documented.","closeout"]
  ];

  function allTasks(type) {
    var family = FAMILIES[type];
    if (!family) return [];
    var tasks = COMMON.concat(family.tasks.map(function (t, i) {
      return [t[0], t[1], t[2], t[3], "equipment"];
    }));
    return tasks.map(function (t, i) {
      return { id: type + "-" + i, section: t[4], title: t[0], action: t[1], interval: t[2], acceptance: t[3] };
    });
  }

  function getFamilies() {
    return Object.keys(FAMILIES).map(function (key) {
      return { id: key, label: FAMILIES[key].label };
    });
  }

  function getChecklist(type) {
    return allTasks(type);
  }

  function summarize(items) {
    var result = { total: items.length, pass: 0, attention: 0, na: 0, not_checked: 0 };
    items.forEach(function (item) {
      var s = item.status || "not_checked";
      if (Object.prototype.hasOwnProperty.call(result, s)) result[s] += 1;
      else result.not_checked += 1;
    });
    return result;
  }

  function validateAudit(audit) {
    var errors = [];
    if (!audit || !audit.equipmentType || !FAMILIES[audit.equipmentType]) errors.push("Select a supported equipment family.");
    if (!audit.technician || !String(audit.technician).trim()) errors.push("Technician name is required.");
    if (!audit.date) errors.push("Inspection date is required.");
    if (!audit.site || !String(audit.site).trim()) errors.push("Site or asset location is required.");
    if (!Array.isArray(audit.items) || !audit.items.length) errors.push("Checklist items are missing.");
    return errors;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function render(db) {
    db = db || {};
    var familyOptions = getFamilies().map(function (f) {
      return '<option value="' + f.id + '">' + escapeHtml(f.label) + '</option>';
    }).join("");
    var units = Array.isArray(db.units) ? db.units : [];
    var unitOptions = '<option value="">Manual asset entry</option>' + units.map(function (u) {
      return '<option value="' + escapeHtml(u.id) + '">' + escapeHtml(u.site || u.name || u.id) + '</option>';
    }).join("");
    var history = Array.isArray(db.hvacAudits) ? db.hvacAudits.slice().sort(function (a,b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    }).slice(0, 8) : [];
    return '<h2>HVAC Audit</h2>' +
      '<div class="c"><p class="m">Equipment-specific preventive-maintenance audit. Use the exact OEM installation/operation/maintenance manual, approved site plan and applicable regulations for intervals, limits and procedures. This generic checklist is not an OEM substitute.</p>' +
      '<div class="fg2"><label class="m">Equipment family<select id="hva-type" onchange="hvacAuditFamilyChanged()"><option value="">Select equipment family</option>' + familyOptions + '</select></label>' +
      '<label class="m">Registered asset<select id="hva-unit" onchange="hvacAuditUnitChanged()">' + unitOptions + '</select></label>' +
      '<label class="m">Site / asset location<input id="hva-site" placeholder="Building, floor, room or roof location"></label>' +
      '<label class="m">Technician<input id="hva-tech" placeholder="Technician name"></label>' +
      '<label class="m">Inspection date<input id="hva-date" type="date" value="' + new Date().toISOString().slice(0,10) + '"></label>' +
      '<label class="m">Manufacturer<input id="hva-brand" placeholder="As printed on nameplate"></label>' +
      '<label class="m">Model number<input id="hva-model" placeholder="Exact model number"></label>' +
      '<label class="m">Serial number<input id="hva-serial" placeholder="Exact serial number"></label>' +
      '<label class="m">Asset / unit tag<input id="hva-tag" placeholder="Site asset ID"></label>' +
      '<label class="m">OEM manual / work order reference<input id="hva-reference" placeholder="Manual number, revision, URL or work order"></label></div>' +
      '<label class="m">Scope, operating conditions and notes<textarea id="hva-notes" placeholder="Operating mode, ambient conditions, installed options, access restrictions..."></textarea></label>' +
      '<button class="b" onclick="hvacAuditBuild()">Load equipment checklist</button></div>' +
      '<div id="hva-checklist"><div class="c m">Select an equipment family to load its inspection tasks.</div></div>' +
      (history.length ? '<h3>Recent saved audits</h3>' + history.map(function (a) {
        var sum = summarize(a.items || []);
        return '<div class="c"><b>' + escapeHtml(a.date) + ' · ' + escapeHtml(a.equipmentLabel || a.equipmentType) + '</b><div class="m">' + escapeHtml(a.site) + ' · ' + escapeHtml(a.technician) + '</div><p class="m">' + sum.pass + ' pass · ' + sum.attention + ' attention · ' + sum.na + ' N/A · ' + sum.not_checked + ' not checked</p></div>';
      }).join("") : "");
  }

  var draftType = "";
  var draftTasks = [];
  var draftStatus = {};

  function field(id) {
    var el = typeof document !== "undefined" ? document.getElementById(id) : null;
    return el ? el.value : "";
  }

  function familyChanged() {
    draftType = field("hva-type");
    draftTasks = [];
    draftStatus = {};
    var target = typeof document !== "undefined" ? document.getElementById("hva-checklist") : null;
    if (target) target.innerHTML = '<div class="c m">Press “Load equipment checklist” to prepare the selected audit.</div>';
  }

  function unitChanged() {
    var id = field("hva-unit");
    if (!id || !Array.isArray(root.DB && root.DB.units)) return;
    var u = root.DB.units.filter(function (x) { return String(x.id) === String(id); })[0];
    if (!u) return;
    var mapping = {
      "hva-site": u.site || u.name || "",
      "hva-brand": u.brand || u.manufacturer || "",
      "hva-model": u.model || "",
      "hva-serial": u.serial || u.serialNumber || "",
      "hva-tag": u.tag || u.assetTag || ""
    };
    Object.keys(mapping).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && mapping[id]) el.value = mapping[id];
    });
  }

  function build() {
    draftType = field("hva-type");
    draftTasks = getChecklist(draftType);
    draftStatus = {};
    var target = document.getElementById("hva-checklist");
    if (!target) return;
    if (!draftTasks.length) {
      target.innerHTML = '<div class="c bad">Select a supported equipment family first.</div>';
      return;
    }
    var groups = [
      ["safety","Safety & authorization"],
      ["identity","Asset identity"],
      ["general","General condition"],
      ["airside","Airside"],
      ["thermal","Heat transfer & condensate"],
      ["electrical","Electrical"],
      ["controls","Controls & alarms"],
      ["performance","Functional performance"],
      ["closeout","Closeout"],
      ["equipment","Equipment-specific inspection"]
    ];
    var html = '<div class="c"><b>' + escapeHtml(FAMILIES[draftType].label) + '</b><p class="m">For each item select Pass, Attention, N/A or Not checked. Record readings/evidence where applicable. Not checked is not a pass.</p>';
    groups.forEach(function (group) {
      var items = draftTasks.filter(function (t) { return t.section === group[0]; });
      if (!items.length) return;
      html += '<h3>' + group[1] + '</h3>';
      items.forEach(function (task) {
        html += '<div style="border-top:1px solid var(--ln);padding:9px 0">' +
          '<b>' + escapeHtml(task.title) + '</b>' +
          '<div class="m">' + escapeHtml(task.action) + '</div>' +
          '<div class="m">Planning interval: ' + escapeHtml(task.interval) + '</div>' +
          '<div class="m">Acceptance / record: ' + escapeHtml(task.acceptance) + '</div>' +
          '<select data-hva-status="' + task.id + '" onchange="hvacAuditSetStatus(this.dataset.hvaStatus,this.value)">' +
          '<option value="not_checked">Not checked</option><option value="pass">Pass</option><option value="attention">Attention / defect</option><option value="na">Not applicable</option></select>' +
          '<input data-hva-evidence="' + task.id + '" placeholder="Evidence, readings, defect reference (optional)"></div>';
      });
    });
    html += '<label class="m">Measured readings / test conditions<textarea id="hva-readings" placeholder="Record ambient, return/supply, voltage, current, static pressure, water temperatures, fault codes and instrument IDs as applicable. Include units and test conditions."></textarea></label>' +
      '<label class="m">Defects, corrective actions and restrictions<textarea id="hva-defects" placeholder="Record defect, risk, action, parts, follow-up and any operating restriction."></textarea></label>' +
      '<button class="b" onclick="hvacAuditSave()">Save HVAC audit</button></div>';
    target.innerHTML = html;
  }

  function setStatus(id, value) {
    if (!draftTasks.some(function (t) { return t.id === id; })) return;
    if (["pass","attention","na","not_checked"].indexOf(value) < 0) return;
    draftStatus[id] = value;
  }

  function save() {
    var items = draftTasks.map(function (task) {
      var evidenceEl = document.querySelector('[data-hva-evidence="' + task.id + '"]');
      var statusEl = document.querySelector('[data-hva-status="' + task.id + '"]');
      return {
        id: task.id, section: task.section, title: task.title, action: task.action,
        interval: task.interval, acceptance: task.acceptance,
        status: (statusEl && statusEl.value) || draftStatus[task.id] || "not_checked",
        evidence: evidenceEl ? evidenceEl.value.trim() : ""
      };
    });
    var audit = {
      id: "hva-" + Date.now().toString(36),
      date: field("hva-date"),
      equipmentType: field("hva-type"),
      equipmentLabel: FAMILIES[field("hva-type")] ? FAMILIES[field("hva-type")].label : "",
      unitId: field("hva-unit"),
      site: field("hva-site").trim(),
      technician: field("hva-tech").trim(),
      manufacturer: field("hva-brand").trim(),
      model: field("hva-model").trim(),
      serial: field("hva-serial").trim(),
      assetTag: field("hva-tag").trim(),
      manualReference: field("hva-reference").trim(),
      notes: field("hva-notes").trim(),
      readings: field("hva-readings").trim(),
      defects: field("hva-defects").trim(),
      items: items,
      summary: summarize(items),
      savedAt: new Date().toISOString(),
      checklistVersion: "1.0.0"
    };
    var errors = validateAudit(audit);
    if (errors.length) {
      if (typeof alert === "function") alert(errors.join("\n"));
      return false;
    }
    if (!root.DB) {
      if (typeof alert === "function") alert("FieldKit local database is unavailable. Audit was not saved.");
      return false;
    }
    root.DB.hvacAudits = Array.isArray(root.DB.hvacAudits) ? root.DB.hvacAudits : [];
    root.DB.hvacAudits.unshift(audit);
    if (typeof root.save !== "function" || !root.save()) {
      root.DB.hvacAudits.shift();
      return false;
    }
    if (typeof alert === "function") alert("HVAC audit saved on this device.");
    if (typeof root.view === "function") root.view();
    return true;
  }

  return {
    version: "1.0.0",
    getFamilies: getFamilies,
    getChecklist: getChecklist,
    summarize: summarize,
    validateAudit: validateAudit,
    render: render,
    familyChanged: familyChanged,
    unitChanged: unitChanged,
    build: build,
    setStatus: setStatus,
    save: save,
    _families: FAMILIES
  };
});
