"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/engine.js");require("../src/art.js");
const {engine:E,content:C,art:A}=globalThis.Lucky;
test("starter party advances and earns repeatable Fate",()=>{
  const s=E.fresh(0);
  for(let i=0;i<20;i++)E.tick(s);
  assert.ok(s.best>=1);
  assert.ok(s.resources.tickets>10);
});
test("30th draw guarantees a legendary; duplicate echoes and dust remain useful",()=>{
  const s=E.fresh(0);s.resources.tickets=30;
  for(let i=0;i<30;i++)E.summon(s,1,()=>.99);
  assert.equal(s.pity,0);assert.ok(s.heroes.lumen);assert.equal(s.resources.tickets,0);
  assert.ok(s.resources.dust>0);
});
test("insufficient Fate does not spend or increment pity",()=>{
  const s=E.fresh(0);s.resources.tickets=0;
  assert.deepEqual(E.summon(s,10),[]);assert.equal(s.pity,0);assert.equal(s.draws,0);
});
test("deterministic recruitment avoids relying on luck",()=>{
  const s=E.fresh(0);s.resources.dust=60;
  assert.ok(E.attune(s,"nyx"));assert.equal(s.resources.dust,0);assert.ok(s.heroes.nyx);
});
test("forge, equip, enhance, reforge, salvage; no phantom equipment",()=>{
  const s=E.fresh(0),before=E.stats(s,"rook").atk,g=E.craft(s,"blade",()=>.5);
  assert.ok(g);assert.ok(E.equip(s,"rook",g.id));assert.ok(E.stats(s,"rook").atk>before);
  s.resources.gold=1000;s.resources.iron=100;s.resources.dust=10;
  assert.ok(E.enhance(s,g.id));assert.equal(g.level,2);
  assert.ok(E.reforge(s,g.id,g.affix==="Keen"?"Vital":"Keen"));
  assert.ok(E.equip(s,"brann",g.id));assert.equal(s.heroes.rook.gear.weapon,null);
  assert.ok(E.salvage(s,g.id));assert.equal(s.heroes.brann.gear.weapon,null);assert.equal(s.gear.length,0);
});
test("offline farming equals individual ticks",()=>{
  const a=E.fresh(0),b=E.fresh(0);E.travel(a,"farm",1);E.travel(b,"farm",1);
  E.advance(a,3600000);for(let i=0;i<3600;i++)E.tick(b);
  assert.equal(a.wins,b.wins);assert.deepEqual(a.resources,b.resources);assert.equal(a.battle.turn,b.battle.turn);
});
test("paused games earn no offline rewards",()=>{
  const s=E.fresh(0);s.running=false;E.advance(s,3600000);assert.equal(s.wins,0);
});
test("save round trip and invalid version rejection",()=>{
  const s=E.fresh(1000);E.level(s,"rook");
  const d=E.deserialize(E.serialize(s),1000);
  assert.equal(d.heroes.rook.level,2);assert.deepEqual(d.resources,s.resources);
  assert.throws(()=>E.deserialize('{"version":0}'));
});
test("save validation rejects bad gear and preserves a unique formation",()=>{
  const s=E.fresh(1000);s.party=["rook","rook","missing"];s.gear=[{id:"g1",recipe:"missing"}];
  const d=E.deserialize(E.serialize(s),1000);
  assert.equal(new Set(d.party).size,3);assert.equal(d.gear.length,0);
});
test("swap party positions without duplicate heroes",()=>{
  const s=E.fresh(0);assert.ok(E.selectParty(s,"mira",0));assert.equal(s.party[0],"mira");assert.equal(new Set(s.party).size,3);
});
test("transmutation consumes 3 inputs for 2 outputs",()=>{
  const s=E.fresh(0),iron=s.resources.iron,crystal=s.resources.crystal;
  assert.ok(E.transmute(s,"iron","crystal"));assert.equal(s.resources.iron,iron-3);assert.equal(s.resources.crystal,crystal+2);
  assert.equal(E.transmute(s,"iron","iron"),false);
});
test("each initial hero has unique original portrait markup",()=>{
  const portraits=C.heroes.map(h=>A.portrait(h));assert.equal(new Set(portraits).size,C.heroes.length);
  assert.ok(portraits.every(svg=>svg.startsWith("<svg")));
});
