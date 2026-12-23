"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");require("../artwork/manifest.js");require("../src/art.js");require("../src/battle-presentation.js");
const {content:C,game:G,combat:B,art:A,assetManifest:M,presentation:P}=globalThis.Lucky;
const ids=["medic-frost","medic-umbral","scout-ember","scout-iron","conductor-aether","medic-iron"];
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

test("signature effects use distinct registered artwork on supported poses only",()=>{
 for(const id of ["scout-ember","conductor-aether","medic-iron"]){const h=C.H[id],sig=M.characters[id].signature;assert.ok(sig.asset.endsWith(".svg"));assert.ok(!A.battleFigure(h,"idle").includes("signature-art"));for(const pose of sig.states){const html=A.battleFigure(h,pose);assert.ok(html.includes(sig.asset));assert.ok(html.includes("signature-"+sig.style));}assert.ok(!A.battleFigure(h,"fallen").includes("signature-art"));}
 assert.equal(new Set(["scout-ember","conductor-aether","medic-iron"].map(id=>M.characters[id].signature.asset)).size,3);
});
test("Asher has a distinct portrait while a missing full figure uses the portrait fallback",()=>{const h=C.H["trickster-umbral"];assert.ok(M.characters[h.id].design.includes("fan"));assert.ok(A.portrait(h).includes("/portraits/trickster-umbral.webp"));assert.equal(A.battleAsset(h),null);assert.equal(A.battleFigure(h,"attack"),A.portrait(h));});
