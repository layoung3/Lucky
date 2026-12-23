"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");require("../artwork/manifest.js");require("../src/art.js");require("../src/battle-presentation.js");
const {content:C,game:G,combat:B,art:A,assetManifest:M,presentation:P}=globalThis.Lucky;
const ids=["medic-frost","medic-umbral","scout-ember","scout-iron","conductor-aether","medic-iron","medic-aether","scout-tide","scout-frost","scout-aether","scout-umbral","artillery-tide","artillery-verdant","artillery-iron"];
test("new character pairs have stable distinct portrait and full-body paths",()=>{
 for(const id of ids){const h=C.H[id],entry=M.characters[id];assert.ok(h&&entry.design);assert.ok(entry.portrait.endsWith("/portraits/"+id+".webp"));assert.ok(entry.battle.endsWith("/battle/idle/"+id+".webp"));assert.ok(A.portrait(h).includes(entry.portrait));assert.ok(A.battleFigure(h).includes(entry.battle));assert.ok(A.showcase(h).includes(entry.battle));assert.ok(A.battleFigure(h).includes("battle-figure-fallback"));}
 assert.ok(M.characters["artillery-ember"].portrait&&M.characters["artillery-ember"].battle);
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

test("new legendary scouts have distinct designs and action effects",()=>{
 const ids=["scout-frost","scout-aether"];for(const id of ids){const h=C.H[id],e=M.characters[id];assert.equal(h.rarity,5);assert.ok(A.battleFigure(h,"attack").includes("legendary-figure"));assert.ok(A.battleFigure(h,"attack").includes(e.signature.asset));assert.ok(!A.battleFigure(h,"idle").includes(e.signature.asset));assert.ok(A.battleFigure(h,"cast").includes(e.signature.asset));}
 assert.notEqual(M.characters[ids[0]].signature.asset,M.characters[ids[1]].signature.asset);assert.notEqual(M.characters[ids[0]].design,M.characters[ids[1]].design);
});
test("each new figure is assigned its actual roster identity and appropriate motion",()=>{
 for(const [id,name,rarity,motion] of [["medic-aether","Liora Celest",4,"support"],["scout-tide","Sora Minato",3,"swift"],["scout-frost","Nikolai Varga",5,"ranged"],["scout-aether","Orion Lux",5,"astral"],["scout-umbral","Rin Shigure",3,"swift"],["artillery-tide","Morgan Reef",4,"ranged"],["artillery-verdant","Sylvie Moss",3,"ranged"],["artillery-iron","Gareth Knox",4,"ranged"]]){const h=C.H[id],e=M.characters[id];assert.equal(h.name,name);assert.equal(h.rarity,rarity);assert.equal(e.motion,motion);assert.ok(A.battleFigure(h).includes('data-motion="'+motion+'"'));assert.ok(e.artSource);}
});

test("all eight Medics have matching full-body art; redesigned medics use their own figure and effects",()=>{
 const medics=C.heroes.filter(h=>h.role==="Medic");assert.equal(medics.length,8);
 for(const h of medics){const e=M.characters[h.id];assert.ok(e.portrait&&e.battle);assert.ok(A.portrait(h).includes(e.portrait));assert.ok(A.battleFigure(h).includes(e.battle));}
 for(const [id,name,style] of [["medic-ember","Amelia Ward","ember-restoration"],["medic-tide","Nerissa Hale","tide-ribbon"],["medic-verdant","Clara Wren","verdant-bloom"],["medic-volt","Yuna Takahashi","volt-pulse"]]){const h=C.H[id],e=M.characters[id];assert.equal(h.name,name);assert.equal(e.motion,"support");assert.equal(e.signature.style,style);assert.ok(A.showcase(h).includes(e.battle));assert.ok(A.battleFigure(h,"cast").includes(e.signature.asset));assert.ok(A.battleFigure(h,"support").includes(e.signature.asset));assert.ok(!A.battleFigure(h,"idle").includes(e.signature.asset));}
 assert.ok(M.characters["medic-volt"].previousSplash);assert.equal(M.characters["medic-volt"].splash,undefined);
});

test("all eight Scouts have complete artwork and the four new weapon designs render their own effects",()=>{
 const scouts=C.heroes.filter(h=>h.role==="Scout");assert.equal(scouts.length,8);
 for(const h of scouts){const e=M.characters[h.id];assert.ok(e.portrait&&e.battle);assert.ok(A.portrait(h).includes(e.portrait));assert.ok(A.battleFigure(h).includes(e.battle));}
 for(const [id,name,rarity,motion,style] of [["scout-verdant","Aster Rowan",5,"ranged","verdant-arrow"],["scout-volt","Hana Ishikawa",3,"swift","volt-grapple"],["artillery-ember","Lucia Calder",3,"ranged","ember-barrage"],["artillery-aether","Estelle Raye",3,"ranged","astral-barrage"]]){const h=C.H[id],e=M.characters[id];assert.equal(h.name,name);assert.equal(h.rarity,rarity);assert.equal(e.motion,motion);assert.equal(e.signature.style,style);assert.ok(A.showcase(h).includes(e.battle));assert.ok(A.battleFigure(h,"attack").includes(e.signature.asset));assert.ok(A.battleFigure(h,"cast").includes(e.signature.asset));assert.ok(!A.battleFigure(h,"idle").includes(e.signature.asset));}
 for(const id of ["scout-verdant","artillery-aether"]){assert.ok(M.characters[id].previousSplash);assert.equal(M.characters[id].splash,undefined);}
 assert.ok(A.battleFigure(C.H["scout-verdant"],"attack").includes("legendary-figure"));
});
