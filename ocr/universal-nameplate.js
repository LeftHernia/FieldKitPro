/* FieldKit Pro Universal Nameplate Interpreter v1
 * OCR-independent interpretation layer. PaddleOCR supplies text + geometry;
 * this module maps evidence to candidate equipment fields without assuming a brand layout.
 * No network, AI, or manufacturer-specific template dependency.
 */
(function(root){
  "use strict";
  function clean(s){return String(s==null?"":s).toUpperCase().replace(/[|_]/g," ").replace(/\s+/g," ").trim();}
  function add(out,key,value,source){
    if(value==null||String(value).trim()==="")return;
    if(!out[key])out[key]={value:String(value).trim(),source:source||"text"};
  }
  function lineFromItems(items){
    if(!Array.isArray(items)||!items.length)return [];
    var a=items.filter(function(x){return x&&x.t&&Array.isArray(x.p)&&x.p.length>=4;}).map(function(x){
      var xs=x.p.map(function(p){return p[0];}),ys=x.p.map(function(p){return p[1];});
      return {t:String(x.t),x0:Math.min.apply(null,xs),x1:Math.max.apply(null,xs),
        y0:Math.min.apply(null,ys),y1:Math.max.apply(null,ys),h:Math.max(1,Math.max.apply(null,ys)-Math.min.apply(null,ys))};
    }).sort(function(a,b){return a.y0-b.y0;});
    var heights=a.map(function(x){return x.h;}).sort(function(x,y){return x-y;});
    var tol=(heights[Math.floor(heights.length/2)]||18)*0.72,rows=[];
    a.forEach(function(x){
      var best=null,dist=Infinity;
      rows.forEach(function(r){var d=Math.abs((r.y/r.n)-((x.y0+x.y1)/2));if(d<tol&&d<dist){best=r;dist=d;}});
      if(!best){best={y:0,n:0,items:[]};rows.push(best);}
      best.items.push(x);best.y+=((x.y0+x.y1)/2);best.n++;
    });
    return rows.sort(function(a,b){return a.y/a.n-b.y/b.n;}).map(function(r){
      return r.items.sort(function(a,b){return a.x0-b.x0;}).map(function(x){return x.t;}).join(" ");
    });
  }
  function extract(raw,items){
    var lines=String(raw||"").split(/\r?\n/).map(clean).filter(Boolean);
    var spatial=lineFromItems(items);
    // Use geometry-derived rows as additional evidence; do not discard engine text.
    spatial.forEach(function(x){if(lines.indexOf(x)<0)lines.push(x);});
    var all=clean(lines.join("\n")),out={},m;
    function match(re,key,transform){m=all.match(re);if(m)add(out,key,transform?transform(m[1]):m[1],"pattern");}
    // Identity fields: require explicit nearby labels; never guess model from arbitrary text.
    match(/(?:^|\b)(?:MODEL|MOD(?:EL)?\.?|MDL|M\/N|TYPE)\s*(?:NO\.?|NUMBER|#)?\s*[:=#-]?\s*([A-Z0-9][A-Z0-9./_-]{2,30})/m,"model");
    match(/(?:^|\b)(?:SERIAL(?:\s*(?:NO\.?|NUMBER|#))?|S\/N|S\.N\.?|SN|SER\.?)\s*[:=#-]?\s*([A-Z0-9][A-Z0-9./_-]{4,48})/m,"serial");
    // Electrical values can appear as label/value pairs or as compact table cells.
    match(/(?:VOLTAGE|VOLTS?|VAC|SUPPLY)\s*[:=#-]?\s*((?:\d{2,3}\s*[\/~\-]\s*){1,3}\d{2,3}|\d{2,3})\s*(?:VAC|V AC|V)?\b/,"volts",function(v){return v.replace(/\s+/g,"");});
    if(!out.volts){
      match(/\b((?:110|115|120|200|208|220|230|240|277|380|400|415|440|460|480)(?:\s*[\/~\-]\s*(?:110|115|120|200|208|220|230|240|277|380|400|415|440|460|480)){1,2})\s*(?:VAC|V AC|VOLTS?|V)\b/,"volts",function(v){return v.replace(/\s+/g,"");});
    }
    match(/(?:^|\b)(?:PHASES?|PH)\s*[:=#-]?\s*([13])\s*(?:PH(?:ASES?)?)?\b/m,"phase");
    if(!out.phase){match(/\b([13])\s*PH(?:ASES?)?\b/,"phase");}
    match(/(?:FREQUENCY|HERTZ)\s*[:=#-]?\s*(\d{2,3}\s*[-/]\s*\d{2,3}|\d{2,3})\s*(?:HZ)?\b/,"hz",function(v){return v.replace(/\s+/g,"");});
    if(!out.hz)match(/\b(\d{2,3}\s*[-/]\s*\d{2,3}|\d{2,3})\s*(?:HZ|HERTZ)\b/,"hz",function(v){return v.replace(/\s+/g,"");});
    if(!out.hz)match(/\\bHZ\\s*[:=#-]?\\s*(\\d{2,3}\\s*[-/]\\s*\\d{2,3}|\\d{2,3})\\b/,"hz",function(v){return v.replace(/\\s+/g,"");});
    match(/\bMCA\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"mca");
    match(/\bRLA\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"rla");
    match(/\bFLA\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"fla");
    match(/\bLRA\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"lra");
    match(/\b(?:MOP|MOCP|MAX(?:IMUM)?\s+OVERCURRENT\s+PROTECTION)\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"mop",function(v){return v+" A";});
    match(/\bMOTOR\s*(?:CURRENT|AMPS?|AMPERAGE)\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"motorCurrent",function(v){return v+" A";});
    match(/\b(?:HEATER|HEATING\s+ELEMENT)\s*(?:CURRENT|AMPS?|AMPERAGE)\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"heaterCurrent",function(v){return v+" A";});
    // Distinguish explicitly labelled MAX AMPS from generic running current.
    match(/\b(?:MAX(?:IMUM)?\s*(?:AMP(?:S|ERE)?|CURRENT)|AMP(?:S|ERE)?\s*MAX)\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A?\b/,"maxAmp",function(v){return v+" A";});
    if(!out.maxAmp)match(/\b(?:TOTAL\s*CURRENT|CURRENT\s*DRAW|AMPERAGE|AMP(?:S|ERE)?(?:\s*PER\s*(?:LINE|PHASE))?)\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*A\b/,"amps",function(v){return v+" A";});
    // Preserve printed wattage ranges; never reduce a range to one endpoint.
    m=all.match(/\b(\d+(?:[.,]\d+)?)\s*(KW|W)(?:ATTS?)?\s*[-–—/]\s*(\d+(?:[.,]\d+)?)\s*(KW|W)(?:ATTS?)?\b/);
    if(m){
      var powerToKW=function(value,unit){var n=Number(String(value).replace(",","."));if(unit==="W")n/=1000;if(!isFinite(n))return "";var text=n.toFixed(6).replace(/0+$/,"").replace(/\.$/,"");if(text.indexOf(".")<0)text+=".00";else if(text.split(".")[1].length<2)text+="0";return text;};
      var p1=powerToKW(m[1],m[2]),p2=powerToKW(m[3],m[4]);
      if(p1&&p2&&Number(p1)>0&&Number(p2)>=Number(p1))add(out,"powerKWRange",p1+"–"+p2+" kW","power-range");
    }
    match(/\b(?:INPUT\s*POWER|POWER\s*INPUT|RATED\s*POWER|TOTAL\s*POWER)\s*[:=#-]?\s*(\d{1,3}(?:[.,]\d+)?)\s*KW\b/,"powerKW",function(v){return v+" kW";});
    if(!out.powerKW)match(/\b(\d{1,3}(?:[.,]\d+)?)\s*KW\b/,"unclassifiedPowerKW",function(v){return v+" kW";});
    // Brand/manufacturer requires explicit label or a corporate suffix.
    // A standalone manufacturer label may be followed by a company name on the next line.
    // Reject numeric identifiers and other field labels rather than guessing.
    for(var li=0;li+1<lines.length&&!out.brand;li++){
      if(!/^(?:MANUFACTURER|MANUFACTURED BY|MADE BY|BRAND)\s*[:=#-]?$/.test(lines[li]))continue;
      var next=lines[li+1];
      if(/^[A-Z][A-Z &' .-]{2,48}$/.test(next)&&!/\b(?:MODEL|SERIAL|TYPE|VOLTAGE|PHASE|POWER|INPUT|CURRENT|MCA|RLA|FLA|LRA|MADE|COUNTRY)\b/.test(next))
        add(out,"brand",next,"manufacturer-next-line");
    }
    lines.forEach(function(line){
      var B=clean(line),bm=B.match(/\b(?:MANUFACTURER|MANUFACTURED\s*BY|MADE\s*BY|BRAND)\s*[:=#-]?\s*([A-Z][A-Z0-9&.' -]{1,48}?)(?=\s+(?:MODEL|MOD\.?|SERIAL|S\/N|MADE\s*IN|COUNTRY)|$)/);
      if(!bm)bm=B.match(/^([A-Z][A-Z0-9&.' -]{2,42}?)\s+(?:CORP(?:ORATION)?\.?|COMPANY|CO\.?|LTD\.?|LIMITED|INC(?:ORPORATED)?\.?|GMBH|S\.?A\.?|B\.?V\.?)\b/);
      if(bm)add(out,"brand",bm[1].trim().replace(/\s+/g," "),"manufacturer-line");
    });
    lines.forEach(function(line){m=clean(line).match(/\b(?:MADE\s*IN|COUNTRY\s*OF\s*ORIGIN|MANUFACTURED\s*IN)\s*[:=-]?\s*(UNITED STATES|SOUTH KOREA|HONG KONG|CZECH REPUBLIC|UNITED KINGDOM|CHINA|JAPAN|FRANCE|GERMANY|ITALY|SPAIN|MEXICO|CANADA|TAIWAN|POLAND|THAILAND|VIETNAM|INDIA|MALAYSIA|NETHERLANDS|BELGIUM|SWITZERLAND|SWEDEN|AUSTRIA|BRAZIL|USA|UK)\b/);if(m)add(out,"country",m[1].trim(),"line");});
    match(/\bBATCH(?:\s*(?:NO\.?|NUMBER|#))?\s*[:=#.\-]*\s*([A-Z0-9][A-Z0-9\-\/_]{3,30})\b/,"batch");
    match(/\b(?:REFRIGERANT|REF\.?)\s*[:=#-]?\s*(R[\s-]?\d{2,4}[A-Z]{0,2}|CO2|NH3|AMMONIA|PROPANE)\b/,"refrigerant",function(v){return v.replace(/\s+/g,"");});
    match(/\b(?:CHARGE|REFRIGERANT\s*CHARGE)\s*[:=#-]?\s*(\d+(?:[.,]\d+)?\s*(?:OZ|LBS?|KG|G))\b/,"charge");
    // Generic table-row patterns such as "220/380 VAC 3 PH 60 HZ 11 kW Max 18 Amp".
    lines.forEach(function(line){
      var L=clean(line);
      if(!out.volts){m=L.match(/\b((?:110|115|120|200|208|220|230|240|277|380|400|415|440|460|480)(?:\s*[\/~\-]\s*(?:110|115|120|200|208|220|230|240|277|380|400|415|440|460|480)){1,2})\s*(?:VAC|V AC|V)\b/);if(m)add(out,"volts",m[1].replace(/\s+/g,""),"table-row");}
      if(!out.phase){m=L.match(/\b([13])\s*PH(?:ASES?)?\b/);if(m)add(out,"phase",m[1],"table-row");}
      if(!out.hz){m=L.match(/\b(50|60|400)\s*(?:HZ|HERTZ)\b/);if(m)add(out,"hz",m[1],"table-row");}
      if(!out.maxAmp){m=L.match(/\bMAX(?:IMUM)?\s+(\d{1,3}(?:[.,]\d+)?)\s*A(?:MP(?:S|ERE)?)?\b/);if(m)add(out,"maxAmp",m[1]+" A","table-row");}
      if(!out.unclassifiedPowerKW){m=L.match(/\b(\d{1,3}(?:[.,]\d+)?)\s*KW\b/);if(m)add(out,"unclassifiedPowerKW",m[1]+" kW","table-row");}
    });
    out.readableLines=spatial.length?spatial:lines;
    return out;
  }
  var api={version:"1.1.0",extract:extract};
  root.FKUniversalNameplate=api;
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:this);
