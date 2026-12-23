"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");require("../artwork/manifest.js");require("../src/art.js");require("../src/battle-presentation.js");
const {content:C,game:G,combat:B,art:A,assetManifest:M,presentation:P}=globalThis.Lucky;
const ids=["medic-frost","medic-umbral","scout-ember","scout-iron","conductor-aether"];
test("new character pairs have stable distinct portrait and full-body paths",()=>{
 for(const id of ids){const h=C.H[id],entry=M.characters[id];assert.ok(h&&entry.design);assert.ok(entry.portrait.endsWith("/portraits/"+id+".webp"));assert.ok(entry.battle.endsWith("/battle/idle/"+id+".webp"));assert.ok(A.portrait(h).includes(entry.portrait));assert.ok(A.battleFigure(h).includes(entry.battle));assert.ok(A.showcase(h).includes(entry.battle));assert.ok(A.battleFigure(h).includes("battle-figure-fallback"));}
 assert.ok(M.characters["artillery-ember"].portrait);assert.equal(M.characters["artillery-ember"].battle,undefined);
});
test("state-specific poses can be added without changing combat and missing poses fall back",()=>{
 const h=C.H["scout-ember"],entry=M.characters[h.id],old=entry.poses;
 try{entry.poses={attack:"artwork/characters/battle/attack/scout-ember.webp"};assert.equal(A.battleAsset(h,"attack"),entry.poses.attack);assert.equal(A.battleAsset(h,"hurt"),entry.battle);assert.ok(A.battleFigure(h,"attack").includes('data-pose="attack"'));assert.ok(A.battleFigure(h,"nonsense").includes('data-pose="idle"'));}finally{if(old)entry.poses=old;else delete entry.poses;}
 const existing=C.H["vanguard-iron"];assert.equal(A.battleAsset(existing),null);assert.equal(A.battleFigure(existing),A.portrait(existing));assert.ok(A.battleFigure(C.H["conductor-aether"],"victory").includes("legendary-figure"));
});
test("all registered battle art belongs to real roster characters",()=>{for(const [id,entry] of Object.entries(M.characters)){assert.ok(C.H[id]);if(entry.battle){assert.ok(entry.portrait);assert.ok(entry.battle!==entry.portrait);}}});
