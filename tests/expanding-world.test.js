"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");require("../artwork/manifest.js");require("../src/art.js");require("../src/cartography.js");
const {world:W,game:G,combat:B,content:C,art:A,cartography:D,assetManifest:M}=globalThis.Lucky;
const make=()=>{const s=G.fresh(12,0);G.chooseStarter(s,C.starters[1]);return s;};
test("expanding region bands form a gap-free signed grid and preserve the tutorial",()=>{
 const s=make();s.worldLayout={version:1,legacyRadius:0};assert.deepEqual(W.region(s.seed,"0,0",s).bounds,{qMin:-6,qMax:6,rMin:-6,rMax:6,width:13,height:13,area:169});assert.equal(W.at(s.seed,3,0,s).poi.name,"Rootvault");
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
 const s=make();s.worldLayout={version:1,legacyRadius:0};const r=W.region(s.seed,"1,0",s),q=r.bounds.qMax,other=q+1;s.known[W.key(q,0)]=true;s.known[W.key(other,0)]=true;
 assert.equal(W.regionId(q,0,s),"1,0");assert.equal(W.regionId(other,0,s),"2,0");assert.ok(D.regionEdges(s,W.view(s,q,0),0,0,23).includes("region-boundary"));assert.equal(D.zoomStep(5,-1),3);assert.equal(D.zoomStep(3,-1),3);
});
test("painted landscapes, camp, wide showcase and icon registry have local paths",()=>{
 for(const id of ["stone","ash","mist","dungeon"])assert.ok(M.battleScenery[id].endsWith(".webp"));assert.ok(A.campLandscape(C.B.wood).includes("wayfarer-camp.webp"));assert.ok(A.showcase(C.H["duelist-ember"]).includes("wide-showcase"));assert.ok(A.skillArt("heal").includes("/icons/heal.svg"));assert.ok(A.uiIcon("gold").includes("/icons/gold.svg"));assert.ok(D.defs().includes("paint-mist"));assert.equal(Object.keys(M.characters).length,23);
});

test("irregular territories are connected, gap-free, deterministic and have actual area",()=>{
 for(let seed=0;seed<12;seed++){const s=G.fresh(seed,0);for(const id of ["1,0","-1,0","0,1","2,2","-3,4","8,-6","20,20"]){
  const cells=W.regionCells(seed,id,s),keys=new Set(cells.map(p=>W.key(p.q,p.r))),seen=new Set(),queue=[cells[0]];
  for(let i=0;i<queue.length;i++){const p=queue[i],k=W.key(p.q,p.r);if(seen.has(k))continue;seen.add(k);assert.equal(W.regionId(p.q,p.r,s),id);for(const [dq,dr] of W.dirs){const q={q:p.q+dq,r:p.r+dr},k2=W.key(q.q,q.r);if(keys.has(k2)&&!seen.has(k2))queue.push(q);}}
  const reg=W.region(seed,id,s);assert.equal(seen.size,cells.length);assert.equal(reg.bounds.area,cells.length);assert.ok(reg.bounds.area<=reg.bounds.width*reg.bounds.height);
  for(let q=reg.bounds.qMin;q<=reg.bounds.qMax;q++)for(let r=reg.bounds.rMin;r<=reg.bounds.rMax;r++)assert.equal(keys.has(W.key(q,r)),W.regionId(q,r,s)===id);
 }}
 const s=make();assert.ok(["2,2","3,1","4,-2"].some(id=>{const b=W.region(s.seed,id,s).bounds;return b.area<b.width*b.height;}));
});
test("review-version rectangular saves retain explored geometry when irregular regions are introduced",()=>{
 const s=make();s.worldLayout={version:1,legacyRadius:0};s.pos={q:45,r:25};W.reveal(s);const t=W.region(s.seed,W.regionId(s.pos.q,s.pos.r,s),s).town;s.lastTown=t.id;const old=Object.keys(s.known).map(k=>W.at(s.seed,...W.parse(k),s));const z=G.deserialize(G.serialize(s),0);assert.equal(z.worldLayout.version,3);assert.equal(z.worldLayout.legacyRadius,0);assert.deepEqual(W.town(s.seed,t.id,z),t);for(const cell of old)assert.deepEqual(W.at(s.seed,cell.q,cell.r,z),cell);
});

test("seeded growth produces random areas, dimensions and territories with noncontiguous scanlines",()=>{
 const sizes=new Set(),shapes=new Set();let branches=0;const early=[],late=[];
 for(let seed=0;seed<24;seed++){
  const s=G.fresh(seed,0);for(const id of ["2,2","3,1","-3,4","8,8","20,20"]){
   const cells=W.regionCells(seed,id,s),r=W.region(seed,id,s),rows=new Map(),cols=new Map();
   for(const p of cells){if(!rows.has(p.r))rows.set(p.r,[]);rows.get(p.r).push(p.q);if(!cols.has(p.q))cols.set(p.q,[]);cols.get(p.q).push(p.r);}
   const gaps=list=>list.sort((a,b)=>a-b).some((x,i)=>i>0&&x-list[i-1]>1);
   if([...rows.values(),...cols.values()].some(gaps))branches++;
   if(id==="2,2"){sizes.add(r.bounds.area);shapes.add(r.bounds.width+"x"+r.bounds.height);early.push(r.bounds.area);}
   if(id==="20,20")late.push(r.bounds.area);
  }
 }
 assert.ok(sizes.size>=15);assert.ok(shapes.size>=8);assert.ok(branches>=12);
 assert.ok(late.reduce((a,b)=>a+b,0)>2*early.reduce((a,b)=>a+b,0));
});
test("growth territory assignment is independent of traversal order and patch cache eviction",()=>{
 const s=G.fresh(778,0),points=W.range({q:47,r:43},17);
 const first=points.map(p=>W.regionId(p.q,p.r,s));for(let i=0;i<410;i++)W.regionId(i*36+300,-900,s);
 const back=points.slice().reverse().map(p=>W.regionId(p.q,p.r,s)).reverse();assert.deepEqual(first,back);
 for(const p of points){const id=W.regionId(p.q,p.r,s);assert.ok(W.regionCells(s.seed,id,s).some(v=>v.q===p.q&&v.r===p.r));}
});
test("v2 irregular saves preserve entire referenced territories, POIs and saved patrols",()=>{
 const s=make();s.worldLayout={version:2,legacyRadius:0,frozenRadius:0};s.pos={q:41,r:39};W.reveal(s);
 const id=W.regionId(s.pos.q,s.pos.r,s),reg=W.region(s.seed,id,s),boss=W.boss(s,id);s.lastTown=reg.town.id;s.conquered[reg.dungeons[0].id]=1;s.bossPatrols[id]={q:boss.q,r:boss.r,moves:s.moves};
 const cells=W.regionCells(s.seed,id,s),old=Object.keys(s.known).map(k=>W.at(s.seed,...W.parse(k),s));const loaded=G.deserialize(G.serialize(s),0);
 assert.equal(loaded.worldLayout.version,3);assert.deepEqual(W.region(s.seed,id,loaded),reg);assert.deepEqual(W.regionCells(s.seed,id,loaded),cells);assert.deepEqual(W.boss(loaded,id),boss);
 for(const t of old)assert.deepEqual(W.at(s.seed,t.q,t.r,loaded),t);
});

test("neighboring growth territories partition a chart window exactly once and keep POIs discoverable",()=>{
 for(const seed of [1,12,42,107])for(const frozenRadius of [0,2]){
  const s=G.fresh(seed,0);s.worldLayout={version:3,legacyRadius:0,frozenRadius,previousVersion:2,previousFrozenRadius:0};
  const ids=[];for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)ids.push(x+","+y);
  const seen=new Map();
  for(const id of ids){const cells=W.regionCells(seed,id,s),reg=W.region(seed,id,s);
   assert.equal(cells.length,reg.bounds.area);
   for(const p of cells){const k=W.key(p.q,p.r);assert.ok(!seen.has(k),"Overlapping territory "+k);seen.set(k,id);assert.equal(W.regionId(p.q,p.r,s),id);}
   assert.equal(W.at(seed,reg.town.q,reg.town.r,s).poi.id,reg.town.id);
   assert.equal(W.at(seed,reg.dungeons[0].q,reg.dungeons[0].r,s).poi.id,reg.dungeons[0].id);
  }
  for(let q=-30;q<=30;q++)for(let r=-30;r<=30;r++)assert.equal(seen.get(W.key(q,r)),W.regionId(q,r,s));
 }
});
