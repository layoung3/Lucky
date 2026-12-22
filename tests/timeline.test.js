"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");
const {content:C,world:W,combat:B,game:G}=globalThis.Lucky;
function heroState(id,level=12){return {id,level,xp:0,rank:0,echoes:0,hp:1,gear:{weapon:null,armor:null,charm:null},loadout:[0,1]};}
function setup(ids=["scout-volt"],seed=12,level=12){const s=G.fresh(seed,0);G.chooseStarter(s,C.starters[0]);for(const id of ids)s.heroes[id]=heroState(id,level);s.party=[...ids];for(const id of ids)s.heroes[id].hp=B.stats(s,id).hp;return s;}
function arena(s,{boss=false,speed=90,atk=1,count=1}={}){const foes=Array.from({length:count},(_,i)=>{const e=B.enemy(s.seed,C.biomes[0],12,"clock:"+i,1,boss&&i===0);Object.assign(e,{speed,atk,hp:1e7,maxHp:1e7,def:0});return e;});s.battle=B.make(s,boss?"boss":"world",{id:"clock",region:"0,0",level:12},foes);B.settle(s);return foes;}
test("continuous meter yields proportional turn frequency and deterministic ties",()=>{
 const units=[{id:"fast",side:"hero",speed:120,meter:0},{id:"slow",side:"enemy",speed:80,meter:0}];let time=0;const counts={fast:0,slow:0};let previous=null,repeated=false;
 for(let i=0;i<200;i++){const {next,delta}=B.advanceMeters(units);time+=delta;counts[next.id]++;if(previous===next.id)repeated=true;previous=next.id;assert.equal(next.meter,B.GAUGE);next.meter=0;}
 assert.equal(counts.fast,120);assert.equal(counts.slow,80);assert.ok(repeated);assert.ok(time>0);const tied=[{id:"e",side:"enemy",speed:100,meter:1000},{id:"h",side:"hero",speed:100,meter:1000}];assert.equal(B.advanceMeters(tied).next.id,"h");
});
test("advance and delay change the next ready actor immediately",()=>{
 const x=[{id:"a",side:"hero",speed:100,meter:500},{id:"b",side:"enemy",speed:100,meter:700}];assert.equal(B.advanceMeters(x.map(v=>({...v}))).next.id,"b");x[0].meter+=250;assert.equal(B.advanceMeters(x.map(v=>({...v}))).next.id,"a");
 const s=setup(),[e]=arena(s,{boss:true,speed:45});e.meter=700;assert.equal(B.shiftMeter(s,e,"enemy",-20),-10);assert.equal(e.meter,600);const u=s.battle.units[0];u.meter=950;assert.equal(B.shiftMeter(s,u,"hero",25),5);assert.equal(u.meter,1000);
});
test("fast actors actually take repeated turns in combat; forecast agrees with unchanged decisions",()=>{
 const s=setup(["scout-volt"]),[e]=arena(s,{speed:60});const b=s.battle,view=B.snapshot(s),pred=B.forecast(view,9);
 assert.equal(pred.current[0].id,s.party[0]);assert.ok(pred.following.filter(x=>x.side==="hero").length>pred.following.filter(x=>x.side==="enemy").length);
 const before=JSON.stringify(s);B.forecast(view,20);assert.equal(JSON.stringify(s),before);
 const expected=[...pred.current,...pred.following].slice(0,10).map(x=>x.side+":"+x.id),actual=[];
 while(actual.length<expected.length){const captured=B.capture(s,()=>B.act(s,"normal",e.id));for(const f of captured.frames)if(f.type==="action")actual.push(f.actorSide+":"+f.actorId);}
 assert.deepEqual(actual.slice(0,10),expected);assert.ok(b.units[0].turns>b.foes[0].turns);
});
test("SP cadence alternates on basic attacks, not elapsed or skill turns",()=>{
 const s=setup(["duelist-ember"]),[e]=arena(s,{speed:45});const u=s.battle.units[0];u.sp=0;assert.equal(B.normalGain(C.H[u.id],u),1);B.act(s,"normal",e.id);assert.equal(u.sp,1);B.act(s,"guard");assert.equal(u.sp,2);B.act(s,"normal",e.id);assert.equal(u.sp,4);assert.equal(u.basicCount,2);assert.equal(B.normalGain(C.H[u.id],u),1);
 for(const id of ["artillery-ember","sentinel-iron"])assert.equal(B.normalGain(C.H[id],{basicCount:1}),2);
});
test("haste and slow affect speed immediately and expire on the holder's own turns",()=>{
 const s=setup(["scout-volt"]),[e]=arena(s,{speed:45});const u=s.battle.units[0];u.sp=5;const base=B.stats(s,u.id).speed;assert.ok(B.act(s,"skill1",e.id));assert.equal(u.haste,2);assert.equal(B.effectiveSpeed(base,u,"hero"),Math.round(base*1.2));assert.ok(u.meter>=0&&u.meter<=B.GAUGE);
 B.act(s,"normal",e.id);assert.equal(u.haste,1);B.act(s,"normal",e.id);assert.equal(u.haste,0);
 const x=setup(["scout-frost"]),[f]=arena(x,{speed:45});const v=x.battle.units[0];v.sp=5;B.act(x,"skill1",f.id);assert.ok(f.slow===1||f.slow===2);assert.equal(B.effectiveSpeed(100,{slow:1},"enemy"),80);assert.equal(B.effectiveSpeed(100,{slow:1,boss:true},"enemy"),90);
});
test("self-advance is retained after spending the current turn",()=>{
 const s=setup(["scout-volt"]),[e]=arena(s,{speed:45});s.battle.units[0].sp=5;const capture=B.capture(s,()=>B.act(s,"skill1",e.id));const shift=capture.frames.find(f=>f.type==="status"&&f.label.includes("+10% meter"));assert.ok(shift);assert.equal(shift.view.units[0].meter,100);
});
test("personal-turn shield cap, expiry and guard semantics",()=>{
 const s=setup(["sentinel-iron"]),[e]=arena(s,{speed:45});const u=s.battle.units[0];s.heroes[u.id].loadout=[2,1];u.sp=5;B.act(s,"skill0",null);assert.ok(u.shield<=Math.round(B.stats(s,u.id).hp*.35));assert.equal(u.shieldTurns,2);
 // The selected actor may already be ready again, so guard is cleared only at their next action.
 B.act(s,"normal",e.id);assert.equal(u.shieldTurns,1);B.act(s,"normal",e.id);assert.equal(u.shield,0);
});
test("burn, poison and regeneration tick exactly on personal turns, not other actors",()=>{
 const s=setup(["scout-volt"]),[e]=arena(s,{speed:45});const u=s.battle.units[0],hero=s.heroes[u.id];u.burn=3;u.burnPower=7;u.poison=2;u.poisonPower=3;u.regen=2;u.regenPower=5;hero.hp-=50;
 const old=hero.hp,oldTurns=u.turns;B.act(s,"normal",e.id);assert.equal(u.turns,oldTurns+1);assert.equal(u.burn,2);assert.equal(u.poison,1);assert.equal(u.regen,1);assert.ok(hero.hp<=old-5&&hero.hp>=old-6);
 const saved=G.deserialize(G.serialize(s),0);assert.equal(saved.heroes[u.id].hp,hero.hp);assert.equal(saved.battle.units[0].burn,2);assert.equal(saved.battle.units[0].regen,1);
});
test("stun skips a normal enemy, prevents immediate repeat, and bosses resist",()=>{
 const s=setup(["trickster-ember"]),[e]=arena(s,{speed:45});const u=s.battle.units[0];u.sp=5;B.act(s,"skill0",e.id);let n=0;while(e.stun>0&&n++<8)B.act(s,"normal",e.id);assert.equal(e.stun,0);assert.equal(e.attacks,0);assert.equal(e.stunResist,1);
 u.sp=5;const q=B.capture(s,()=>B.act(s,"skill0",e.id));assert.ok(q.frames.some(f=>f.label?.includes("Control resisted")));assert.equal(e.stun,0);
 const x=setup(["trickster-ember"]),[boss]=arena(x,{boss:true,speed:45});x.battle.units[0].sp=5;const result=B.capture(x,()=>B.act(x,"skill0",boss.id));assert.ok(result.frames.some(f=>f.label?.includes("Control resisted")));assert.equal(boss.stun,0);
});
test("boss sweep counts actual enemy attacks, not hero actions or a global round",()=>{
 const s=setup(["scout-volt","vanguard-iron","medic-tide"]),[e]=arena(s,{boss:true,speed:60});e.attacks=2;assert.ok(B.sweepDue(e));assert.deepEqual(B.chooseEnemyTargets(s,e),s.party);e.attacks=1;assert.equal(B.sweepDue(e),false);
 let sweep=null;for(let i=0;i<30&&!sweep;i++){const x=B.capture(s,()=>B.act(s,"normal",e.id));sweep=x.frames.find(f=>f.type==="action"&&f.label?.includes("Sweeping strike"));}assert.ok(sweep);assert.equal(sweep.view.foes[0].attacks,2);
});
test("revived ally starts at zero meter and harmful statuses are cleared",()=>{
 const s=setup(["oracle-iron","sentinel-iron"]),[e]=arena(s,{speed:45});let id=B.current(s);assert.equal(id,"oracle-iron");const target=s.party[1],v=s.battle.units.find(x=>x.id===target),u=s.battle.units.find(x=>x.id===id);s.heroes[target].hp=0;v.meter=850;v.burn=2;v.slow=2;u.sp=5;
 const r=B.capture(s,()=>B.act(s,"skill0",e.id,target));const f=r.frames.find(x=>x.type==="heal"&&x.targetId===target);assert.ok(f);const revived=f.view.units.find(x=>x.id===target);assert.equal(revived.meter,0);assert.equal(revived.burn,0);assert.equal(revived.slow,0);
});
test("meter state, SP, actor and replay results survive save/load without an extra tick",()=>{
 const s=setup(["scout-volt","medic-tide"]),[e]=arena(s,{speed:70});B.act(s,"normal",e.id);const b=s.battle,expected=B.forecast(B.snapshot(s));const t=G.deserialize(G.serialize(s),0);assert.equal(t.battle.time,b.time);assert.equal(B.current(t),B.current(s));assert.deepEqual(t.battle.units,b.units);assert.deepEqual(B.forecast(B.snapshot(t)),expected);assert.deepEqual(B.capture(s,()=>B.act(s,"normal",e.id)),B.capture(t,()=>B.act(t,"normal",e.id)));
});
test("legacy active round battle migrates without replaying damage or spending SP",()=>{
 const s=setup(["scout-volt","vanguard-iron"]),[e]=arena(s,{speed:45});const b=s.battle,id=B.current(s),u=b.units.find(x=>x.id===id);u.sp=4;const hp=s.heroes[id].hp,enemyHp=e.hp;
 delete b.timelineVersion;delete b.actor;delete b.turnStarted;b.round=3;b.cursor=1;b.order=[{id:e.id,side:"enemy",speed:e.speed},{id,side:"hero",speed:B.stats(s,id).speed},{id:s.party.find(x=>x!==id),side:"hero",speed:80}];for(const v of [...b.units,...b.foes])delete v.meter;
 const t=G.deserialize(G.serialize(s),0);assert.equal(t.battle.timelineVersion,1);assert.equal(B.current(t),id);assert.equal(t.heroes[id].hp,hp);assert.equal(t.battle.foes[0].hp,enemyHp);assert.equal(t.battle.units.find(x=>x.id===id).sp,4);assert.equal(t.battle.units.find(x=>x.id===id).meter,B.GAUGE);
});

test("all characters have four distinct skill effects and bounded base speed",()=>{assert.equal(C.heroes.length,120);for(const h of C.heroes){const skills=B.allSkills(h);assert.equal(skills.length,4);assert.equal(new Set(skills.map(x=>x.effect)).size,4,h.id);assert.ok(h.speed>=75&&h.speed<=125);}});
test("speed investment has diminishing returns even with extreme gear",()=>{const s=setup(["scout-volt"]);const id=s.party[0],base=C.H[id].speed;s.heroes[id].level=251;s.gear.push({id:"speed-test",stats:{speed:10000}});s.heroes[id].gear.charm="speed-test";const speed=B.stats(s,id).speed;assert.ok(speed>=base&&speed<=145&&speed-base<=24);assert.ok(B.effectiveSpeed(speed,{haste:2},"hero")<=165);});
