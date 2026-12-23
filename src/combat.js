(function installCombat(L){
  const C=L.content,H=C.H,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),scale=lv=>Math.pow(1.115,Math.min(250,lv-1));
  const GAUGE=1000,EPS=1e-8,TIMELINE_VERSION=1;
  const personalStatuses=["haste","slow","buff","fortify","taunt","weak","expose"],dotTags=["burn","poison"];
  function affinity(a,b){
    for(const group of [C.pentad,C.triad]){
      const i=group.indexOf(a),j=group.indexOf(b);if(i<0||j<0)continue;
      const d=(j-i+group.length)%group.length;if(!d)return 1;
      // Directed perimeter and star: clockwise one is +10%, clockwise two is +5%.
      if(group.length===5)return [1,1.10,1.05,.95,.90][d];
      return d===1?1.15:.85;
    }return 1;
  }
  // One selectable focus per awakening. Balanced reproduces the old +9%
  // all-stat awakening; focused builds trade some general stats for a specialty.
  function focusOptions(s,id){
    const h=H[id],u=s.heroes[id];if(!h||!u)return [];
    const options=[{id:"balanced",name:"Harmony",desc:"+4% HP, ATK and DEF"},{id:"hp",name:"Vitality",desc:"+10% HP"},{id:"atk",name:"Force",desc:"+10% ATK"},{id:"def",name:"Aegis",desc:"+10% DEF"},{id:"speed",name:"Tempo",desc:"+3 speed before diminishing returns"}];
    allSkills(h).forEach((k,i)=>{if(k.unlock<=u.level&&k.power>0)options.push({id:"skill:"+i,name:k.name,desc:"+7% base skill power"});});
    return options;
  }
  function normalizeFocuses(s,id){
    const u=s.heroes[id];if(!u||!u.rank)return [];
    const valid=new Set(focusOptions(s,id).map(x=>x.id)),rank=clamp(Math.floor(u.rank||0),0,C.maxAwakening);
    return Array.from({length:rank},(_,i)=>valid.has(u.focuses?.[i])?u.focuses[i]:"balanced");
  }
  function focusTotals(s,id){
    const f=normalizeFocuses(s,id),count=k=>f.filter(x=>x===k).length,base=f.length*5+count("balanced")*4;
    return {hp:base+count("hp")*10,atk:base+count("atk")*10,def:base+count("def")*10,speed:count("speed")*3,skills:Array.from({length:4},(_,i)=>count("skill:"+i)*7)};
  }
  function stats(s,id){
    const h=H[id],u=s.heroes[id],m=scale(u.level),f=focusTotals(s,id),v={hp:h.hp*m*(1+f.hp/100),atk:h.atk*m*(1+f.atk/100),def:h.def*m*(1+f.def/100),speed:h.speed+Math.min(10,Math.floor((u.level-1)*.25))+f.speed,pierce:0,sp:h.trait==="startSP"?3:1};
    if(h.trait==="frontArmor"&&s.party.find(x=>s.heroes[x].hp>0)===id)v.def*=1.15;
    for(const gid of Object.values(u.gear)){const g=s.gear.find(x=>x.id===gid);if(g)for(const [k,n] of Object.entries(g.stats))v[k]=(v[k]||0)+n;}
    for(const k of ["hp","atk","def"])v[k]=Math.round(v[k]);const bonus=Math.max(0,v.speed-h.speed);v.speed=clamp(Math.round(h.speed+Math.min(24,bonus<=12?bonus:12+(bonus-12)*.35)),72,145);v.sp=clamp(v.sp,0,C.maxSP);return v;
  }
  // Extra growth after the introductory region. Independent of party level.
  function enemyGrowth(level){
    const n=clamp(level-4,0,32);
    return {hp:1+(n?.035:0)+.014*n,atk:1+(n?.045:0)+.019*n,def:1+(n?.03:0)+.024*n};
  }
  function enemy(seed,biome,level,id,factor=1,boss=false){
    const m=scale(level),n=L.world.hash(seed,id,"species")%biome.enemies.length,name=boss?biome.boss:biome.enemies[n],type=boss?biome.type:biome.enemyTypes[n];
    const g=enemyGrowth(level),hp=Math.round(96*m*factor*(boss?3.6:1)*g.hp),atk=Math.round(24*m*factor*(boss?1.36:1)*g.atk);
    return {id,name,type,level,hp,maxHp:hp,atk,def:Math.round(4*m*factor*g.def),speed:88+L.world.hash(seed,id,"speed")%17+Math.min(10,Math.floor((level-1)*.25))+(boss?2:0),boss,expose:0,stun:0,weak:0,slow:0,burn:0,burnPower:0,poison:0,poisonPower:0};
  }
  const living=s=>s.party.filter(id=>s.heroes[id]?.hp>0),foesAlive=b=>b.foes.filter(e=>e.hp>0);
  // Pure simulation stays synchronous. The optional capture tape stores immutable
  // snapshots for the browser presenter; it never changes battle outcomes.
  let tape=null;
  function snapshot(s,b=s.battle){
    if(!b)return null;
    const view=JSON.parse(JSON.stringify(b));
    view.party=[...s.party];
    view.heroes=Object.fromEntries(s.party.map(id=>[id,{hp:s.heroes[id].hp,level:s.heroes[id].level,xp:s.heroes[id].xp,stats:stats(s,id)}]));
    view.run=s.run?{...s.run}:null;
    view.region=b.kind==="dungeon"?L.world.dungeon(s.seed,b.info.id,s)?.region:b.info.region;
    return view;
  }
  function emit(s,type,detail={}){
    if(tape&&s.battle)tape.push({type,...detail,view:snapshot(s)});
  }
  function capture(s,run){
    if(tape)throw Error("Nested combat capture");
    tape=[];
    try{const value=run();return {value,frames:tape.slice()};}finally{tape=null;}
  }
  const enemyEffects=new Set(["hit","pierce","stun","expose","burn","poison","slow","haste","weaken","taunt","execute","drain","sacrifice","double","riposte","transfusion","vengeance"]);
  const allyEffects=new Set(["heal","revive","fortify","regen","cleanse","triage","accelerate"]);
  const allSkills=h=>[...h.skills.map(k=>({...k,unlock:1})),...(h.advancedSkills||[])];
  function normalizeLoadout(s,id){
    const h=H[id],u=s.heroes[id];if(!h||!u)return [0,1];
    const pool=allSkills(h),valid=n=>Number.isInteger(n)&&pool[n]&&u.level>=pool[n].unlock;
    const preferred=Array.isArray(u.loadout)?u.loadout:[0,1],out=[];
    for(const n of [...preferred,0,1])if(valid(n)&&!out.includes(n)&&out.length<2)out.push(n);
    return out;
  }
  function activeSkills(s,id){const h=H[id];if(!h)return [];const f=focusTotals(s,id);return normalizeLoadout(s,id).map(i=>{const k=allSkills(h)[i];return {...k,power:Math.round(k.power*(1+f.skills[i]/100)*1000)/1000,awakenBonus:f.skills[i]};});}
  function targetKind(s,action){
    if(action==="normal")return "enemy";
    if(action==="guard")return "none";
    const sk=activeSkills(s,current(s))[Number(action.slice(-1))];
    return enemyEffects.has(sk?.effect)?"enemy":allyEffects.has(sk?.effect)?"ally":"none";
  }
  function line(b,msg){b.log.push(msg);if(b.log.length>14)b.log.shift();}
  function unit(s,id){return s.battle.units.find(x=>x.id===id);}
  function effectiveSpeed(base,v,side){
    return clamp(Math.round(base*(v.haste?1.2:1)*(v.slow?(side==="enemy"&&v.boss?.9:.8):1)),45,165);
  }
  function normalGain(h,u){return h.cadence&&((u?.basicCount||0)+1)%2===0?2:1;}
  function basicDescription(h){return h.cadence?"1 SP; every second normal attack grants 2 SP":"1 SP per normal attack";}
  function entryCompare(a,z){
    const dt=(GAUGE-a.meter)/a.speed-(GAUGE-z.meter)/z.speed;
    return Math.abs(dt)>EPS?dt:z.speed-a.speed||(a.side===z.side?String(a.id).localeCompare(String(z.id)):a.side==="hero"?-1:1);
  }
  // Advance directly to the next ready actor. Time is virtual, never wall clock.
  function advanceMeters(entries){
    if(!entries.length)return null;
    const next=entries.slice().sort(entryCompare)[0],delta=Math.max(0,(GAUGE-next.meter)/next.speed);
    for(const e of entries)e.meter=clamp(e.meter+delta*e.speed,0,GAUGE);
    next.meter=GAUGE;return {next,delta};
  }
  function entries(s){
    const b=s.battle;
    return [...living(s).map(id=>{const v=unit(s,id);return {id,side:"hero",speed:effectiveSpeed(stats(s,id).speed,v,"hero"),meter:v.meter,ref:v};}),
      ...foesAlive(b).map(v=>({id:v.id,side:"enemy",speed:effectiveSpeed(v.speed,v,"enemy"),meter:v.meter,ref:v}))];
  }
  function order(s){return entries(s).slice().sort(entryCompare).map(({id,side,speed,meter})=>({id,side,speed,meter}));}
  function make(s,kind,info,foes){
    const b={kind,info,foes,units:s.party.map(id=>({id,sp:stats(s,id).sp,shield:0,shieldTurns:0,guard:false,haste:0,buff:0,fortify:0,regen:0,regenPower:0,taunt:0,hitCount:0,first:true,dealt:false,weak:0,slow:0,burn:0,burnPower:0,poison:0,poisonPower:0,stun:0,stunResist:0,meter:0,turns:0,basicCount:0,killsThisAction:0})),
      timelineVersion:TIMELINE_VERSION,time:0,actions:0,actor:null,turnStarted:false,started:false,round:1,cursor:0,index:0,order:[],log:["Encounter begins."],last:"start",seq:0};
    for(const foe of foes)Object.assign(foe,{meter:0,turns:0,attacks:0,stunResist:0});
    return b;
  }
  function current(s){const b=s.battle;return b?.actor?.side==="hero"?b.actor.id:null;}
  function actorUnit(s,entry){return entry.side==="hero"?unit(s,entry.id):s.battle.foes.find(e=>e.id===entry.id);}
  function isAlive(s,entry){return entry.side==="hero"?s.heroes[entry.id]?.hp>0:s.battle.foes.some(e=>e.id===entry.id&&e.hp>0);}
  function status(s,v,tag,n,side){
    const actor=s.battle.actor,own=actor&&actor.side===side&&actor.id===v.id&&s.battle.turnStarted;
    v[tag]=Math.max(v[tag]||0,n+(own&&personalStatuses.includes(tag)?1:0));
  }
  function shiftMeter(s,v,side,percent,label){
    if(!v||!isAlive(s,{id:v.id,side}))return 0;
    const adjusted=side==="enemy"&&v.boss&&percent<0?percent*.5:percent,old=v.meter||0;
    v.meter=clamp(old+GAUGE*adjusted/100,0,GAUGE);
    const moved=(v.meter-old)/GAUGE*100;
    if(Math.abs(moved)>.01){const shown=(moved>0?"+":"")+Math.round(moved)+"% meter";line(s.battle,(side==="hero"?H[v.id].name:v.name)+" · "+shown);emit(s,"status",{targetId:v.id,targetSide:side,label:label?label+" · "+shown:shown});}
    return moved;
  }
  function stunFoe(s,v){
    if(v.hp<=0)return;
    if(v.boss||v.stunResist){shiftMeter(s,v,"enemy",-20,"Control resisted");return;}
    v.stun=Math.max(v.stun||0,1);
  }
  function setActor(s){
    const b=s.battle,all=entries(s),step=advanceMeters(all);if(!step)return null;
    for(const x of all)x.ref.meter=x.meter;
    b.time+=step.delta;b.round=1+Math.floor((b.time+EPS)/(GAUGE/100));
    b.actor={id:step.next.id,side:step.next.side,speed:step.next.speed};b.order=[{...b.actor}];b.cursor=0;b.turnStarted=false;
    if(b.actor.side==="hero")b.index=b.units.findIndex(u=>u.id===b.actor.id);
    return b.actor;
  }
  function finishTurn(s,skipped=false){
    const b=s.battle,entry=b.actor;if(!entry)return;
    const v=actorUnit(s,entry);
    if(v){v.turns=(v.turns||0)+1;
      for(const tag of personalStatuses)if(v[tag]>0)v[tag]--;
      if(v.shieldTurns>0&&--v.shieldTurns===0)v.shield=0;
      if(v.stunResist>0&&!skipped)v.stunResist--;
      if(entry.side==="hero"&&H[v.id].trait==="roundSP"&&v.turns%3===0&&s.heroes[v.id].hp>0){gain(v,1);emit(s,"status",{targetId:v.id,targetSide:"hero",label:"Conductor · +1 SP"});}
    }
    b.actions++;b.seq++;b.actor=null;b.order=[];b.cursor=0;b.turnStarted=false;
  }
  function beginTurn(s,entry){
    const b=s.battle,v=actorUnit(s,entry);b.turnStarted=true;
    if(entry.side==="hero"){v.guard=false;if(v.regen>0){heal(s,v.id,v.regenPower);v.regen--;}}
    for(const tag of dotTags){if(!(v[tag]>0)||!isAlive(s,entry))continue;
      const target=entry.side==="hero"?s.heroes[v.id]:v,n=Math.min(target.hp,v[tag+"Power"]||1);target.hp-=n;v[tag]--;if(!v[tag])v[tag+"Power"]=0;
      line(b,(entry.side==="hero"?H[v.id].name:v.name)+" takes "+n+" "+tag+" damage.");emit(s,"damage",{targetId:v.id,targetSide:entry.side,amount:n,label:tag==="burn"?"Burn":"Poison"});
    }
  }
  function forecast(view,limit=10){
    if(!view?.timelineVersion){
      const now=view?.order?.[view.cursor]||null;
      return {current:now?[now]:[],following:(view?.order||[]).slice((view?.cursor||0)+1),gauges:[]};
    }
    const all=[...view.units.filter(v=>view.heroes?.[v.id]?.hp>0).map(v=>({...v,side:"hero",baseSpeed:view.heroes[v.id].stats.speed})),
      ...view.foes.filter(v=>v.hp>0).map(v=>({...v,side:"enemy",baseSpeed:v.speed}))];
    const gauges=all.map(v=>({id:v.id,side:v.side,meter:clamp(v.meter||0,0,GAUGE),speed:effectiveSpeed(v.baseSpeed,v,v.side)}));
    const active=all.find(v=>v.id===view.actor?.id&&v.side===view.actor?.side),current=active?[{...view.actor,at:0,meter:GAUGE,skipped:!!active.stun}]:[],following=[];
    const expire=v=>{for(const tag of personalStatuses)if(v[tag]>0)v[tag]--;if(v.stun>0)v.stun--;};
    if(active){active.meter=active.meter>=GAUGE-EPS?0:active.meter;expire(active);}
    let time=0;
    for(let i=0;i<limit&&all.length;i++){
      for(const v of all)v.speed=effectiveSpeed(v.baseSpeed,v,v.side);
      const {next,delta}=advanceMeters(all);time+=delta;
      following.push({id:next.id,side:next.side,speed:next.speed,meter:GAUGE,at:time,skipped:!!next.stun});
      next.meter=0;expire(next);
    }
    return {current,following,gauges};
  }
  function restoreBattle(s){
    const b=s.battle;if(!b)return;
    const legacy=b.timelineVersion!==TIMELINE_VERSION,oldOrder=Array.isArray(b.order)?b.order:[],oldCursor=b.cursor||0,oldActor=oldOrder[oldCursor],oldRound=b.round||1;
    const records=[...b.units.map(v=>({v,side:"hero"})),...b.foes.map(v=>({v,side:"enemy"}))];
    for(const {v,side} of records){
      const position=oldOrder.findIndex(x=>x.id===v.id&&x.side===side);
      v.meter=legacy?(position===oldCursor?GAUGE:position>oldCursor?Math.max(100,850-(position-oldCursor-1)*120):0):clamp(Number(v.meter)||0,0,GAUGE);
      v.turns=legacy?Math.max(0,oldRound-1+(position>=0&&position<oldCursor?1:0)):Math.max(0,Math.floor(v.turns||0));
      v.stunResist=Math.max(0,Math.min(1,Math.floor(v.stunResist||0)));
      if(side==="hero"){v.sp=clamp(Math.floor(v.sp||0),0,C.maxSP);v.basicCount=Math.max(0,Math.floor(v.basicCount||0));v.killsThisAction=0;v.shieldTurns=v.shield>0?(legacy?2:Math.max(1,Math.floor(v.shieldTurns||2))):0;}
      else v.attacks=legacy?v.turns:Math.max(0,Math.floor(v.attacks||0));
      if(legacy)for(const k of [...personalStatuses,...dotTags,"regen","stun"])v[k]=Math.max(0,Math.min(k==="stun"?1:3,Math.floor(v[k]||0)));
    }
    if(legacy){
      b.timelineVersion=TIMELINE_VERSION;b.time=Math.max(0,(oldRound-1)*(GAUGE/100));b.actions=Math.max(0,b.seq||0);b.actor=oldActor?.side==="hero"&&s.heroes[oldActor.id]?{id:oldActor.id,side:"hero",speed:effectiveSpeed(stats(s,oldActor.id).speed,unit(s,oldActor.id),"hero")}:null;
      b.turnStarted=!!b.actor;b.started=true;
      line(b,"Combat migrated to the action meter. Current HP, SP and turn preserved.");
    }
    b.time=Math.max(0,Number(b.time)||0);b.actions=Math.max(0,Math.floor(b.actions||0));
    if(!b.actor||b.actor.side!=="hero"||!isAlive(s,b.actor)){b.actor=null;b.turnStarted=false;settle(s);return;}
    b.index=b.units.findIndex(u=>u.id===b.actor.id);b.order=[{...b.actor}];b.cursor=0;b.started=true;b.turnStarted=true;
  }
  function gain(u,n){u.sp=clamp(u.sp+n,0,C.maxSP);}
  function shield(s,id,n){
    const u=unit(s,id);if(!u||s.heroes[id].hp<=0)return;const old=u.shield;
    u.shield=Math.max(old,Math.min(Math.round(stats(s,id).hp*.35),old+Math.round(n)));
    const own=s.battle.actor?.side==="hero"&&s.battle.actor.id===id;u.shieldTurns=Math.max(u.shieldTurns||0,2+(own?1:0));
    if(u.shield>old)emit(s,"shield",{targetId:id,targetSide:"hero",amount:u.shield-old,label:"Shield"});
  }
  function heal(s,id,n,revive=false){
    const u=s.heroes[id];if(!u||u.hp<=0&&!revive)return;
    const old=u.hp;u.hp=Math.min(stats(s,id).hp,u.hp+Math.round(n));if(s.battle&&old<=0&&u.hp>0){const v=unit(s,id);v.meter=0;v.guard=false;v.shield=0;v.shieldTurns=0;for(const k of [...personalStatuses,...dotTags,"regen","stun","burnPower","poisonPower"])v[k]=0;}if(s.battle&&u.hp>old){line(s.battle,H[id].name+" recovers "+(u.hp-old)+" HP.");emit(s,"heal",{targetId:id,targetSide:"hero",amount:u.hp-old,label:old<=0?"Revived":"Recovery"});}
  }
  function damage(s,id,e,n,ignore=0){
    if(!e||e.hp<=0)return 0;
    const a=stats(s,id),h=H[id],u=unit(s,id);let adv=affinity(h.type,e.type),m=e.expose?1.20:1;
    if(h.trait==="advantage"&&adv>1)adv+=.08;if(h.trait==="heavyFirst"&&u.first)m*=1.25;if(h.trait==="statusDamage"&&(e.expose||e.stun||e.weak||e.slow||e.burn||e.poison))m*=1.15;
    if(h.trait==="lowHP"&&s.heroes[id].hp<a.hp*.5)m*=1.25;if(h.trait==="shieldStrike"&&u.shield>0)m*=1.15;if(u.buff)m*=1.25;if(u.weak)m*=.8;
    const dmg=Math.max(1,Math.round(n*adv*m-e.def*(1-clamp(ignore+a.pierce,0,1)))),actual=Math.min(e.hp,dmg);
    e.hp=Math.max(0,e.hp-dmg);u.dealt=true;line(s.battle,h.name+" deals "+actual+" to "+e.name+".");
    if(!e.hp&&h.trait==="killSP")u.killsThisAction=(u.killsThisAction||0)+1;
    emit(s,"damage",{actorId:id,actorSide:"hero",targetId:e.id,targetSide:"enemy",amount:actual,affinity:adv>1?"Advantage":adv<1?"Resist":"",label:e.hp<=0?"Defeated":"Impact"});
    return actual;
  }
  // Deterministic target profiles make formation matter without a guaranteed
  // left-to-right queue. Re-evaluate at each enemy action, after taunts/heals.
  function enemyProfile(s,e){
    if(e.boss)return "balanced";
    return e.profile||["balanced","hunter","disruptor"][L.world.hash(s.seed,e.id,"target-profile")%3];
  }
  function sweepDue(e){return !!e.boss&&((e.attacks||0)+1)%3===0;}
  function chooseEnemyTargets(s,e){
    const b=s.battle,all=living(s);if(!all.length)return [];
    if(sweepDue(e))return all;
    const taunts=all.filter(id=>unit(s,id).taunt>0),pool=taunts.length?taunts:all,profile=enemyProfile(s,e);
    const weights=pool.map(id=>{
      const u=s.heroes[id],v=unit(s,id),h=H[id],a=stats(s,id),slot=s.party.indexOf(id);
      let weight=[1.6,1,.85][slot]||1;
      if(["Vanguard","Sentinel"].includes(h.role))weight*=1.65;
      if(profile==="hunter")weight*=.7+2.8*(1-u.hp/a.hp);
      if(profile==="disruptor")weight*=.7+1.8*v.sp/C.maxSP;
      return weight;
    });
    let roll=L.world.roll(s.seed,b.info.id||"",e.id,b.round,b.seq,"target")*weights.reduce((a,n)=>a+n,0);
    for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<0)return [pool[i]];}
    return [pool[pool.length-1]];
  }
  function enemyTurn(s,e){
    const b=s.battle;if(!e||e.hp<=0)return;
    const sweep=sweepDue(e),special=((e.attacks||0)+1)%3===0,targets=chooseEnemyTargets(s,e);
    emit(s,"action",{actorId:e.id,actorSide:"enemy",targetId:targets[0],targetSide:"hero",label:e.name+" · "+(sweep?"Sweeping strike":"Attack → "+(H[targets[0]]?.name||"party")),effect:"attack"});
    for(const id of targets){if(!id)continue;
      const u=s.heroes[id],v=unit(s,id),a=stats(s,id),h=H[id];let n=Math.max(1,Math.round(e.atk*(sweep?.8:1)*(e.weak?.8:1)*affinity(e.type,h.type)-a.def*(v.fortify?1.25:1)));
      if(v.guard)n=Math.max(1,Math.round(n*.4));v.hitCount++;if(h.trait==="evade"&&v.hitCount%3===0)n=Math.max(1,Math.round(n*.4));
      const absorbed=Math.min(n,v.shield);v.shield-=absorbed;const actual=Math.min(u.hp,n-absorbed);u.hp=Math.max(0,u.hp-actual);line(b,e.name+" hits "+h.name+" for "+actual+(absorbed?" ("+absorbed+" absorbed)":"")+".");
      if(!u.hp)v.meter=0;
      emit(s,"damage",{actorId:e.id,actorSide:"enemy",targetId:id,targetSide:"hero",amount:actual,absorbed,affinity:affinity(e.type,h.type)>1?"Advantage":affinity(e.type,h.type)<1?"Resist":"",label:u.hp<=0?"Fallen":"Impact"});
      if(special&&actual>0&&u.hp>0){const tag={Ember:"burn",Verdant:"poison",Frost:"slow",Umbral:"weak"}[e.type];if(tag){if(dotTags.includes(tag)){v[tag]=Math.max(v[tag]||0,2);v[tag+"Power"]=Math.max(v[tag+"Power"]||0,Math.round(e.atk*.14),1);}else status(s,v,tag,2,"hero");line(b,h.name+" suffers "+tag+".");emit(s,"status",{targetId:id,targetSide:"hero",label:tag[0].toUpperCase()+tag.slice(1)});}}
    }
    e.attacks=(e.attacks||0)+1;b.last="enemy";
  }
  function settle(s){
    const b=s.battle;if(!b)return;
    while(s.battle===b){
      if(!foesAlive(b).length){L.game.finishBattle(s,true);return;}
      if(!living(s).length){L.game.finishBattle(s,false);return;}
      const entry=b.actor||setActor(s);if(!entry)return;
      if(!b.started){b.started=true;emit(s,"encounter",{label:"Encounter begins"});}
      const v=actorUnit(s,entry);
      if(!b.turnStarted)beginTurn(s,entry);
      if(!isAlive(s,entry)){v.meter=0;finishTurn(s);continue;}
      if(v.stun>0){v.meter=0;v.stun--;v.stunResist=1;line(b,(entry.side==="hero"?H[v.id].name:v.name)+" is stunned.");emit(s,"status",{targetId:v.id,targetSide:entry.side,label:"Stunned · action skipped"});finishTurn(s,true);continue;}
      if(entry.side==="hero"){b.index=b.units.findIndex(u=>u.id===entry.id);return;}
      v.meter=0;enemyTurn(s,v);finishTurn(s);
    }
  }
  function act(s,action,target,ally){
    const b=s.battle,id=current(s);if(!b||!id||s.heroes[id].hp<=0)return false;
    const h=H[id],u=unit(s,id),a=stats(s,id),alive=foesAlive(b),e=alive.find(x=>x.id===target)||alive[0],weak=living(s).slice().sort((x,y)=>s.heroes[x].hp/stats(s,x).hp-s.heroes[y].hp/stats(s,y).hp)[0],friend=s.party.includes(ally)?ally:weak,recipient=s.heroes[friend]?.hp>0?friend:weak;
    if(action==="normal"){emit(s,"action",{actorId:id,actorSide:"hero",targetId:e.id,targetSide:"enemy",label:h.name+" · Normal attack",effect:"attack"});u.meter=0;u.guard=false;damage(s,id,e,a.atk);gain(u,normalGain(h,u));u.basicCount=(u.basicCount||0)+1;b.last="attack";}
    else if(action==="guard"){emit(s,"action",{actorId:id,actorSide:"hero",label:h.name+" · Guard",effect:"guard"});u.meter=0;u.guard=true;gain(u,1);if(h.trait==="guardShield")shield(s,id,a.hp*.1);line(b,h.name+" guards and gains 1 SP.");emit(s,"status",{targetId:id,targetSide:"hero",label:"Guard · +1 SP"});b.last="guard";}
    else if(action==="skill0"||action==="skill1"){
      const sk=activeSkills(s,id)[Number(action.slice(-1))];if(!sk||u.sp<sk.cost)return false;const tk=targetKind(s,action);emit(s,"action",{actorId:id,actorSide:"hero",targetId:tk==="enemy"?e.id:tk==="ally"?friend:null,targetSide:tk==="enemy"?"enemy":tk==="ally"?"hero":null,label:h.name+" · "+sk.name,effect:"skill"});u.meter=0;u.guard=false;gain(u,-sk.cost);line(b,h.name+" uses "+sk.name+".");const p=a.atk*sk.power,restore=p*(h.trait==="healing"?1.15:1);
      switch(sk.effect){
        case "hit":damage(s,id,e,p);break;
        case "pierce":damage(s,id,e,p,.75);break;
        case "aoe":alive.forEach(x=>damage(s,id,x,p));break;
        case "stun":damage(s,id,e,p);stunFoe(s,e);break;
        case "expose":damage(s,id,e,p);status(s,e,"expose",2,"enemy");shiftMeter(s,e,"enemy",-15,"Marked");break;
        case "burn":damage(s,id,e,p);e.burn=3;e.burnPower=Math.max(e.burnPower||0,Math.round(a.atk*.24),1);break;
        case "poison":damage(s,id,e,p);e.poison=3;e.poisonPower=Math.max(e.poisonPower||0,Math.round(a.atk*.24),1);break;
        case "slow":damage(s,id,e,p);status(s,e,"slow",2,"enemy");shiftMeter(s,e,"enemy",-15,"Slowed");break;
        case "haste":damage(s,id,e,p);status(s,u,"haste",2,"hero");shiftMeter(s,u,"hero",10,"Haste");break;
        case "weaken":damage(s,id,e,p);status(s,e,"weak",2,"enemy");break;
        case "ward":living(s).forEach(x=>shield(s,x,restore));break;
        case "heal":heal(s,recipient,restore);break;
        case "healAll":living(s).forEach(x=>heal(s,x,restore));break;
        case "charge":{const others=b.units.filter(x=>x.id!==id&&s.heroes[x.id].hp>0);others.forEach(x=>{gain(x,1);shiftMeter(s,x,"hero",15,"Relay");});gain(u,1);if(!others.length)shiftMeter(s,u,"hero",15,"Relay");break;}
        case "revive":{const dead=s.party.find(x=>s.heroes[x].hp<=0);heal(s,s.party.includes(ally)?ally:dead||friend,restore,true);break;}
        case "taunt":damage(s,id,e,p);shield(s,id,restore*.65);status(s,u,"taunt",2,"hero");break;
        case "buffAll":living(s).forEach(x=>status(s,unit(s,x),"buff",2,"hero"));break;
        case "fortify":shield(s,recipient,restore);status(s,unit(s,recipient),"fortify",2,"hero");break;
        case "execute":damage(s,id,e,p*(e.hp/e.maxHp<.35?2:1));break;
        case "regen":heal(s,recipient,restore);unit(s,recipient).regen=3;unit(s,recipient).regenPower=Math.max(1,Math.round(restore*.24));break;
        case "drain":heal(s,id,damage(s,id,e,p)*.35*(h.trait==="healing"?1.15:1));break;
        case "sacrifice":s.heroes[id].hp=Math.max(1,s.heroes[id].hp-Math.round(a.hp*.08));damage(s,id,e,p);break;
        case "cleanse":heal(s,recipient,restore);shield(s,recipient,restore*.55);unit(s,recipient).weak=0;unit(s,recipient).slow=0;unit(s,recipient).burn=0;unit(s,recipient).poison=0;unit(s,recipient).burnPower=0;unit(s,recipient).poisonPower=0;break;
        case "double":damage(s,id,e,p);damage(s,id,e,p);break;
        case "intercept":u.guard=true;shield(s,id,restore);status(s,u,"taunt",2,"hero");break;
        case "riposte":damage(s,id,e,p);u.guard=true;break;
        case "triage":heal(s,recipient,restore);shield(s,recipient,restore*.55);break;
        case "markAll":alive.forEach(x=>{damage(s,id,x,p);status(s,x,"expose",2,"enemy");});break;
        case "rendAll":alive.forEach(x=>{damage(s,id,x,p);status(s,x,"weak",2,"enemy");});break;
        case "hasteAll":living(s).forEach(x=>{const v=unit(s,x);status(s,v,"haste",2,"hero");shiftMeter(s,v,"hero",12,"Quickening");});break;
        case "transfusion":heal(s,weak,damage(s,id,e,p)*.35*(h.trait==="healing"?1.15:1));break;
        case "purge":living(s).forEach(x=>{heal(s,x,restore);const v=unit(s,x);for(const k of ["weak","slow","burn","poison","burnPower","poisonPower"])v[k]=0;});break;
        case "regenAll":living(s).forEach(x=>{heal(s,x,restore);const v=unit(s,x);v.regen=3;v.regenPower=Math.max(1,Math.round(restore*.24));});break;
        case "vengeance":damage(s,id,e,p*(2-s.heroes[id].hp/a.hp));break;
        case "rally":living(s).forEach(x=>{if(x!==id)gain(unit(s,x),1);status(s,unit(s,x),"buff",2,"hero");});break;
        case "delayAll":alive.forEach(x=>{damage(s,id,x,p);shiftMeter(s,x,"enemy",-12,"Ambush");});break;
        case "accelerate":{const v=unit(s,recipient);status(s,v,"haste",2,"hero");shiftMeter(s,v,"hero",25,"Accelerated");break;}
        default:throw Error("Unknown skill effect "+sk.effect);
      }
      const statusLabel={stun:e.stun?"Stunned":"Control resisted",expose:"Exposed",burn:"Burn",poison:"Poison",slow:"Slowed",weaken:"Weakened",haste:"Haste",taunt:"Taunt",buffAll:"Party attack up",fortify:"Defense up",regen:"Regeneration",cleanse:"Cleansed",charge:"SP restored",ward:"Party shield",intercept:"Guard · Taunt",riposte:"Guard",triage:"Triage",markAll:"Party exposed",rendAll:"Foes weakened",hasteAll:"Party haste",purge:"Party cleansed",regenAll:"Party regeneration",rally:"Party rallied",accelerate:"Haste"}[sk.effect];
      if(statusLabel){const foe=["stun","expose","burn","poison","slow","weaken"].includes(sk.effect),allyTarget=["fortify","regen","cleanse","triage","accelerate"].includes(sk.effect);
        if(!foe||e.hp>0)emit(s,"status",{targetId:foe?e.id:allyTarget?recipient:id,targetSide:foe?"enemy":"hero",label:statusLabel});}
      b.last="skill";
    }else return false;
    if(u.dealt){u.first=false;u.dealt=false;}if(u.killsThisAction){gain(u,1);u.killsThisAction=0;}finishTurn(s);settle(s);return true;
  }
  function auto(s){
    const b=s.battle,id=current(s);if(!b||!id)return false;const h=H[id],u=unit(s,id),weak=living(s).slice().sort((a,z)=>s.heroes[a].hp/stats(s,a).hp-s.heroes[z].hp/stats(s,z).hp)[0],hurt=s.heroes[weak].hp/stats(s,weak).hp<.65,dead=s.party.find(x=>s.heroes[x].hp<=0),e=foesAlive(b).slice().sort((a,z)=>a.hp-z.hp)[0];
    for(const i of [0,1]){const sk=activeSkills(s,id)[i],f=sk.effect;if(sk.cost>u.sp)continue;if(["heal","healAll","regen","revive","cleanse","triage","purge","regenAll"].includes(f)&&!hurt&&!(f==="revive"&&dead)&&!((f==="cleanse"||f==="purge")&&b.units.some(x=>x.weak||x.slow||x.burn||x.poison)))continue;if(["ward","fortify","intercept"].includes(f)&&b.units.some(x=>x.shield>stats(s,x.id).hp*.15))continue;if(f==="charge"&&(living(s).length<2||b.units.every(x=>x.id===id||s.heroes[x.id].hp<=0||x.sp>=C.maxSP-1)))continue;if((f==="buffAll"||f==="rally")&&u.buff)continue;if(f==="hasteAll"&&b.units.every(x=>x.haste>0||s.heroes[x.id].hp<=0))continue;if(f==="stun"&&(e.boss||e.stun||e.stunResist))continue;if(f==="accelerate"){const best=b.units.filter(x=>s.heroes[x.id].hp>0&&!x.haste).sort((a,z)=>stats(s,z.id).atk-stats(s,a.id).atk)[0];if(!best||s.party.length<2)continue;return act(s,"skill"+i,e.id,best.id);}return act(s,"skill"+i,e.id,f==="revive"&&dead?dead:weak);}
    return act(s,"normal",e.id,weak);
  }
  L.combat={stats,affinity,enemy,make,current,order,living,foesAlive,heal,act,auto,settle,snapshot,emit,capture,targetKind,allSkills,normalizeLoadout,activeSkills,enemyProfile,chooseEnemyTargets,GAUGE,effectiveSpeed,normalGain,basicDescription,advanceMeters,forecast,restoreBattle,sweepDue,shiftMeter,enemyGrowth,focusOptions,normalizeFocuses,focusTotals};
})(globalThis.Lucky ||= {});
