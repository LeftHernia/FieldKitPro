"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
function source(name){const at=html.indexOf("function "+name+"(");assert(at>=0,name+" must exist");const end=html.indexOf("\nfunction ",at+10);return html.slice(at,end<0?html.length:end)}
const store={},fields={v:{innerHTML:""},legalAgreeCheck:{checked:true},techEmail:{value:""},techName:{value:""},techSignInError:{textContent:""}};
const ctx={localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]},$:id=>fields[id]||null,view(){},tab:"home",String};
vm.createContext(ctx);vm.runInContext(source("localProfile")+"\\n"+source("validTechnicianEmail")+"\n"+source("legalGate")+"\n"+source("gateView")+"\n"+source("acceptLegal")+"\n"+source("saveTechnician")+"\n"+source("signOutLocal"),ctx);
assert.equal(ctx.validTechnicianEmail(" tech@example.com "),true);
assert.equal(ctx.validTechnicianEmail("not-an-email"),false);
assert.equal(ctx.legalGate(),false,"first run requires legal acceptance and local sign-in");
assert.equal(ctx.gateView(),true);assert.match(fields.v.innerHTML,/legal notices/);
ctx.acceptLegal();assert.equal(store.fk_legal_accept,"1");assert.equal(ctx.gateView(),true);assert.match(fields.v.innerHTML,/Technician sign in/);
fields.techEmail.value="bad";ctx.saveTechnician();assert.equal(store.fk_technician,undefined);assert.match(fields.techSignInError.textContent,/valid email/);
fields.techEmail.value=" Tech@Example.com ";fields.techName.value="Tech";ctx.saveTechnician();assert.equal(JSON.parse(store.fk_technician).email,"tech@example.com");assert.equal(ctx.legalGate(),true);assert.equal(ctx.gateView(),false,"returning valid local profile enters app");
ctx.signOutLocal();assert.equal(store.fk_technician,undefined);assert.equal(ctx.gateView(),true,"sign-out returns to local sign-in");
console.log("Email validator, first-run gate, returning session, and sign-out tests passed.");
