(function installEngine(L){
  const C=L.content, H=C.heroBy, R=C.recipeBy;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), int=(n)=>Math.max(0,Math.floor(n)), power=(b,n)=>Math.pow(b,Math.min(350,n));
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function recruit(id){return {id,level:1,rank:0,skill:1,path:"balanced",echoes:0,gear:{weapon:null,armor:null,charm:null}};}
  function fresh(now=Date.now()){
    const s={version:C.version,resources:{gold:200,essence:100,tickets:10,dust:0,iron:12,fiber:5,ember:3,crystal:3},heroes:{brann:recruit("brann"),mira:recruit("mira"),rook:recruit("rook")},party:["brann","rook","mira"],gear:[],nextGear:1,stage:1,best:0,mode:"push",auto:true,running:true,speed:1,pity:0,draws:0,wins:0,seconds:0,clock:now,carry:0,log:[],battle:null};
    startBattle(s);return s;
  }
  function say(s,message,type="info"){s.log.unshift({message,type});if(s.log.length>14)s.log.length=14;}
  function canPay(s,cost){return Object.entries(cost).every(([k,v])=>(s.resources[k]||0)>=v);}
  function pay(s,cost){if(!canPay(s,cost))return false;for(const [k,v] of Object.entries(cost))s.resources[k]-=v;return true;}
  function add(s,cost,mult=1){for(const [k,v] of Object.entries(cost))s.resources[k]=(s.resources[k]||0)+v*mult;}
  function region(stage){return C.regions[Math.floor((stage-1)/5)%C.regions.length];}
  function enemy(stage){
    const r=region(stage),boss=stage%5===0,scale=power(1.095,stage-1),type=(stage-1)%5;
    return {name:r.foes[boss?3:type%3],element:r.element,boss,maxHp:Math.round(215*scale*(boss?1.85:1)),atk:Math.round(27*scale*(boss?1.35:1)),def:Math.round(5*scale),hp:Math.round(215*scale*(boss?1.85:1)),exposed:0,stun:0};
  }
  function stats(s,id){
    const h=H[id],u=s.heroes[id]; if(!h||!u)return null;
    const base=power(1.12,u.level-1)*(1+u.rank*.16), boost=1+(u.skill-1)*.13;
    const st={hp:h.hp*base,atk:h.atk*base,def:h.def*base,skill:boost,heal:1,charge:4,regen:0,pierce:0,crit:0};
    for(const gid of Object.values(u.gear)){
      const item=s.gear.find(g=>g.id===gid);if(!item)continue;
      const rec=R[item.recipe],v=rec.value*power(1.2,item.level-1)*item.quality;
      if(rec.effect==="charge")st.charge-=1;
      else if(rec.effect==="pierce"){st.atk+=v;st.pierce+=.35;}
      else st[rec.effect]+=v;
      const a=power(1.15,item.level-1)*item.quality;
      if(item.affix==="Keen")st.atk+=5*a;
      if(item.affix==="Stalwart")st.def+=4*a;
      if(item.affix==="Vital")st.hp+=24*a;
      if(item.affix==="Resonant")st.skill+=.09*a;
    }
    if(u.path==="assault"){st.atk*=1.2;st.hp*=.9;}
    if(u.path==="bastion"){st.hp*=1.22;st.def*=1.18;st.atk*=.92;}
    if(u.path==="channel"){st.skill*=1.22;st.charge-=1;st.atk*=.92;}
    st.hp=Math.round(st.hp);st.atk=Math.round(st.atk);st.def=Math.round(st.def);st.charge=Math.max(2,Math.round(st.charge));return st;
  }
  function startBattle(s){
    s.battle={enemy:enemy(s.stage),units:s.party.filter(id=>s.heroes[id]).map(id=>{const st=stats(s,id);return {id,hp:st.hp,maxHp:st.hp,shield:0,charge:0,st};}),turn:0,command:1,guard:false,buff:0,last:"A new encounter",event:"start"};
  }
  function alive(b){return b.units.filter(u=>u.hp>0);}
  function hit(b,u,amount,ignore=0){
    const e=b.enemy,adv=C.elements[H[u.id].element]===e.element?1.25:C.elements[e.element]===H[u.id].element?.85:1;
    const mult=(e.exposed>0?1.3+u.st.crit:1)*(b.buff>0?1.2:1)*adv;
    const dmg=Math.max(1,Math.round(amount*mult-e.def*(1-clamp(ignore+u.st.pierce,0,1))));
    e.hp=Math.max(0,e.hp-dmg);return dmg;
  }
  function heal(u,n){if(u.hp>0)u.hp=Math.min(u.maxHp,u.hp+Math.round(n));}
  function damage(u,n,guard){let dmg=Math.max(1,Math.round(n-u.st.def));if(guard)dmg=Math.ceil(dmg*.35);const absorbed=Math.min(u.shield,dmg);u.shield-=absorbed;u.hp=Math.max(0,u.hp-(dmg-absorbed));}
  function useSkill(s,id){
    const b=s.battle,u=b.units.find(x=>x.id===id);if(!u||u.hp<=0||u.charge<u.st.charge||b.enemy.hp<=0)return false;
    u.charge=0;const effect=H[id].effect,p=u.st.atk*u.st.skill,all=alive(b),low=all.slice().sort((a,z)=>a.hp/a.maxHp-z.hp/z.maxHp)[0];
    switch(effect){
      case "ward":all.forEach(x=>x.shield+=Math.round(p*1.7*u.st.heal));break;
      case "heal":all.forEach(x=>heal(x,p*2.05*u.st.heal));break;
      case "burst":hit(b,u,p*3.25);break;
      case "break":hit(b,u,p*1.6);b.enemy.stun=Math.max(b.enemy.stun,2);break;
      case "expose":b.enemy.exposed=5;hit(b,u,p*2.3);break;
      case "inspire":b.buff=5;all.forEach(x=>{if(x!==u)x.charge=Math.min(x.st.charge,x.charge+1);});break;
      case "pierce":hit(b,u,p*3,1);break;
      case "fortify":low.shield+=Math.round(p*4*u.st.heal);heal(low,p*u.st.heal);break;
      case "flare":hit(b,u,p*4);b.enemy.exposed=Math.max(b.enemy.exposed,3);break;
      case "rewrite":hit(b,u,p*2.4,0.5);b.enemy.stun=Math.max(b.enemy.stun,3);break;
      case "bulwark":all.forEach(x=>{x.shield+=Math.round(p*2.4*u.st.heal);heal(x,p*.7*u.st.heal);});break;
      case "revive":{const fallen=b.units.find(x=>x.hp<=0);if(fallen)fallen.hp=Math.round(fallen.maxHp*.4);alive(b).forEach(x=>heal(x,p*2.2*u.st.heal));break;}
      default:hit(b,u,p*2);
    }
    b.last=H[id].name+" · "+H[id].skill;b.event="skill";if(b.enemy.hp<=0)finish(s,true);return true;
  }
  function telegraph(b){return (b.turn+1)%5===0;}
  function command(s,kind){
    if(!s.running)return false;const b=s.battle;
    if(kind==="interrupt"){
      if(b.command<2||!telegraph(b))return false;b.command-=2;b.enemy.stun=Math.max(b.enemy.stun,1);b.enemy.exposed=Math.max(b.enemy.exposed,3);
    }else if(kind==="guard"){
      if(b.command<1||b.guard)return false;b.command--;b.guard=true;
    }else if(kind==="rally"){
      if(b.command<3)return false;b.command-=3;alive(b).forEach(u=>{heal(u,u.maxHp*.22);u.charge=Math.min(u.st.charge,u.charge+1);});
    }else return false;
    b.last={interrupt:"Interrupted! Enemy exposed.",guard:"Brace for impact.",rally:"Rally! Party restored."}[kind];b.event="skill";return true;
  }
  function reward(stage){
    const boss=stage%5===0,r=region(stage),scale=power(1.07,stage-1);
    const out={gold:Math.ceil(17*scale*(boss?2:1)),essence:Math.ceil(7*scale*(boss?2:1)),tickets:boss?2:1,[r.material]:boss?5:2};
    if(stage%3===0){const other=C.regions[(C.regions.indexOf(r)+1)%4].material;out[other]=(out[other]||0)+1;}
    return out;
  }
  function finish(s,won,quiet=false){
    if(won){
      const stage=s.stage,first=stage>s.best;s.wins++;add(s,reward(stage));
      if(first){s.best=stage;add(s,{tickets:stage%5===0?5:1,dust:stage%5===0?10:1});}
      if(!quiet)say(s,"Cleared "+stage+(first?" · first clear bonus!":" · supplies recovered"),"win");
      if(s.mode==="push")s.stage++;
    }else{
      const lost=s.stage;s.mode="farm";s.stage=Math.max(1,Math.min(s.best||1,lost-1));
      if(!quiet)say(s,"Defeated at "+lost+" · farming "+s.stage,"warn");
      // An underpowered party on stage 1 stops rather than cycling defeats.
      if(lost===1)s.running=false;
    }
    startBattle(s);
  }
  function tick(s,quiet=false){
    if(!s.running)return;const b=s.battle,e=b.enemy;b.turn++;s.seconds++;b.event="attack";
    if(b.turn%2===0)b.command=Math.min(3,b.command+1);
    for(const u of alive(b)){heal(u,u.st.regen);u.charge=Math.min(u.st.charge,u.charge+1);hit(b,u,u.st.atk);if(e.hp<=0){finish(s,true,quiet);return;}}
    b.last="Crew attacks";
    if(s.auto){
      for(const u of [...alive(b)].sort((a,z)=>({Support:0,Controller:1,Guardian:2,Medic:3,Striker:4}[H[a.id].role]-{Support:0,Controller:1,Guardian:2,Medic:3,Striker:4}[H[z.id].role]))){if(u.charge>=u.st.charge)useSkill(s,u.id);if(s.battle!==b)return;}
    }
    if(e.stun>0){e.stun--;b.last="Enemy disrupted";}
    else if(b.turn%5===0){alive(b).forEach(u=>damage(u,e.atk*(e.boss?1.9:1.45),b.guard));b.guard=false;b.last=e.name+" · sweeping strike";b.event="enemy";}
    else if(b.turn%2===0){const target=alive(b)[0];if(target)damage(target,e.atk,b.guard);b.guard=false;b.last=e.name+" attacks";b.event="enemy";}
    if(e.exposed>0)e.exposed--;if(b.buff>0)b.buff--;
    if(alive(b).length===0){finish(s,false,quiet);return;}
  }
  function advance(s,now=Date.now()){
    const elapsed=Math.max(0,now-s.clock);s.clock=now;
    if(!s.running){s.carry=0;return 0;}
    const total=s.carry+elapsed*s.speed/1000;let remaining=Math.floor(total);s.carry=total-remaining;
    const startWins=s.wins;let farmCycle=0,farmKey="",cycleStart=s.battle.turn===0?0:-1,done=0;
    // Repeated farm encounters are deterministic. Batch identical completed encounters
    // instead of dropping elapsed time when a tab is suspended or the app is closed.
    while(remaining>0&&s.running){
      const key=s.mode==="farm"?String(s.stage):"";
      if(key&&farmCycle>0&&key===farmKey&&s.battle.turn===0&&s.best>=s.stage){
        const cycles=Math.floor(remaining/farmCycle);
        if(cycles>0){add(s,reward(s.stage),cycles);s.wins+=cycles;s.seconds+=cycles*farmCycle;remaining-=cycles*farmCycle;done+=cycles*farmCycle;continue;}
      }
      if(s.battle.turn===0){cycleStart=done;farmKey=key;farmCycle=0;}
      const wins=s.wins,stage=s.stage;tick(s,remaining>20);remaining--;done++;
      if(key&&s.mode==="farm"&&s.stage===stage&&s.wins>wins&&cycleStart>=0){farmCycle=done-cycleStart;farmKey=key;}
    }
    if(s.wins-startWins>5)say(s,"Expedition recovered supplies from "+(s.wins-startWins)+" encounters.","win");
    return s.wins-startWins;
  }
  function travel(s,mode,stage){
    if(mode==="push"){s.mode="push";s.stage=s.best+1;}
    else if(mode==="farm"&&Number.isInteger(stage)&&stage>=1&&stage<=Math.max(1,s.best)){s.mode="farm";s.stage=stage;}
    else return false;s.running=true;s.carry=0;startBattle(s);return true;
  }
  function selectParty(s,id,slot){
    if(!s.heroes[id]||!Number.isInteger(slot)||slot<0||slot>=3)return false;
    const old=s.party.indexOf(id);if(old>=0){[s.party[old],s.party[slot]]=[s.party[slot],s.party[old]];}else s.party[slot]=id;
    startBattle(s);return true;
  }
  function levelCost(u){return {gold:Math.ceil(22*power(1.13,u.level-1)),essence:Math.ceil(9*power(1.13,u.level-1))};}
  function skillCost(u){return {essence:Math.ceil(35*power(1.22,u.skill-1)),dust:2+u.skill*2};}
  function level(s,id){const u=s.heroes[id];if(!u||!pay(s,levelCost(u)))return false;u.level++;startBattle(s);return true;}
  function improve(s,id){const u=s.heroes[id];if(!u||!pay(s,skillCost(u)))return false;u.skill++;startBattle(s);return true;}
  function awaken(s,id){const u=s.heroes[id];if(!u||u.rank>=5||u.echoes<1)return false;u.echoes--;u.rank++;startBattle(s);return true;}
  function path(s,id,p){if(!s.heroes[id]||!["balanced","assault","bastion","channel"].includes(p))return false;s.heroes[id].path=p;startBattle(s);return true;}
  function summon(s,count=1,rng=Math.random){
    if(![1,10].includes(count)||!pay(s,{tickets:count}))return [];
    const results=[];
    for(let i=0;i<count;i++){
      const roll=rng(),rarity=s.pity>=C.pity-1||roll<.08?5:roll<.35?4:3,pool=C.heroes.filter(h=>h.rarity===rarity),h=pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];
      s.pity=rarity===5?0:s.pity+1;s.draws++;const duplicate=!!s.heroes[h.id];
      if(duplicate){const u=s.heroes[h.id];if(u.rank+u.echoes<5)u.echoes++;add(s,{dust:rarity*2});}else s.heroes[h.id]=recruit(h.id);
      results.push({id:h.id,duplicate});
    }
    say(s,"Summoned "+results.map(x=>H[x.id].name+(x.duplicate?" (echo)":"")).join(", "),"win");return results;
  }
  function attune(s,id){const h=H[id];if(!h||s.heroes[id]||!pay(s,{dust:h.rarity*12}))return false;s.heroes[id]=recruit(id);say(s,"Attuned "+h.name+" directly.","win");return true;}
  function craft(s,id,rng=Math.random){
    const rec=R[id];if(!rec||!pay(s,rec.cost))return null;
    const roll=rng(),quality=roll<.12?1.6:roll<.42?1.25:1;
    const item={id:"g"+s.nextGear++,recipe:id,level:1,quality,affix:C.affixes[Math.min(3,Math.floor(rng()*4))]};
    s.gear.push(item);say(s,"Forged "+item.affix+" "+rec.name,"win");return item;
  }
  function equip(s,id,gid,slot){
    const u=s.heroes[id];if(!u)return false;
    if(gid===null){if(!C.slots.includes(slot))return false;u.gear[slot]=null;}
    else{const item=s.gear.find(g=>g.id===gid);if(!item)return false;slot=R[item.recipe].slot;for(const other of Object.values(s.heroes))for(const k of C.slots)if(other.gear[k]===gid)other.gear[k]=null;u.gear[slot]=gid;}
    startBattle(s);return true;
  }
  function enhanceCost(g){const rec=R[g.recipe],mat=Object.keys(rec.cost).find(k=>k!=="gold");return {gold:Math.ceil(45*power(1.25,g.level-1)),[mat]:3+g.level};}
  function enhance(s,gid){const g=s.gear.find(x=>x.id===gid);if(!g||!pay(s,enhanceCost(g)))return false;g.level++;startBattle(s);return true;}
  function reforge(s,gid,affix){const g=s.gear.find(x=>x.id===gid);if(!g||!C.affixes.includes(affix)||g.affix===affix||!pay(s,{dust:6,gold:50}))return false;g.affix=affix;startBattle(s);return true;}
  function salvage(s,gid){const i=s.gear.findIndex(x=>x.id===gid);if(i<0)return false;const g=s.gear[i];for(const u of Object.values(s.heroes))for(const slot of C.slots)if(u.gear[slot]===gid)u.gear[slot]=null;const rec=R[g.recipe];for(const [k,v] of Object.entries(rec.cost))add(s,{[k]:Math.floor(v*.55)});add(s,{dust:g.level+Math.round(g.quality)});s.gear.splice(i,1);startBattle(s);return true;}
  function transmute(s,from,to){const mats=["iron","fiber","ember","crystal"];if(!mats.includes(from)||!mats.includes(to)||from===to||!pay(s,{[from]:3}))return false;add(s,{[to]:2});return true;}
  function serialize(s){const {battle,log,...persist}=s;return JSON.stringify(persist);}
  function deserialize(raw,now=Date.now()){
    const a=typeof raw==="string"?JSON.parse(raw):raw;if(!a||a.version!==C.version)throw Error("Unsupported save version");
    const s=fresh(now),nat=(v,max=1e100)=>Number.isFinite(v)&&v>=0?Math.min(max,Math.floor(v)):0;
    for(const k of Object.keys(s.resources))s.resources[k]=nat(a.resources?.[k]);
    s.heroes={};for(const id of Object.keys(H)){const u=a.heroes?.[id];if(!u||typeof u!=="object")continue;const v=recruit(id);v.level=Math.max(1,nat(u.level,351));v.skill=Math.max(1,nat(u.skill,351));v.rank=nat(u.rank,5);v.echoes=nat(u.echoes,5-v.rank);v.path=["balanced","assault","bastion","channel"].includes(u.path)?u.path:"balanced";s.heroes[id]=v;}
    for(const id of ["brann","rook","mira"])if(!s.heroes[id])s.heroes[id]=recruit(id);
    s.party=[...new Set((Array.isArray(a.party)?a.party:[]).filter(id=>own(s.heroes,id)))].slice(0,3);
    for(const id of Object.keys(s.heroes))if(s.party.length<3&&!s.party.includes(id))s.party.push(id);
    const ids=new Set();s.gear=[];for(const g of Array.isArray(a.gear)?a.gear:[]){if(!g||typeof g.id!=="string"||!/^g\d+$/.test(g.id)||ids.has(g.id)||!own(R,g.recipe))continue;ids.add(g.id);s.gear.push({id:g.id,recipe:g.recipe,level:Math.max(1,nat(g.level,351)),quality:[1,1.25,1.6].includes(g.quality)?g.quality:1,affix:C.affixes.includes(g.affix)?g.affix:"Keen"});}
    for(const u of Object.values(s.heroes))for(const slot of C.slots){const gid=a.heroes?.[u.id]?.gear?.[slot],g=s.gear.find(x=>x.id===gid);if(g&&R[g.recipe].slot===slot&&!Object.values(s.heroes).some(v=>Object.values(v.gear).includes(gid)))u.gear[slot]=gid;}
    s.nextGear=Math.max(1,nat(a.nextGear),...s.gear.map(g=>Number(g.id.slice(1))+1));
    s.best=nat(a.best,1000000);s.mode=a.mode==="farm"?"farm":"push";s.stage=s.mode==="push"?s.best+1:clamp(nat(a.stage),1,Math.max(1,s.best));s.running=a.running!==false;s.auto=a.auto!==false;s.speed=[1,2,4].includes(a.speed)?a.speed:1;s.pity=nat(a.pity,C.pity-1);s.draws=nat(a.draws);s.wins=nat(a.wins);s.seconds=nat(a.seconds);s.clock=Number.isFinite(a.clock)?clamp(a.clock,0,now):now;s.carry=Number.isFinite(a.carry)?clamp(a.carry,0,.99999):0;startBattle(s);return s;
  }
  L.engine={fresh,stats,region,enemy,startBattle,canPay,pay,add,reward,tick,advance,travel,selectParty,levelCost,level,skillCost,improve,awaken,path,summon,attune,craft,equip,enhanceCost,enhance,reforge,salvage,transmute,serialize,deserialize,telegraph,command,useSkill,say};
})(globalThis.Lucky ||= {});
