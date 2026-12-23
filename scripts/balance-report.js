"use strict";
// Reproducible balance probe, not a gameplay difficulty gate.
// The same deterministic auto-action policy is used for every composition.
require("../src/content.js");
require("../src/world.js");
require("../src/combat.js");
require("../src/engine.js");
const {content:C,game:G,world:W,combat:B}=globalThis.Lucky;
const teams=[
 ["balanced",["vanguard-iron","duelist-ember","medic-tide"]],
 ["fast",["scout-volt","trickster-frost","ranger-ember"]],
 ["slow",["sentinel-iron","artillery-ember","alchemist-verdant"]],
 ["tempo",["conductor-aether","scout-volt","artillery-ember"]],
 ["sustain",["sentinel-iron","medic-tide","oracle-umbral"]],
 ["damage",["artillery-ember","duelist-ember","reaper-umbral"]]
];
function makeParty(seed,ids,lv,prepared){
 const s=G.fresh(seed,0);G.chooseStarter(s,C.starters[0]);
 for(const id of ids){
  s.heroes[id]={id,level:lv,xp:0,rank:0,echoes:0,hp:1,gear:{weapon:null,armor:null,charm:null},loadout:[0,1]};
  if(prepared){
   const tier=Math.ceil(lv/4),scale=1+(tier-1)*.45;
   const w={id:"w"+id,slot:"weapon",recipe:"blade",name:"Test blade",tier,quality:1,stats:{atk:Math.round(9*scale)}};
   const a={id:"a"+id,slot:"armor",recipe:"mail",name:"Test mail",tier,quality:1,stats:{def:Math.round(5*scale),hp:Math.round(18*scale)}};
   s.gear.push(w,a);s.heroes[id].gear.weapon=w.id;s.heroes[id].gear.armor=a.id;
  }
 }
 s.party=[...ids];for(const id of ids)s.heroes[id].hp=B.stats(s,id).hp;
 s.items={...s.items,tonic:0,salve:0,elixir:0,tonic2:prepared?4:0,tonic3:prepared?2:0,salve2:prepared?2:0};
 return s;
}
function health(s,id){return s.heroes[id].hp/B.stats(s,id).hp;}
function rest(s){
 const living=B.living(s);
 if(living.filter(id=>health(s,id)<.75).length>=2&&s.items.salve2)G.useItem(s,"salve2",living[0]);
 for(const id of living)if(health(s,id)<.55){
  const item=s.items.tonic3?"tonic3":"tonic2";if(s.items[item])G.useItem(s,item,id);
 }
}
function run(){
 const rows=[],summary={};let unfinished=0;
 for(const [team,ids] of teams)for(const diff of [0,1,2])for(const prepared of [false,true]){
  let runs=0,wins=0,healthSum=0,actions=0,floors=0;
  for(let seed=0;seed<150&&runs<12;seed++){
   const d=W.region(seed,"2,0",G.fresh(seed,0)).dungeons[0];if(d.difficulty!==diff)continue;
   const s=makeParty(seed,ids,d.level,prepared);s.pos={q:d.q,r:d.r};
   if(!G.startDungeon(s))throw Error("Unable to enter "+d.id);
   runs++;floors+=d.floors;let n=0;
   while(s.run||s.battle){
    while(s.battle&&n++<600)B.auto(s);
    if(s.battle){unfinished++;break;}
    if(s.battleResult?.outcome==="floor"&&s.run){if(prepared)rest(s);G.nextFloor(s);}else break;
   }
   if(s.battleResult?.outcome==="victory"&&!s.run){wins++;healthSum+=ids.reduce((a,id)=>a+health(s,id),0)/ids.length;}
   actions+=n;
  }
  const name=C.difficulties[diff].name,key=name+" "+(prepared?"prepared":"unprepared");
  const row={team,difficulty:name,prepared,runs,wins,averageFloors:+(floors/runs).toFixed(1),averagePlayerActions:Math.round(actions/runs),winningPartyHpPercent:wins?Math.round(healthSum/wins*100):null};
  rows.push(row);summary[key]||={runs:0,wins:0};summary[key].runs+=runs;summary[key].wins+=wins;
 }
 return {totalRuns:rows.reduce((a,r)=>a+r.runs,0),unfinished,summary,rows};
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
