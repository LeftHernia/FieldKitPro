"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const workspace=fs.readFileSync(path.join(__dirname,"..","job-workspace.js"),"utf8");
const cases=[{"id":"Test3-Wodschow","raw":"Planetary mixer model model AR60/VL1\nMachine No. 60005010\nMotor kW 2,2 Moto Motor Amp 10,6\nPhases 1 Freq Frequency 60\nVoltage 220 Produ Production Year 2014\nNeutra Neutral N YES\nGreen/Yellow wire E low Wire EARTH\nProduced by\nA/S A/sWodschow &Co\nDK DK+4543442288\nA/s Wodschow lschow & Co.\nKirkebjerg Sop erg Sopark6\nDK-2605 Bron Brondby\nDenmark k\nPhone +4543 4543442288","expected":{"brand":"Wodschow","model":"AR60/VL1","serial":"60005010","volts":"220","hz":"60","amps":"10.6 A","kwm":"2.2","kwx":""}},{"id":"Test4-Sirman","raw":"MOD: STERILIZER STER UV16W UV16WNAP.Y14\n220 W W 70\nHz: 60 Kg Kg 10,90\n0,3P33 AN ANNO 2022/03\nSERIAL NO: do 60BBJC0294\nSIRMAN S.p.A .A. R\nV.Venezia,2\n35010 Marsango PD) Italy Italy\nPH1\nR\nSIRMA MAN\ne in ltaly","expected":{"brand":"Sirman","model":"UV16W","serial":"60BBJC0294","volts":"","hz":"60","amps":"","kwx":"0.07"}},{"id":"Test4-Sirman-contamination-raw","raw":"Planetary mixer mode model AR60/VL1\nMachine No. 60005010\nMotor kw 2,2 Mot Motor Amp 10,6\nPhases 1 Frec Frequency 60\nVoltage 220 Prod Production Year 2014\nNeutr Neutral N YES\nGreen/Yellow wire oW Wre EARTH\nProduced by\nA/S A/sWodschow&Co\nDK DK+4543442288\nA/s Wodscho schow &Co\nKirkebjerg So rg Sopark6\nDK-2605Bron Brondby\nDenmark\nPhone +4543 4543442288","expected":{"model":"AR60/VL1","serial":"60005010","volts":"220","hz":"60","amps":"10.6 A","kwm":"2.2","kwx":""}},{"id":"Test5-Bertos","raw":"BERTO'S SPA\nViale Spagna 12\n35020 Tribano (PD)ITALY ALY\nMOD:E9CP40 Matr:15352/68071\nkW:10\n380-415V3N~ CE\nIPX4\nHz:50/60 Made in ltaly","expected":{"brand":"Berto's","model":"E9CP40","serial":"15352/68071","volts":"380-415","hz":"50/60","kwx":"10"}},{"id":"Test6-Pitco","raw":"SERIALNUMBER PREFI PREFIX MODEL/MODELE/MODELO SUFFIX\nPitco Frialator,Inc. No DE SERIE E15DC016235 6235\nP.O.Box501 No DE SERIE SE14 S\nConcord.NH 03302-0501\n(603) 225-6684\nVOLTAGE AMPERAGE TUV NORO\nTENSION AMPERAGE NSE TUV NORD CER\nVOLTAJE AMPERIOS\n380/220V 25.8A eTeste\nINPUT FREQUENCY\nPOUVOIR FREQUENCE\nENTRADA FRECUENCIA INTENDED FO INTENDED FOR OTHER THAN HOUSEHOLD USE\n17kW NO SE RECOM 50/60 Hz NON DESTINE NON DESTINEAL'USAGE DOMESTIQUE\nNO SE RECOMIENDA PARA USO DOMESTICO\nNO.OFWIRES\nNO.DEFILS IPRATING\nNO.DEALAMBRES\n3N~+PE X4\nTO PUM\nJ14\nLI\nBLKWT\n16\nIDTOLI OR FO1\n200V-240V","expected":{"brand":"Pitco","model":"","serial":"E15DC016235","volts":"380/220","hz":"50/60","amps":"25.8 A","kwx":"17"}},{"id":"Test7-Hoshizaki","raw":"HOSHIZAKI ICE KI ICE MAKER\nMODELNUMBER 型号\nDCM-60KE\nPRODUCTNAME 产品名称 称 ICE MAKER 制冰机\nSUPPLYVOLTAGE 电流电压 压 220-230V 60Hz\nAMPERAGE 电流 1.9A\nREFRIGERANT 制冷剂 R134a/0.21 kg\n（GWP=1430,CO2=0.300t）\nINSULATION BLOWING GAS隔热发泡 AS隔热发泡剂 HFC-245fa.365mfc\nCLIMATIC CLASS 等级 T\nWEIGHT重量 47kg\nSERIALNUMBER 产品序列号 号 H10829B 10829R\nHermetically sealed refrigeration system ation system contains fluorinated\ngreenhouse gases.\nInsulated with foam blown with fluorinate ith fluorinated gases\nManufacturer:HOSHiZAKI E HIZAKI EUROPE LIMITED\n星崎欧洲有限公司\nTelford 70,Stafford Parl Stafford Park 7,Telford,Shropshire\nTF33BQUK K 英国制造\nTM\nWaterMark\nATS5200.105\nColCWM-022349","expected":{"brand":"Hoshizaki","model":"DCM-60KE","serial":"H10829B","volts":"220-230","hz":"60","amps":"1.9 A","clim":"T"}},{"id":"Test8-Vollrath","raw":"ELTING\nA VOLLRATHO COMPAN COMPANY\nFOODSERVICE SERVICE EQUIPMENT\nMODEL E131-3812YG2 SERIAL# 6647612P\n208-240 VOLTS 60 HZ PHY PH YOTAL CURRENT 12.0 AMPS\nREFRIGERANT DESIGN PRESSURE\n404A 32 ON HIGH 45 HIGH 450 PSIG LOW 215 PSIG\nH US NSE\nLISTED\nListed566N!ce Cream\nMaker","expected":{"brand":"Vollrath","model":"E131-3812YG2","serial":"6647612P","volts":"208-240","hz":"60","amps":"12.0 A"}},{"id":"Test9-Hoonved","raw":"HOONVED ALI SPA VIA UGO FOSCOLO1\n21040 VENEGONO SUPERIOREVA\nMod. HT 150 Ma Matr ILC059980614\n400V 3N  60Hz A. 63,9\nKW. M 2,03 KW. 37,0 kW max. 39,03\nPressione dinamica alimentazione idraulica Warm/Kald\nPression dynarnique aree d'eau min 2 bar=2 2 bar=200kPa Calda /Fredda\nDymamic pressure water supply Chaude /Froid 55°/12°C\nWarm/Cold\nDymamischer Druck yyassoreinlauf max 4 bar=4 X 4 bar=400kPa Caliente /Fria\nPression Dinamica Alimeniaction Hidrica\nPressione dinamica vapore saturo IP_X4\nPression dmanique apeur saturee min\nDyamic pressure satured suream\nDymamischer Druck gesaftigter Dampf max X A 80\nPression Dinamica#nor Saturado\nCE\n6H2E01200-56680","expected":{"brand":"Hoonved","model":"HT 150","serial":"ILC059980614","volts":"400","hz":"60","amps":"63.9 A","kwm":"2.03","kwx":"39.03"}}];
const parserStart=html.indexOf("function parsePlate(raw){"),parserEnd=html.indexOf("\n\nvar IMG=",parserStart);
assert(parserStart>=0&&parserEnd>parserStart,"production parser exists");
const BRANDS=["Wodschow","Sirman","Berto's","Pitco","Hoshizaki","Vollrath","Hoonved"];
const parse=Function("spaceOut","BR","lev","TYPES",html.slice(parserStart,parserEnd)+";return parsePlate;")(s=>s,BRANDS,()=>99,[]);
for(const c of cases){const out=parse(c.raw);for(const [key,value] of Object.entries(c.expected))assert.equal(String(out[key]||""),value,c.id+" "+key);}
const notesStart=html.indexOf("function formatPlateNotes(raw){"),notesEnd=html.indexOf("function organisePlateNotes()",notesStart);
const formatNotes=Function(html.slice(notesStart,notesEnd)+";return formatPlateNotes;")();
const grouped=formatNotes("1.9A\nREFRIGERANT R134a/0.21 kg");
assert.match(grouped,/ELECTRICAL & PROTECTION[\s\S]*1\.9A/,"1.9A stays in the electrical group");
assert.match(grouped,/REFRIGERATION[\s\S]*REFRIGERANT/,"refrigerant remains in the refrigeration group");
const infoMatch=html.match(/function unitAdditionalInformation\(u\)\{[^\n]*\}/);
assert(infoMatch,"three-way Additional Information fallback helper exists");
const info=Function(infoMatch[0]+";return unitAdditionalInformation;")();
assert.equal(info({additionalInformation:"new",otherNotes:"middle",notes:"old"}),"new");
assert.equal(info({otherNotes:"middle",notes:"old"}),"middle");
assert.equal(info({notes:"old"}),"old");
assert.match(html,/if\(tab!==\"units\"\|\|!\$\(\"f_site\"\)\)\{tab=\"units\";view\(\);\}/,"editUnit mounts Asset tab before field hydration");
assert.match(html,/EDIT_ID=u\.id;/,"editUnit sets EDIT_ID to the selected Asset id");
const editStart=html.indexOf("function editUnit(id){"),editEnd=html.indexOf("function cancelEdit()",editStart),editSource=html.slice(editStart,editEnd);
assert(editStart>=0&&editEnd>editStart);
assert(editSource.indexOf("tab=\"units\";view();")<editSource.indexOf("await iget(id)"),"Edit opens Asset before awaiting photo hydration");
assert.match(html,/if\(ab\)ab\.textContent="Update equipment record"/,"editing changes the save action label");
assert.match(html,/e\.value=k==="notes"\?unitAdditionalInformation\(u\):u\[k\]!=null\?String\(u\[k\]\):""/,"editing hydrates fields with the three-way Additional Information fallback");
assert.match(html,/el\.scrollIntoView\(\{behavior:"smooth",block:"center"\}\)/,"editing scrolls to the Asset form");
assert.match(html,/equipmentId:EDIT_ID\|\|\(sourceUnit&&sourceUnit\.id\)\|\|null/,"collectUnitReport links equipmentId");
assert.match(html,/ocrStatus:sourceUnit\?String\(sourceUnit\.ocrStatus\|\|""\):OCR_STATUS\|\|""/,"report uses stored/internal OCR status, not DOM text");
assert.doesNotMatch(html,/ocrStatus:sc\?\(sc\.textContent/,"report never scrapes the OCR DOM");
assert.match(html,/id=\"f_technicianNotes\"/,"Technician Note textarea is present");
const crossStart=html.indexOf("function crossRefFromNotes(silent){"),crossEnd=html.indexOf("var OCRW=null;",crossStart);
assert(crossStart>=0&&crossEnd>crossStart);
assert(!html.slice(crossStart,crossEnd).includes("technicianNotes"),"cross-reference logic never writes Technician Note");
const addStart=html.indexOf("async function addUnit()"),addEnd=html.indexOf("function vHome()",addStart);
const addSource=html.slice(addStart,addEnd);
assert(addSource.includes("_saveReports(")&&addSource.includes("collectUnitReport(rec,true)"),"Save equipment writes a linked registration report from the saved Asset snapshot");
assert.match(addSource,/reportType="equipment_registration"/,"equipment save creates the required registration report type");
assert.match(addSource,/equipmentId=id/,"equipment registration report links the saved Asset id");
assert.match(addSource,/Saved to Assets and Service Reports/,"equipment save confirms both destinations");
assert.match(html,/Start service report for this unit/,"saved Asset has a Work report handoff");
assert.match(workspace,/id=\"job_alsoSaveUnit\" type=\"checkbox\" checked/,"Work toggle defaults to checked");
assert.match(workspace,/onclick=\"saveWorkServiceReport\(\)\"/,"Work view has a one-tap report action");
assert.match(html,/function saveWorkServiceReport\(\)[\s\S]*?Add at least one service detail[\s\S]*?reports\.push\(report\)/,"Work action refuses empty reports and saves a linked report");
assert.match(workspace,/pending&&pending\.asset/,"Start report handoff selects the saved Asset");
assert.match(html,/function resetOCRState\(\)/,"atomic OCR reset exists");
const resetStart=html.indexOf("function resetOCRState(){"),resetEnd=html.indexOf("\nfunction scan(inp)",resetStart);
assert(resetStart>=0&&resetEnd>resetStart,"split reset function exists");
const resetSource=html.slice(resetStart,resetEnd);
assert.match(resetSource,/if\(EDIT_ID\)/,"existing Asset reset preserves confirmed form fields");
assert.match(resetSource,/rawOcr="";OCR_STATUS="";/,"existing Asset reset clears transient raw OCR and status buffers");
assert.match(resetSource,/preserve manual site and Technician Note/,"new Asset reset documents the retained manual fields");
assert.match(html,/function scan\(inp\)\{\s*var f=inp&&inp\.files&&inp\.files\[0\];if\(!f\)return;resetOCRState\(\);/,"scan resets state even for edited Assets");
assert.match(html,/function liveBC\(\)\{resetOCRState\(\);/,"barcode scan resets state before camera start");
assert.match(html,/setAttribute\("role","dialog"\)[\s\S]*?setAttribute\("aria-modal","true"\)/,"barcode overlay has modal dialog semantics");
assert.match(html,/e\.key==="Escape"/,"barcode overlay closes on Escape");
assert.match(html,/target&&target\.isConnected&&target\.focus/,"barcode overlay returns focus to its opener");
assert.match(html,/button\.g\{[^}]*min-height:44px/,"secondary buttons have 44px tap targets");
assert.match(html,/Camera images, barcode scans and OCR are processed in this browser/,"camera and upload controls have local processing notice");
assert.match(html,/Barcode\/QR frames are decoded locally/,"barcode action has a local processing notice");
function testWorkReportToggle(){
 const saveStart=html.indexOf("function saveWorkServiceReport(){"),saveEnd=html.indexOf("function _getReports()",saveStart);
 assert(saveStart>=0&&saveEnd>saveStart,"production Work report action exists");
 const saveSource=html.slice(saveStart,saveEnd);
 function setup(checked,hasDetails,saveOk){
  const asset={id:"asset_123",site:"Test kitchen",brand:"Vollrath",model:"E131-3812YG2"};
  const DB={units:[asset]},storage={fk_reports:"[]",fkp1:"previous-db"},alerts=[];
  const fields={job_asset:{value:"asset_123"},job_id:{value:"job_123"},job_alsoSaveUnit:{checked},jobReportStatus:{textContent:""}};
  ["complaint","condition","readings","diagnosis","work","parts","labor","restrictions","followup"].forEach((k,i)=>fields["job_"+k]={value:hasDetails&&i===0?"Compressor cycling complaint":""});
  const localStorage={getItem:k=>Object.prototype.hasOwnProperty.call(storage,k)?storage[k]:null,setItem:(k,v)=>storage[k]=String(v),removeItem:k=>delete storage[k]};
  const getUnit=id=>DB.units.find(x=>x.id===id)||null;
  const getReports=()=>JSON.parse(storage.fk_reports);
  const saveReports=items=>{storage.fk_reports=JSON.stringify(items);return true;};
  const save=()=>{storage.fkp1=JSON.stringify(DB);return saveOk;};
  const action=Function("$","unit","DB","localStorage","alert","collectUnitReport","_getReports","_saveReports","save","Date","JSON","String",saveSource+";return saveWorkServiceReport;")(
   id=>fields[id]||null,getUnit,DB,localStorage,msg=>alerts.push(msg),
   u=>({id:"report_123",createdAt:"2026-12-26T00:00:00.000Z",unit:{brand:u.brand}}),
   getReports,saveReports,save,Date,JSON,String);
  return {action,DB,storage,alerts,fields};
 }
 const on=setup(true,true,true);assert.equal(on.action(),true,"checked one-tap action saves");const onReports=JSON.parse(on.storage.fk_reports);assert.equal(onReports.length,1);assert.equal(onReports[0].equipmentId,"asset_123");assert.equal(onReports[0].jobId,"job_123");assert.equal(on.DB.units[0].lastServiceReportId,"report_123");
 const off=setup(false,true,true);assert.equal(off.action(),true,"unchecked action saves report only");assert.equal(JSON.parse(off.storage.fk_reports)[0].equipmentId,"asset_123");assert.equal(off.DB.units[0].lastServiceReportId,undefined,"unchecked toggle leaves Asset unchanged");
 const empty=setup(true,false,true);assert.equal(empty.action(),false,"empty report is rejected");assert.equal(JSON.parse(empty.storage.fk_reports).length,0,"empty report is not persisted");
 const failed=setup(true,true,false);assert.equal(failed.action(),false,"failed Asset write is reported");assert.equal(failed.storage.fk_reports,"[]","failed Asset write rolls report key back");assert.equal(failed.storage.fkp1,"previous-db","failed Asset write restores previous database key");
}
testWorkReportToggle();
assert.match(html,/function vSettings\(\)[\s\S]*?<h3>Version<\/h3>/,"Settings includes the Version section");
assert.match(html,/FIELDKIT_APP_VERSION/,"Version section displays the app version label");
assert.match(html,/FIELDKIT_BUILD_ID/,"Version section displays the build identifier");
assert.match(html,/id="versionOcrStatus"[^>]*role="status"[^>]*aria-live="polite"/,"Version section exposes accessible live OCR cache status");
assert.match(html,/Prepared "\+prepared\+"\/\+"\+paths\.length/,"OCR status reports prepared count");
assert.match(html,/Missing: "\+missing\.join\(", "\)/,"OCR status lists exact missing filenames");
assert.match(html,/window\.FIELDKIT_CACHE_VERSION/,"Version section reads the shared Service Worker cache constant");
assert.match(html,/cache\.match\(url,\{ignoreSearch:true\}\)/,"OCR readiness uses ignoreSearch cache matching");
assert.match(html,/function getOfflineOCRMissing\(\)[\s\S]*?caches\.open\(window\.FIELDKIT_CACHE_VERSION\)/,"OCR readiness and loader use the shared cache name");
assert.match(html,/if\(!navigator\.onLine\)[\s\S]*?getOfflineOCRMissing\(\)/,"offline OCR loader verifies the shared seven-file cache before script startup");
assert.match(html,/if\(existing&&existing!==value\)[\s\S]*?Barcode conflict/,"barcode conflict preserves confirmed values and displays a warning");

const settingsStart=html.indexOf("function vSettings(){"),settingsEnd=html.indexOf("\\nfunction setTheme(",settingsStart);
assert(settingsStart>=0&&settingsEnd>settingsStart,"Settings renderer source exists");
const renderSettings=Function("ls","localProfile","esc","window","setTimeout","checkOfflineOCR",html.slice(settingsStart,settingsEnd)+";return vSettings;")(
 ()=>null,()=>({}),value=>String(value),
 {FIELDKIT_APP_VERSION:"v58",FIELDKIT_CACHE_VERSION:"fieldkit-pro-v58-offline-ocr-preserve",FIELDKIT_BUILD_ID:"pr71-v58-offline-ocr-preserve"},
 ()=>{},()=>{}
);
const renderedVersion=renderSettings();
assert.match(renderedVersion,/App version: v58/,"Version section renders the app version");
assert.match(renderedVersion,/fieldkit-pro-v58-offline-ocr-preserve/,"Version section renders the Service Worker cache version");
assert.match(renderedVersion,/pr71-v58-offline-ocr-preserve/,"Version section renders the build identifier");
assert.match(renderedVersion,/versionOcrStatus/,"Version section renders live OCR cache status");
async function testEquipmentRegistrationSave(){
 const addStart=html.indexOf("async function addUnit(){"),addEnd=html.indexOf("function vHome()",addStart);
 assert(addStart>=0&&addEnd>addStart,"production addUnit() exists");
 const addSource=html.slice(addStart,addEnd);
 async function run(failReport){
  const storage={fkp1:JSON.stringify({units:[]}),fk_reports:"[]"},alerts=[];
  const fields={addUnitBtn:{disabled:false,textContent:""},f_site:{value:"Kitchen 1"},f_brand:{value:"Hoshizaki"},f_model:{value:"DCM-60KE"},f_serial:{value:"H10829B"},f_type:{value:"Ice machine"},f_pmIntervalVerified:{checked:false},startUnitReportBtn:{style:{display:"none"}}};
  const DB={units:[]};
  const localStorage={getItem:k=>Object.prototype.hasOwnProperty.call(storage,k)?storage[k]:null,setItem:(k,v)=>{storage[k]=String(v)},removeItem:k=>{delete storage[k]}};
  const sandbox={DB,KEY:"fkp1",EDIT_ID:"",FULL:"",IMG:"",PEND:false,ORIGINAL_FILE:null,ORIGINAL_MIME:"",ORIGINAL_NAME:"",OCR_STATUS:"",LAST_SAVED_ASSET_ID:"",window:null,navigator:{onLine:false},localStorage,
   $:id=>fields[id]||null,uid:()=>"asset_001",save:()=>{storage.fkp1=JSON.stringify(DB);return true;},
   _getReports:()=>JSON.parse(storage.fk_reports||"[]"),_saveReports:items=>{if(failReport)return false;storage.fk_reports=JSON.stringify(items);return true;},
   collectUnitReport:(rec,preferSource)=>({id:"report_001",equipmentId:null,unit:{brand:rec.brand,model:rec.model},status:"queued",sourceSnapshot:preferSource===true}),
   alert:m=>alerts.push(m),view:()=>{},Date,Math,JSON,String,Number,Array,Object,Promise};
  sandbox.window=sandbox;
  await vm.runInNewContext(addSource + String.fromCharCode(10) + "addUnit();",sandbox,{filename:"addUnit.js"});
  return {storage,alerts};
 }
 const success=await run(false),assetDb=JSON.parse(success.storage.fkp1),reports=JSON.parse(success.storage.fk_reports);
 assert.equal(assetDb.units.length,1,"Save equipment writes the Asset to fkp1");
 assert.equal(assetDb.units[0].id,"asset_001");
 assert.equal(reports.length,1,"Save equipment creates one linked report");
 assert.equal(reports[0].equipmentId,"asset_001");
 assert.equal(reports[0].reportType,"equipment_registration");
 assert.equal(reports[0].unit.brand,"Hoshizaki","registration report contains saved Asset identity");
 assert.equal(reports[0].unit.model,"DCM-60KE");
 assert.equal(reports[0].sourceSnapshot,true,"registration report reads the saved Asset snapshot");
 assert.ok(success.alerts.includes("Saved to Assets and Service Reports"));
 const failed=await run(true);
 assert.equal(JSON.parse(failed.storage.fkp1).units.length,0,"failed report write rolls back the Asset key");
 assert.equal(JSON.parse(failed.storage.fk_reports).length,0,"failed report write leaves Service Reports unchanged");
}
testEquipmentRegistrationSave().then(()=>console.log("Asset/service workflow, linked equipment registration, split OCR reset and all eight real plate regressions passed.")).catch(e=>{console.error(e);process.exitCode=1;});
