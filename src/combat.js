(function installCombat(L){
  const C=L.content,H=C.H,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),scale=lv=>Math.pow(1.115,Math.min(250,lv-1));
  function affinity(a,b){
    for(const group of [C.pentad,C.triad]){
      const i=group.indexOf(a),j=group.indexOf(b);if(i<0||j<0)continue;
      const d=(j-i+group.length)%group.length;if(!d)return 1;
      // Directed perimeter and star: clockwise one is +10%, clockwise two is +5%.
      if(group.length===5)return [1,1.10,1.05,.95,.90][d];
      return d===1?1.15:.85;
    }return 1;
  }
  function stats(s,id){
    const h=H[id],u=s.heroes[id],m=scale(u.level)*(1+u.rank*.09),v={hp:h.hp*m,atk:h.atk*m,def:h.def*m,speed:h.speed+Math.floor((u.level-1)*.6),pierce:0,sp:h.trait==="startSP"?3:1};
    if(h.trait==="frontArmor"&&s.party.find(x=>s.heroes[x].hp>0)===id)v.def*=1.15;
    for(const gid of Object.values(u.gear)){const g=s.gear.find(x=>x.id===gid);if(g)for(const [k,n] of Object.entries(g.stats))v[k]=(v[k]||0)+n;}
    for(const k of ["hp","atk","def","speed"])v[k]=Math.round(v[k]);v.sp=clamp(v.sp,0,5);return v;
  }
  function enemy(seed,biome,level,id,factor=1,boss=false){
    const m=scale(level),n=L.world.hash(seed,id,"species")%biome.enemies.length,name=boss?biome.boss:biome.enemies[n],type=boss?biome.type:biome.enemyTypes[n];
    const hp=Math.round(88*m*factor*(boss?2.25:1)),atk=Math.round(22*m*factor*(boss?1.24:1));
    return {id,name,type,level,hp,maxHp:hp,atk,def:Math.round(4*m*factor),speed:78+L.world.hash(seed,id,"speed")%37+Math.floor((level-1)*.6)+(boss?6:0),boss,expose:0,stun:0,weak:0,slow:0,burn:0,burnPower:0,poison:0,poisonPower:0};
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
    view.region=b.kind==="dungeon"?L.world.dungeon(s.seed,b.info.id)?.region:b.info.region;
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
  const allyEffects=new Set(["heal","revive","fortify","regen","cleanse","triage"]);
  const allSkills=h=>[...h.skills.map(k=>({...k,unlock:1})),...(h.advancedSkills||[])];
  function normalizeLoadout(s,id){
    const h=H[id],u=s.heroes[id];if(!h||!u)return [0,1];
    const pool=allSkills(h),valid=n=>Number.isInteger(n)&&pool[n]&&u.level>=pool[n].unlock;
    const preferred=Array.isArray(u.loadout)?u.loadout:[0,1],out=[];
    for(const n of [...preferred,0,1])if(valid(n)&&!out.includes(n)&&out.length<2)out.push(n);
    return out;
  }
  function activeSkills(s,id){const h=H[id];return h?normalizeLoadout(s,id).map(i=>allSkills(h)[i]):[];}
  function targetKind(s,action){
    if(action==="normal")return "enemy";
    if(action==="guard")return "none";
    const sk=activeSkills(s,current(s))[Number(action.slice(-1))];
    return enemyEffects.has(sk?.effect)?"enemy":allyEffects.has(sk?.effect)?"ally":"none";
  }
  function line(b,msg){b.log.push(msg);if(b.log.length>14)b.log.shift();}
  function unit(s,id){return s.battle.units.find(x=>x.id===id);}
  function order(s){
    const b=s.battle;
    return [...living(s).map(id=>({side:"hero",id,speed:Math.round(stats(s,id).speed*(unit(s,id).haste?1.35:1)*(unit(s,id).slow?.65:1))})),...foesAlive(b).map(e=>({side:"enemy",id:e.id,speed:Math.round(e.speed*(e.slow?.65:1))}))].sort((a,z)=>z.speed-a.speed||(a.side===z.side?String(a.id).localeCompare(String(z.id)):a.side==="hero"?-1:1));
  }
  function make(s,kind,info,foes){
    const b={kind,info,foes,units:s.party.map(id=>({id,sp:stats(s,id).sp,shield:0,guard:false,haste:0,buff:0,fortify:0,regen:0,regenPower:0,taunt:0,hitCount:0,first:true,dealt:false,weak:0,slow:0,burn:0,burnPower:0,poison:0,poisonPower:0})),round:1,cursor:0,index:0,order:[],log:["Encounter begins."],last:"start",seq:0};
    return b;
  }
  function current(s){const b=s.battle;return b?.order[b.cursor]?.side==="hero"?b.order[b.cursor].id:null;}
  function gain(u,n){u.sp=clamp(u.sp+n,0,5);}
  function shield(s,id,n){const u=unit(s,id);if(u&&s.heroes[id].hp>0){const old=u.shield;u.shield=Math.min(stats(s,id).hp,u.shield+Math.round(n));if(u.shield>old)emit(s,"shield",{targetId:id,targetSide:"hero",amount:u.shield-old,label:"Shield"});}}
  function heal(s,id,n,revive=false){
    const u=s.heroes[id];if(!u||u.hp<=0&&!revive)return;
    const old=u.hp;u.hp=Math.min(stats(s,id).hp,u.hp+Math.round(n));if(s.battle&&u.hp>old){line(s.battle,H[id].name+" recovers "+(u.hp-old)+" HP.");emit(s,"heal",{targetId:id,targetSide:"hero",amount:u.hp-old,label:old<=0?"Revived":"Recovery"});}
  }
  function damage(s,id,e,n,ignore=0){
    if(!e||e.hp<=0)return 0;
    const a=stats(s,id),h=H[id],u=unit(s,id);let adv=affinity(h.type,e.type),m=e.expose?1.25:1;
    if(h.trait==="advantage"&&adv>1)adv+=.08;if(h.trait==="heavyFirst"&&u.first)m*=1.25;if(h.trait==="statusDamage"&&(e.expose||e.stun||e.weak||e.slow||e.burn||e.poison))m*=1.15;
    if(h.trait==="lowHP"&&s.heroes[id].hp<a.hp*.5)m*=1.25;if(h.trait==="shieldStrike"&&u.shield>0)m*=1.15;if(u.buff)m*=1.3;if(u.weak)m*=.75;
    const dmg=Math.max(1,Math.round(n*adv*m-e.def*(1-clamp(ignore+a.pierce,0,1)))),actual=Math.min(e.hp,dmg);
    e.hp=Math.max(0,e.hp-dmg);u.dealt=true;line(s.battle,h.name+" deals "+actual+" to "+e.name+".");
    if(!e.hp&&h.trait==="killSP")gain(u,2);
    emit(s,"damage",{actorId:id,actorSide:"hero",targetId:e.id,targetSide:"enemy",amount:actual,affinity:adv>1?"Advantage":adv<1?"Resist":"",label:e.hp<=0?"Defeated":"Impact"});
    return actual;
  }
  // Deterministic target profiles make formation matter without a guaranteed
  // left-to-right queue. Re-evaluate at each enemy action, after taunts/heals.
  function enemyProfile(s,e){
    if(e.boss)return "balanced";
    return e.profile||["balanced","hunter","disruptor"][L.world.hash(s.seed,e.id,"target-profile")%3];
  }
  function chooseEnemyTargets(s,e){
    const b=s.battle,all=living(s);if(!all.length)return [];
    if(e.boss&&b.round%3===0)return all;
    const taunts=all.filter(id=>unit(s,id).taunt>0),pool=taunts.length?taunts:all,profile=enemyProfile(s,e);
    const weights=pool.map(id=>{
      const u=s.heroes[id],v=unit(s,id),h=H[id],a=stats(s,id),slot=s.party.indexOf(id);
      let weight=[1.6,1,.85][slot]||1;
      if(["Vanguard","Sentinel"].includes(h.role))weight*=1.65;
      if(profile==="hunter")weight*=.7+2.8*(1-u.hp/a.hp);
      if(profile==="disruptor")weight*=.7+.36*v.sp;
      return weight;
    });
    let roll=L.world.roll(s.seed,b.info.id||"",e.id,b.round,b.seq,"target")*weights.reduce((a,n)=>a+n,0);
    for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<0)return [pool[i]];}
    return [pool[pool.length-1]];
  }
  function enemyTurn(s,e){
    const b=s.battle;if(!e||e.hp<=0)return;
    for(const tag of ["burn","poison"])if(e[tag]&&e.hp>0){const n=Math.min(e.hp,e[tag+"Power"]);e.hp-=n;line(b,e.name+" takes "+n+" "+tag+" damage.");e[tag]--;emit(s,"damage",{targetId:e.id,targetSide:"enemy",amount:n,label:tag==="burn"?"Burn":"Poison"});}
    if(e.hp<=0)return;
    if(e.stun){e.stun--;line(b,e.name+" is stunned.");emit(s,"status",{targetId:e.id,targetSide:"enemy",label:"Stunned · turn skipped"});}
    else{
      const sweep=e.boss&&b.round%3===0,targets=chooseEnemyTargets(s,e);
      emit(s,"action",{actorId:e.id,actorSide:"enemy",targetId:targets[0],targetSide:"hero",label:e.name+" · "+(sweep?"Sweeping strike":"Attack → "+(H[targets[0]]?.name||"party")),effect:"attack"});
      for(const id of targets){if(!id)continue;
        const u=s.heroes[id],v=unit(s,id),a=stats(s,id),h=H[id];let n=Math.max(1,Math.round(e.atk*(sweep?.8:1)*(e.weak?.75:1)*affinity(e.type,h.type)-a.def*(v.fortify?1.35:1)));
        if(v.guard)n=Math.max(1,Math.round(n*.4));v.hitCount++;if(h.trait==="evade"&&v.hitCount%3===0)n=Math.max(1,Math.round(n*.4));
        const absorbed=Math.min(n,v.shield);v.shield-=absorbed;u.hp=Math.max(0,u.hp-(n-absorbed));line(b,e.name+" hits "+h.name+" for "+(n-absorbed)+(absorbed?" ("+absorbed+" absorbed)":"")+".");
        emit(s,"damage",{actorId:e.id,actorSide:"enemy",targetId:id,targetSide:"hero",amount:n-absorbed,absorbed,affinity:affinity(e.type,h.type)>1?"Advantage":affinity(e.type,h.type)<1?"Resist":"",label:u.hp<=0?"Fallen":"Impact"});
        if(b.round%3===0&&n>absorbed&&u.hp>0){const status={Ember:"burn",Verdant:"poison",Frost:"slow",Umbral:"weak"}[e.type];if(status){v[status]=3;if(status==="burn"||status==="poison")v[status+"Power"]=Math.max(1,Math.round(e.atk*.16));line(b,h.name+" suffers "+status+".");emit(s,"status",{targetId:id,targetSide:"hero",label:status[0].toUpperCase()+status.slice(1)});}}
      }
    }
    for(const tag of ["expose","weak"])if(e[tag])e[tag]--;
    b.last="enemy";b.seq++;
  }
  function newRound(s){
    const b=s.battle;b.round++;b.cursor=0;
    for(const u of b.units){for(const tag of ["haste","buff","fortify","taunt","weak","slow"])if(u[tag])u[tag]--;if(u.regen){heal(s,u.id,u.regenPower);u.regen--;}for(const tag of ["burn","poison"])if(u[tag]&&s.heroes[u.id].hp>0){const n=Math.min(s.heroes[u.id].hp,u[tag+"Power"]);s.heroes[u.id].hp-=n;u[tag]--;line(b,H[u.id].name+" takes "+n+" "+tag+" damage.");emit(s,"damage",{targetId:u.id,targetSide:"hero",amount:n,label:tag==="burn"?"Burn":"Poison"});}if(H[u.id].trait==="roundSP"&&b.round%3===0&&s.heroes[u.id].hp>0)gain(u,1);}
    for(const e of b.foes)if(e.slow)e.slow--;b.order=order(s);emit(s,"round",{label:"Round "+b.round});
  }
  function settle(s){
    const b=s.battle;if(!b)return;
    if(!b.order.length){b.order=order(s);emit(s,"encounter",{label:"Encounter begins"});}
    // Process enemy actions automatically until a living hero's input is needed.
    while(s.battle===b){
      if(!foesAlive(b).length){L.game.finishBattle(s,true);return;}
      if(!living(s).length){L.game.finishBattle(s,false);return;}
      if(b.cursor>=b.order.length){newRound(s);continue;}
      const entry=b.order[b.cursor];
      if(entry.side==="hero"&&s.heroes[entry.id]?.hp>0){b.index=b.units.findIndex(u=>u.id===entry.id);return;}
      if(entry.side==="enemy")enemyTurn(s,b.foes.find(e=>e.id===entry.id));b.cursor++;
    }
  }
  function act(s,action,target,ally){
    const b=s.battle,id=current(s);if(!b||!id||s.heroes[id].hp<=0)return false;
    const h=H[id],u=unit(s,id),a=stats(s,id),alive=foesAlive(b),e=alive.find(x=>x.id===target)||alive[0],weak=living(s).slice().sort((x,y)=>s.heroes[x].hp/stats(s,x).hp-s.heroes[y].hp/stats(s,y).hp)[0],friend=s.party.includes(ally)?ally:weak,recipient=s.heroes[friend]?.hp>0?friend:weak;
    if(action==="normal"){emit(s,"action",{actorId:id,actorSide:"hero",targetId:e.id,targetSide:"enemy",label:h.name+" · Normal attack",effect:"attack"});u.guard=false;damage(s,id,e,a.atk);gain(u,h.trait==="chargeNormal"?2:1);b.last="attack";}
    else if(action==="guard"){emit(s,"action",{actorId:id,actorSide:"hero",label:h.name+" · Guard",effect:"guard"});u.guard=true;gain(u,1);if(h.trait==="guardShield")shield(s,id,a.hp*.1);line(b,h.name+" guards and gains 1 SP.");emit(s,"status",{targetId:id,targetSide:"hero",label:"Guard · +1 SP"});b.last="guard";}
    else if(action==="skill0"||action==="skill1"){
      const sk=activeSkills(s,id)[Number(action.slice(-1))];if(!sk||u.sp<sk.cost)return false;const tk=targetKind(s,action);emit(s,"action",{actorId:id,actorSide:"hero",targetId:tk==="enemy"?e.id:tk==="ally"?friend:null,targetSide:tk==="enemy"?"enemy":tk==="ally"?"hero":null,label:h.name+" · "+sk.name,effect:"skill"});u.guard=false;gain(u,-sk.cost);line(b,h.name+" uses "+sk.name+".");const p=a.atk*sk.power,restore=p*(h.trait==="healing"?1.15:1);
      switch(sk.effect){
        case "hit":damage(s,id,e,p);break;
        case "pierce":damage(s,id,e,p,.75);break;
        case "aoe":alive.forEach(x=>damage(s,id,x,p));break;
        case "stun":damage(s,id,e,p);e.stun=Math.max(e.stun,1);break;
        case "expose":e.expose=3;damage(s,id,e,p);break;
        case "burn":damage(s,id,e,p);e.burn=3;e.burnPower=Math.max(1,Math.round(a.atk*.32));break;
        case "poison":damage(s,id,e,p);e.poison=4;e.poisonPower=Math.max(1,Math.round(a.atk*.25));break;
        case "slow":damage(s,id,e,p);e.slow=4;break;
        case "haste":damage(s,id,e,p);u.haste=4;break;
        case "weaken":damage(s,id,e,p);e.weak=3;break;
        case "ward":living(s).forEach(x=>shield(s,x,restore));break;
        case "heal":heal(s,recipient,restore);break;
        case "healAll":living(s).forEach(x=>heal(s,x,restore));break;
        case "charge":b.units.filter(x=>x.id!==id&&s.heroes[x.id].hp>0).forEach(x=>gain(x,2));gain(u,1);break;
        case "revive":{const dead=s.party.find(x=>s.heroes[x].hp<=0);heal(s,s.party.includes(ally)?ally:dead||friend,restore,true);break;}
        case "taunt":damage(s,id,e,p);shield(s,id,restore*.65);u.taunt=3;break;
        case "buffAll":living(s).forEach(x=>unit(s,x).buff=4);break;
        case "fortify":shield(s,recipient,restore);unit(s,recipient).fortify=4;break;
        case "execute":damage(s,id,e,p*(e.hp/e.maxHp<.35?2:1));break;
        case "regen":heal(s,recipient,restore);unit(s,recipient).regen=3;unit(s,recipient).regenPower=Math.round(restore*.35);break;
        case "drain":heal(s,id,damage(s,id,e,p)*.5*(h.trait==="healing"?1.15:1));break;
        case "sacrifice":s.heroes[id].hp=Math.max(1,s.heroes[id].hp-Math.round(a.hp*.08));damage(s,id,e,p);break;
        case "cleanse":heal(s,recipient,restore);shield(s,recipient,restore*.55);unit(s,recipient).weak=0;unit(s,recipient).slow=0;unit(s,recipient).burn=0;unit(s,recipient).poison=0;break;
        case "double":damage(s,id,e,p);damage(s,id,e,p);break;
        case "intercept":u.guard=true;shield(s,id,restore);u.taunt=3;break;
        case "riposte":damage(s,id,e,p);u.guard=true;break;
        case "triage":heal(s,recipient,restore);shield(s,recipient,restore*.55);break;
        case "markAll":alive.forEach(x=>{x.expose=3;damage(s,id,x,p);});break;
        case "rendAll":alive.forEach(x=>{damage(s,id,x,p);x.weak=3;});break;
        case "hasteAll":living(s).forEach(x=>unit(s,x).haste=4);break;
        case "transfusion":heal(s,weak,damage(s,id,e,p)*.5*(h.trait==="healing"?1.15:1));break;
        case "purge":living(s).forEach(x=>{heal(s,x,restore);const v=unit(s,x);for(const k of ["weak","slow","burn","poison"])v[k]=0;});break;
        case "regenAll":living(s).forEach(x=>{heal(s,x,restore);const v=unit(s,x);v.regen=3;v.regenPower=Math.round(restore*.35);});break;
        case "vengeance":damage(s,id,e,p*(2-s.heroes[id].hp/a.hp));break;
        case "rally":living(s).forEach(x=>{if(x!==id)gain(unit(s,x),2);unit(s,x).buff=4;});break;
        default:throw Error("Unknown skill effect "+sk.effect);
      }
      const statusLabel={stun:"Stunned",expose:"Exposed",burn:"Burn",poison:"Poison",slow:"Slowed",weaken:"Weakened",haste:"Haste",taunt:"Taunt",buffAll:"Party attack up",fortify:"Defense up",regen:"Regeneration",cleanse:"Cleansed",charge:"SP restored",ward:"Party shield",intercept:"Guard · Taunt",riposte:"Guard",triage:"Triage",markAll:"Party exposed",rendAll:"Foes weakened",hasteAll:"Party haste",purge:"Party cleansed",regenAll:"Party regeneration",rally:"Party rallied"}[sk.effect];
      if(statusLabel){const foe=["stun","expose","burn","poison","slow","weaken"].includes(sk.effect),allyTarget=["fortify","regen","cleanse","triage"].includes(sk.effect);
        if(!foe||e.hp>0)emit(s,"status",{targetId:foe?e.id:allyTarget?recipient:id,targetSide:foe?"enemy":"hero",label:statusLabel});}
      b.last="skill";
    }else return false;
    if(u.dealt){u.first=false;u.dealt=false;}b.cursor++;b.seq++;settle(s);return true;
  }
  function auto(s){
    const b=s.battle,id=current(s);if(!b||!id)return false;const h=H[id],u=unit(s,id),weak=living(s).slice().sort((a,z)=>s.heroes[a].hp/stats(s,a).hp-s.heroes[z].hp/stats(s,z).hp)[0],hurt=s.heroes[weak].hp/stats(s,weak).hp<.65,dead=s.party.find(x=>s.heroes[x].hp<=0),e=foesAlive(b).slice().sort((a,z)=>a.hp-z.hp)[0];
    for(const i of [0,1]){const sk=activeSkills(s,id)[i],f=sk.effect;if(sk.cost>u.sp)continue;if(["heal","healAll","regen","revive","cleanse","triage","purge","regenAll"].includes(f)&&!hurt&&!(f==="revive"&&dead)&&!((f==="cleanse"||f==="purge")&&b.units.some(x=>x.weak||x.slow||x.burn||x.poison)))continue;if(["ward","fortify","intercept"].includes(f)&&b.units.some(x=>x.shield>stats(s,x.id).hp*.15))continue;if(f==="charge"&&(s.party.length<2||b.units.every(x=>x.id===id||x.sp>=4)))continue;if((f==="buffAll"||f==="rally")&&u.buff)continue;if(f==="hasteAll"&&b.units.every(x=>x.haste>1||s.heroes[x.id].hp<=0))continue;return act(s,"skill"+i,e.id,f==="revive"&&dead?dead:weak);}
    return act(s,"normal",e.id,weak);
  }
  L.combat={stats,affinity,enemy,make,current,order,living,foesAlive,heal,act,auto,settle,snapshot,emit,capture,targetKind,allSkills,normalizeLoadout,activeSkills,enemyProfile,chooseEnemyTargets};
})(globalThis.Lucky ||= {});
