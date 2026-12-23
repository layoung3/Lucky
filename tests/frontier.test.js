"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");require("../src/cartography.js");require("../artwork/manifest.js");
const {content:C,world:W,combat:B,game:G,cartography:D,assetManifest:M}=globalThis.Lucky;
function starter(seed=12,id=C.starters[0]){const s=G.fresh(seed,0);assert.ok(G.chooseStarter(s,id));return s;}
test("higher enemy levels grow independently of player level, leaving levels 1–4 unchanged",()=>{
 for(let lv=1;lv<=4;lv++)assert.deepEqual(B.enemyGrowth(lv),{hp:1,atk:1,def:1});
 const a=B.enemyGrowth(5),b=B.enemyGrowth(9),c=B.enemyGrowth(13);
 for(const k of ["hp","atk","def"]){assert.ok(a[k]>1&&b[k]>a[k]&&c[k]>b[k]);assert.ok(B.enemyGrowth(1000)[k]<2);}
 const e=B.enemy(12,C.biomes[0],9,"growth");assert.equal(e.maxHp,Math.round(96*Math.pow(1.115,8)*b.hp));assert.equal(e.atk,Math.round(24*Math.pow(1.115,8)*b.atk));
});
test("nonstarter town discovery is not guaranteed and dawn roll is deterministic",()=>{
 let initial=0,posted=0,quiet=0;
 for(let seed=0;seed<100;seed++){
  const s=starter(seed),town=W.region(seed,"1,0",s).town,board=G.ensureBoard(s,town);
  initial+=board.offers.length;assert.ok(board.offers.length<=1);
  for(let day=0;day<10;day++){
   board.offers=[];s.moves=44+day*48;G.refreshBoards(s);assert.ok(board.offers.length<=1);
   if(board.offers.length)posted++;else quiet++;
   const expected=JSON.stringify(board);G.refreshBoards(s);assert.equal(JSON.stringify(board),expected);
  }
 }
 assert.ok(initial>20&&initial<55);assert.ok(posted>270&&posted<430);assert.equal(posted+quiet,1000);
});
test("a full or missed dawn cannot reroll after clearing a slot on the same day",()=>{
 const s=starter(),t=W.town(s.seed,"town:0,0"),b=G.ensureBoard(s,t);
 assert.equal(b.offers.length,3);s.moves=44;G.refreshBoards(s);
 assert.equal(b.lastOutcome,"full");assert.equal(b.lastDawn,W.dawn(s));b.offers.pop();G.refreshBoards(s);assert.equal(b.offers.length,2);
 const loaded=G.deserialize(G.serialize(s),0);assert.equal(G.boardStatus(loaded,t).outcome,"full");assert.equal(G.board(loaded).length,2);
});
test("discovered town initializes board once even if not visited",()=>{
 const s=starter(),town=W.region(s.seed,"1,0",s).town;
 delete s.boards[town.id];s.known[W.key(town.q,town.r)]=true;
 const a=G.deserialize(G.serialize(s),0),b=G.deserialize(G.serialize(a),0);
 assert.ok(a.boards[town.id]);assert.deepEqual(a.boards[town.id],b.boards[town.id]);
});
test("bosses cannot arrive on a player destination and their saved patrol is deterministic",()=>{
 let steps=0,deliberate=0,moved=0;
 for(let seed=0;seed<40;seed++){
  let s=starter(seed),pos={q:13,r:0};s.pos=pos;
  for(let n=0;n<50;n++){
   const [dq,dr]=W.dirs[W.hash(seed,n,"path")%6],to={q:pos.q+dq,r:pos.r+dr},region=W.regionId(to.q,to.r,s),old=W.boss(s,region);
   const planned=old.q===to.q&&old.r===to.r;W.advanceBosses(s,pos,to);s.pos=to;s.moves++;steps++;
   const now=W.boss(s,region);
   assert.equal(now.q===to.q&&now.r===to.r,planned);
   assert.ok(W.dist(old,now)<=1);if(W.dist(old,now)===1)moved++;
   if(planned)deliberate++;
   if(n%17===0){const loaded=G.deserialize(G.serialize(s),0);assert.deepEqual(W.boss(loaded,region),now);}
   pos=to;
  }
 }
 assert.equal(steps,2000);assert.ok(moved>350&&moved<850);assert.ok(deliberate>0);
});
test("stepping onto an already displayed boss engages it",()=>{
 const s=starter(),region="1,0",boss=W.boss(s,region),from=W.dirs.map(([dq,dr])=>({q:boss.q+dq,r:boss.r+dr})).find(p=>!W.at(s.seed,p.q,p.r,s).poi);
 s.heroes[s.party[0]].level=50;s.heroes[s.party[0]].hp=B.stats(s,s.party[0]).hp;s.pos=from;W.reveal(s);assert.equal(W.view(s,boss.q,boss.r).activity.kind,"boss");
 assert.ok(G.move(s,boss.q,boss.r));assert.ok(s.battle);assert.equal(s.battle.kind,"boss");
});
test("charted terrain persists out of vision; atlas fit includes all known cells and region edges use only known data",()=>{
 const s=starter();const t=W.at(s.seed,0,0,s);s.pos={q:22,r:0};W.reveal(s);
 const old=W.view(s,0,0);assert.ok(old.known&&!old.visible);assert.equal(old.terrain,t.terrain);assert.equal(old.poi.kind,"town");assert.equal(old.activity,null);
 s.known["6,0"]=true;s.known["7,0"]=true;
 assert.ok(D.regionEdges(s,W.view(s,6,0),0,0,23).includes("region-boundary"));
 delete s.known["7,0"];assert.equal(D.regionEdges(s,W.view(s,6,0),0,0,23),"");
 s.known["120,-90"]=true;const fit=D.fitKnown(s),cells=D.viewport(s,fit.camera,fit.zoom),keys=new Set(cells.map(p=>W.key(p.q,p.r)));
 for(const k of Object.keys(s.known))if(s.known[k])assert.ok(keys.has(k),k);
 assert.ok(fit.zoom>54);assert.ok(D.zoomLevels.includes(80));assert.equal(D.zoomStep(12,1),18);assert.equal(D.zoomStep(18,-1),12);
});
test("ten SP can be banked, spent and restored from a saved battle",()=>{
 const s=starter(12,"duelist-ember"),id=s.party[0],e=B.enemy(s.seed,C.biomes[0],1,"sp",1);Object.assign(e,{hp:1e6,maxHp:1e6,atk:1,speed:1});
 s.battle=B.make(s,"world",{id:"sp",region:"0,0",level:1},[e]);B.settle(s);const u=s.battle.units[0];assert.equal(C.maxSP,10);
 u.sp=9;assert.ok(B.act(s,"normal",e.id));assert.equal(u.sp,10);assert.ok(B.act(s,"normal",e.id));assert.equal(u.sp,10);
 const d=G.deserialize(G.serialize(s),0);assert.equal(d.battle.units[0].sp,10);assert.ok(B.act(d,"skill0",e.id));assert.equal(d.battle.units[0].sp,10-B.activeSkills(d,id)[0].cost);
});
test("echo ranks preserve legacy harmony and allow free specializations without healing exploits",()=>{
 const s=starter(),id=s.party[0],u=s.heroes[id],base=B.stats(s,id);u.hp=Math.floor(base.hp/2);u.echoes=2;
 assert.ok(G.awaken(s,id));assert.equal(u.rank,1);assert.equal(u.echoes,1);assert.deepEqual(u.focuses,["balanced"]);
 const balanced=B.stats(s,id);assert.equal(balanced.atk,Math.round(base.atk*1.09));
 assert.ok(G.setFocus(s,id,0,"atk"));const offensive=B.stats(s,id);assert.ok(offensive.atk>balanced.atk&&offensive.hp<balanced.hp);
 assert.ok(Math.abs(u.hp/offensive.hp-.5)<.02);assert.ok(!G.setFocus(s,id,0,"skill:2"));assert.ok(!G.setFocus(s,id,1,"hp"));
 u.level=5;assert.ok(G.setFocus(s,id,0,"skill:2"));assert.ok(G.equipSkill(s,id,0,2));assert.equal(B.activeSkills(s,id)[0].awakenBonus,7);
 const d=G.deserialize(G.serialize(s),0);assert.deepEqual(d.heroes[id].focuses,["skill:2"]);
 delete d.heroes[id].focuses;const migrated=G.deserialize(G.serialize(d),0);assert.deepEqual(migrated.heroes[id].focuses,["balanced"]);
 s.run={id:"dungeon:0,0:0",floor:1,phase:"camp"};assert.equal(G.setFocus(s,id,0,"hp"),false);
});
test("duplicates grant echoes until capacity, then grant bonus dust",()=>{
 const s=starter(),id=s.party[0],u=s.heroes[id],pool=C.heroes.filter(h=>h.rarity===3),i=pool.findIndex(h=>h.id===id);assert.ok(i>=0);
 s.draws=2;s.resources.fate=10;
 for(let n=0;n<6;n++){
  let draw=0;const result=G.summon(s,1,()=>draw++%2===0?.99:(i+.1)/pool.length)[0];assert.equal(result.id,id);
  assert.equal(result.echoEarned,n<5?1:0);assert.equal(result.dustEarned,n<5?6:9);
 }
 assert.equal(u.echoes,5);for(let i=0;i<5;i++)assert.ok(G.awaken(s,id));assert.equal(u.rank,5);assert.equal(u.echoes,0);assert.equal(G.awaken(s,id),false);
});
test("new atlas and awakening art mapped for each biome",()=>{
 for(const b of C.biomes)assert.ok(M.ui.regions[b.id].endsWith("region-"+b.id+".svg"));
 assert.ok(M.ui.compass.endsWith("atlas-compass.svg"));assert.ok(M.ui.echo.endsWith("echo-attunement.svg"));
});
