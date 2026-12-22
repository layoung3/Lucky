"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");
require("../src/world.js");
require("../src/combat.js");
require("../src/engine.js");
require("../artwork/manifest.js");
require("../src/art.js");
require("../src/battle-presentation.js");
const {game:G,world:W,combat:B,content:C,art:A,presentation:P}=globalThis.Lucky;
const starter=()=>{const s=G.fresh(12,0);G.chooseStarter(s,C.starters[0]);return s;};
const foe=s=>{G.startWorldBattle(s,{kind:"enemy",id:"test",region:"0,0",level:1});return s.battle;};
test("night boundaries and movement clock",()=>{
  assert.equal(W.clock({moves:0}).label,"08:00");
  assert.equal(W.clock({moves:23}).night,false);
  assert.equal(W.clock({moves:24}).label,"20:00");
  assert.equal(W.clock({moves:24}).night,true);
  assert.equal(W.clock({moves:32}).day,2);
  assert.equal(W.clock({moves:43}).night,true);
  assert.equal(W.clock({moves:44}).night,false);
  assert.equal(W.clock({moves:48}).label,"08:00");
});
test("night roaming enemies stronger, unchanged rewards and speed",()=>{
  const a=starter(),b=starter();b.moves=24;
  const d=foe(a).foes[0],n=foe(b).foes[0];
  assert.ok(n.maxHp>d.maxHp&&n.atk>d.atk);
  assert.equal(n.speed,d.speed);
  assert.ok(n.def>=d.def);
  assert.equal(b.battle.info.clock.night,true);
  assert.deepEqual(G.worldReward(a,a.battle.info),G.worldReward(b,b.battle.info));
});
test("night does not change dungeon enemies",()=>{
  const a=starter(),b=starter();for(const s of [a,b])s.pos={q:3,r:0};
  b.moves=24;G.startDungeon(a);G.startDungeon(b);
  assert.deepEqual(a.battle.foes,b.battle.foes);
});
test("one-hit victory captures action, impact and end and actual rewards",()=>{
  const s=starter();foe(s);const e=s.battle.foes[0];e.hp=1;
  const before={...s.resources},id=s.party[0],{value,frames}=B.capture(s,()=>B.act(s,"normal",e.id));
  assert.ok(value);assert.equal(s.battle,null);
  assert.deepEqual(frames.map(f=>f.type),["action","damage","end"]);
  assert.equal(frames[0].view.foes[0].hp,1);
  assert.equal(frames[1].amount,1);assert.equal(frames[1].view.foes[0].hp,0);
  assert.equal(s.battleResult.outcome,"victory");assert.equal(s.battleResult.resources.fate,undefined);
  assert.equal(s.battleResult.resources.gold,s.resources.gold-before.gold);
  assert.equal(s.battleResult.xp[0].id,id);assert.ok(s.battleResult.xp[0].amount>0);
  assert.equal(s.battleResult.view.foes[0].hp,0);
});
test("pending victory survives save/load and acknowledgment cannot duplicate reward",()=>{
  const s=starter();foe(s);s.battle.foes[0].hp=1;B.act(s,"normal","test");
  const d=G.deserialize(G.serialize(s),0);assert.equal(d.battleResult.outcome,"victory");
  const wallet={...d.resources};assert.ok(G.acknowledgeBattleResult(d));
  assert.equal(G.acknowledgeBattleResult(d),false);assert.deepEqual(d.resources,wallet);
});
test("capture sequences enemy actions and damage after player",()=>{
  const s=starter();foe(s);s.battle.foes[0].hp=999;s.battle.foes[0].maxHp=999;
  const res=B.capture(s,()=>B.act(s,"normal","test"));
  assert.ok(res.frames.some(f=>f.type==="action"&&f.actorSide==="enemy"));
  assert.ok(res.frames.some(f=>f.type==="damage"&&f.targetSide==="hero"));
});
test("target kind distinguishes enemy, ally, team and self actions",()=>{
  const s=starter();foe(s);assert.equal(B.targetKind(s,"normal"),"enemy");
  assert.equal(B.targetKind(s,"guard"),"none");assert.equal(B.targetKind(s,"skill0"),"enemy");
  const m=G.fresh(12,0);G.chooseStarter(m,"medic-tide");foe(m);
  assert.equal(B.targetKind(m,"skill0"),"ally");assert.equal(B.targetKind(m,"skill1"),"none");
});
test("battle player plays every frame, blocks replay and skip leaves result",()=>{
  let q=[],display=[],done=0;
  const p=P.createPlayer(fn=>{q.push(fn);return fn},fn=>{q=q.filter(x=>x!==fn)});
  assert.ok(p.play([{type:"action"},{type:"damage"},{type:"end"}],()=>display.push(p.frame.type),()=>done++));
  assert.equal(p.busy,true);assert.equal(p.play([],()=>{},()=>{}),false);
  while(q.length)q.shift()();
  assert.deepEqual(display,["action","damage","end"]);assert.equal(done,1);assert.equal(p.busy,false);
  p.play([{type:"action"},{type:"damage"}],()=>{},()=>done++);p.skip();
  assert.equal(done,2);assert.equal(p.busy,false);assert.equal(q.length,0);
});
test("all four starter portraits reference local illustrated art",()=>{
  for(const id of C.starters){const art=A.portrait(C.H[id]);assert.ok(art.includes(`artwork/characters/portraits/${id}.webp`),id);assert.ok(art.includes("portrait-fallback"));}
  assert.ok(A.portrait(C.heroes.find(h=>!C.starters.includes(h.id))).includes("<svg"));
});
