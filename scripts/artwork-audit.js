"use strict";
// Only individual verified raster files count as finished. Combat pose
// overrides are optional; a full-body idle image is required for completion.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
require("../src/content.js");require("../artwork/manifest.js");
const root=path.resolve(__dirname,".."),{content:C,assetManifest:M}=globalThis.Lucky;
const rows=[],issues=[],ids=new Set(C.heroes.map(h=>h.id)),hashes=new Map();
const poseNames=new Set(["idle","attack","cast","guard","hurt","support","victory","fallen"]);
function verify(id,kind,file,folder){
 if(!file)return false;
 const target=path.resolve(root,file),parent=path.join(root,"artwork","characters",folder)+path.sep;
 if(!target.startsWith(parent)||!/^\.(webp|png|jpe?g)$/i.test(path.extname(target))){issues.push(id+": invalid "+kind+" path "+file);return false;}
 if(!fs.existsSync(target)){issues.push(id+": missing "+file);return false;}
 const sha=crypto.createHash("sha256").update(fs.readFileSync(target)).digest("hex"),prior=hashes.get(sha);
 if(prior&&prior.id!==id){issues.push(id+": repeated image bytes with "+prior.id+" ("+kind+")");return false;}
 if(prior&&prior.kind!==kind&&["portrait","battle"].includes(prior.kind)&&["portrait","battle"].includes(kind)){issues.push(id+": portrait and full-body use the same bytes");return false;}
 hashes.set(sha,{id,kind});return true;
}
for(const h of C.heroes){
 const entry=M.characters?.[h.id]||{},portrait=entry.portrait||null,battle=entry.battle||null;
 const p=verify(h.id,"portrait",portrait,"portraits"),b=verify(h.id,"battle",battle,"battle"),poses=[];
 if(entry.splash&&!fs.existsSync(path.resolve(root,entry.splash)))issues.push(h.id+": missing splash");
 if(entry.previousSplash&&!fs.existsSync(path.resolve(root,entry.previousSplash)))issues.push(h.id+": missing archived splash");
 if(entry.signature){const sig=entry.signature,target=path.resolve(root,sig.asset||"");if(!target.startsWith(path.join(root,"artwork","effects","characters")+path.sep)||path.extname(target)!==".svg"||!fs.existsSync(target))issues.push(h.id+": missing/invalid signature effect");if(!Array.isArray(sig.states)||sig.states.some(x=>!poseNames.has(x)))issues.push(h.id+": invalid signature states");}
 for(const [pose,file] of Object.entries(entry.poses||{})){
  if(!poseNames.has(pose)){issues.push(h.id+": unknown pose "+pose);continue;}
  if(verify(h.id,"pose:"+pose,file,"battle"))poses.push(pose);
 }
 rows.push({id:h.id,name:h.name,role:h.role,affinity:h.type,rarity:h.rarity,portrait:p,battle:b,poses,complete:p&&b,design:entry.design||null});
}
for(const id of Object.keys(M.characters||{}))if(!ids.has(id))issues.push("Unknown character: "+id);
const illustrated=rows.filter(x=>x.portrait).length,combat=rows.filter(x=>x.battle).length,paired=rows.filter(x=>x.complete).length,missing=rows.filter(x=>!x.complete);
const roles=[...new Set(rows.map(x=>x.role))].map(role=>({role,portraits:rows.filter(x=>x.role===role&&x.portrait).length,battle:rows.filter(x=>x.role===role&&x.battle).length,paired:rows.filter(x=>x.role===role&&x.complete).length,total:rows.filter(x=>x.role===role).length}));
const report={total:rows.length,illustrated,battleArt:combat,paired,remainingPortraits:rows.length-illustrated,remainingBattleArt:rows.length-combat,remainingPairs:missing.length,roles,issues,missing:missing.map(({id,name,role,affinity,rarity,portrait,battle})=>({id,name,role,affinity,rarity,portrait,battle}))};
if(process.argv.includes("--json"))console.log(JSON.stringify(report,null,2));
else{console.log("Character portraits: "+illustrated+"/"+rows.length+"; full-body battle artwork: "+combat+"/"+rows.length+"; complete pairs: "+paired+"/"+rows.length);console.table(roles);for(const h of missing)console.log("Missing: "+h.id+" · "+h.name+" · "+(!h.portrait?"portrait ":"")+(!h.battle?"battle art":""));for(const issue of issues)console.error(issue);}
if(issues.length||process.argv.includes("--complete")&&missing.length)process.exitCode=1;
