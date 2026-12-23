"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");require("../artwork/manifest.js");require("../src/art.js");require("../src/cartography.js");
const {world:W,game:G,combat:B,content:C,art:A,cartography:D,assetManifest:M}=globalThis.Lucky;
const make=()=>{const s=G.fresh(12,0);G.chooseStarter(s,C.starters[1]);return s;};
test("expanding region bands form a gap-free signed grid and preserve the tutorial",()=>{
 const s=make();assert.deepEqual(W.region(s.seed,"0,0",s).bounds,{qMin:-6,qMax:6,rMin:-6,rMax:6,width:13,height:13,area:169});assert.equal(W.at(s.seed,3,0,s).poi.name,"Rootvault");
 for(const axis of ["q","r"])for(let i=-70;i<70;i++){const a=W.bandBounds(i,s,axis),b=W.bandBounds(i+1,s,axis);assert.equal(a.max+1,b.min);assert.ok(a.width>=13&&a.width<=35);for(const p of [a.min,a.center,a.max])assert.equal(W.regionId(axis==="q"?p:0,axis==="r"?p:0,s),axis==="q"?i+",0":"0,"+i);}
 assert.ok(W.region(s.seed,"7,7",s).bounds.area>W.region(s.seed,"1,1",s).bounds.area);assert.notEqual(W.region(s.seed,"2,2",s).bounds.width,W.region(s.seed,"2,2",s).bounds.height);
 assert.equal(W.region(s.seed,"1,0",s).min,5);assert.equal(W.region(s.seed,"2,0",s).min,9);
});
test("expanded regions keep every town, dungeon and wandering boss inside its own region",()=>{
 for(let seed=0;seed<16;seed++){const s=G.fresh(seed,0);for(const id of ["0,0","1,0","2,2","-5,3","8,-6","20,20"]){const r=W.region(seed,id,s);for(const p of [r.town,...r.dungeons])assert.equal(W.regionId(p.q,p.r,s),id);assert.equal(new Set([r.town,...r.dungeons].map(p=>W.key(p.q,p.r))).size,3);const boss=W.boss(s,id);assert.equal(W.regionId(boss.q,boss.r,s),id);assert.equal(W.at(seed,boss.q,boss.r,s).poi,null);s.moves+=8;const next=W.boss(s,id);assert.equal(W.regionId(next.q,next.r,s),id);}}
});
test("legacy geometry migration preserves referenced towns, quests, dungeons, patrols and charted cells",()=>{
 const s=make();s.worldLayout={version:1,legacyRadius:100};s.pos={q:39,r:-26};s.lastTown="town:3,-2";
 const oldTown=W.town(s.seed,s.lastTown,s),d=W.region(s.seed,"4,-3",s).dungeons[0];s.known={};W.reveal(s);s.known[W.key(d.q,d.r)]=true;s.conquered[d.id]=1;s.idle.queue=[d.id];s.boards[oldTown.id]={lastDawn:W.dawn(s),offers:[]};s.bossPatrols["4,-3"]={...W.boss(s,"4,-3"),moves:s.moves};
 const oldBoss=W.boss(s,"4,-3"),known=Object.keys(s.known).map(k=>{const [q,r]=W.parse(k);return W.at(s.seed,q,r,s);});
 delete s.worldLayout;const restored=G.deserialize(G.serialize(s),0);assert.equal(restored.worldLayout.legacyRadius,4);assert.deepEqual(W.town(s.seed,s.lastTown,restored),oldTown);assert.deepEqual(W.dungeon(s.seed,d.id,restored),d);assert.deepEqual(W.boss(restored,"4,-3"),oldBoss);
 for(const t of known)assert.deepEqual(W.at(s.seed,t.q,t.r,restored),t);
 assert.ok(W.region(s.seed,"5,0",restored).bounds.width>13);assert.deepEqual(G.deserialize(G.serialize(restored),0).worldLayout,restored.worldLayout);
});
test("region borders and atlas zoom follow the save-specific geometry",()=>{
 const s=make(),r=W.region(s.seed,"1,0",s),q=r.bounds.qMax,other=q+1;s.known[W.key(q,0)]=true;s.known[W.key(other,0)]=true;
 assert.equal(W.regionId(q,0,s),"1,0");assert.equal(W.regionId(other,0,s),"2,0");assert.ok(D.regionEdges(s,W.view(s,q,0),0,0,23).includes("region-boundary"));assert.equal(D.zoomStep(5,-1),3);assert.equal(D.zoomStep(3,-1),3);
});
test("painted landscapes, camp, wide showcase and icon registry have local paths",()=>{
 for(const id of ["stone","ash","mist","dungeon"])assert.ok(M.battleScenery[id].endsWith(".webp"));assert.ok(A.campLandscape(C.B.wood).includes("wayfarer-camp.webp"));assert.ok(A.showcase(C.H["duelist-ember"]).includes("wide-showcase"));assert.ok(A.skillArt("heal").includes("/icons/heal.svg"));assert.ok(A.uiIcon("gold").includes("/icons/gold.svg"));assert.ok(D.defs().includes("paint-mist"));assert.equal(Object.keys(M.characters).length,23);
});
