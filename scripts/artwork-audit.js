"use strict";
// Asset inventory: counts only individual registered, existing portrait files.
// Run --complete to require 120/120 once the character art pass is finished.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
require("../src/content.js");require("../artwork/manifest.js");
const root=path.resolve(__dirname,".."),{content:C,assetManifest:M}=globalThis.Lucky;
const rows=[],issues=[],ids=new Set(C.heroes.map(h=>h.id)),hashes=new Map();
for(const h of C.heroes){
 const entry=M.characters?.[h.id]||{},portrait=entry.portrait||null;
 let status="placeholder",sha=null;
 if(portrait){
  const target=path.resolve(root,portrait);
  if(!target.startsWith(path.join(root,"artwork","characters","portraits")+path.sep)||!/^\.(webp|png|jpe?g)$/i.test(path.extname(target)))issues.push(h.id+": invalid portrait path");
  else if(!fs.existsSync(target))issues.push(h.id+": missing "+portrait);
  else{
   sha=crypto.createHash("sha256").update(fs.readFileSync(target)).digest("hex");
   if(hashes.has(sha))issues.push(h.id+": duplicate image bytes with "+hashes.get(sha));
   else{hashes.set(sha,h.id);status="illustrated";}
  }
 }
 if(entry.splash&&!fs.existsSync(path.resolve(root,entry.splash)))issues.push(h.id+": missing splash");
 rows.push({id:h.id,name:h.name,role:h.role,affinity:h.type,status,portrait,splash:entry.splash||null,sha});
}
for(const id of Object.keys(M.characters||{}))if(!ids.has(id))issues.push("Unknown character: "+id);
const illustrated=rows.filter(x=>x.status==="illustrated").length,missing=rows.filter(x=>x.status!=="illustrated");
const roles=[...new Set(rows.map(x=>x.role))].map(role=>({role,finished:rows.filter(x=>x.role===role&&x.status==="illustrated").length,total:rows.filter(x=>x.role===role).length}));
const report={total:rows.length,illustrated,remaining:missing.length,roles,issues,missing:missing.map(({id,name,role,affinity})=>({id,name,role,affinity}))};
if(process.argv.includes("--json"))console.log(JSON.stringify(report,null,2));
else{console.log("Character portraits: "+illustrated+"/"+rows.length+" ("+missing.length+" remaining)");console.table(roles);for(const h of missing)console.log("Missing: "+h.id+" · "+h.name);for(const issue of issues)console.error(issue);}
if(issues.length||process.argv.includes("--complete")&&missing.length)process.exitCode=1;
