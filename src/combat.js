(function installCombat(L){
  const C=L.content,H=C.H;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),scale=lv=>Math.pow(1.115,Math.min(250,lv-1));
  function stats(s,id){
    const h=H[id],u=s.heroes[id],m=scale(u.level)*(1+u.rank*.09),v={hp:h.hp*m,atk:h.atk*m,def:h.def*m,pierce:0,sp:h.startSP||1};
    if((id==="brann"||id==="tarn")&&s.party[0]===id)v.def*=1.15;
    for(const gid of Object.values(u.gear)){const g=s.gear.find(x=>x.id===gid);if(g)for(const [k,n] of Object.entries(g.stats))v[k]=(v[k]||0)+n;}
    v.hp=Math.round(v.hp);v.atk=Math.round(v.atk);v.def=Math.round(v.def);v.sp=clamp(v.sp,0,5);return v;
  }
  function enemy(seed,biome,level,id,factor=1,boss=false){
    const m=scale(level),name=boss?biome.boss:biome.enemies[L.world.hash(seed,id)%biome.enemies.length];
    const hp=Math.round(88*m*factor*(boss?2.25:1)),atk=Math.round(22*m*factor*(boss?1.24:1));
    return {id,name,type:biome.type,level,hp,maxHp:hp,atk,def:Math.round(4*m*factor),boss,expose:0,stun:0};
  }
  function make(s,kind,info,foes){
    return {kind,info,foes,units:s.party.map(id=>({id,sp:stats(s,id).sp,shield:0,guard:false})),round:1,index:0,log:["Encounter begins."],last:"start",seq:0};
  }
  function line(b,msg){b.log.push(msg);if(b.log.length>12)b.log.shift();}
  function current(s){const b=s.battle;if(!b)return null;return b.units[b.index]?.id||null;}
  const living=(s)=>s.party.filter(id=>s.heroes[id].hp>0);
  const foesAlive=b=>b.foes.filter(e=>e.hp>0);
  function damage(s,id,e,n,ignore=0){
    const a=stats(s,id),h=H[id],adv=C.types[h.type]===e.type?1.15:C.types[e.type]===h.type?.90:1,m=e.expose>0?(id==="sable"?1.35:1.25):1;
    const dmg=Math.max(1,Math.round(n*adv*m-e.def*(1-clamp(ignore+a.pierce,0,1))));
    e.hp=Math.max(0,e.hp-dmg);line(s.battle,h.name+" deals "+dmg+" to "+e.name+".");return dmg;
  }
  function heal(s,id,n,revive=false){
    const u=s.heroes[id],max=stats(s,id).hp;if(u.hp<=0&&!revive)return;
    const old=u.hp;u.hp=Math.min(max,u.hp+Math.round(n));if(s.battle&&u.hp>old)line(s.battle,H[id].name+" recovers "+(u.hp-old)+" HP.");
  }
  function enemyPhase(s){
    const b=s.battle;
    for(const e of foesAlive(b)){
      if(e.stun){e.stun--;line(b,e.name+" is stunned.");continue;}
      const all=living(s);if(!all.length)break;
      const sweep=e.boss&&b.round%3===0,targets=sweep?all:[all[0]];
      for(const id of targets){
        const u=s.heroes[id],unit=b.units.find(v=>v.id===id),a=stats(s,id),h=H[id],adv=C.types[e.type]===h.type?1.15:C.types[h.type]===e.type?.90:1;
        let n=Math.max(1,Math.round(e.atk*(sweep?.8:1)*adv-a.def));if(unit.guard)n=Math.max(1,Math.round(n*.4));
        const shield=Math.min(n,unit.shield);unit.shield-=shield;u.hp=Math.max(0,u.hp-(n-shield));line(b,e.name+" hits "+h.name+" for "+(n-shield)+(shield?" ("+shield+" absorbed)":"")+".");
      }
      if(e.expose)e.expose--;
    }
    b.units.forEach(u=>u.guard=false);b.round++;b.index=0;b.last="enemy";b.seq++;
  }
  function settle(s){
    const b=s.battle;if(!b)return;
    if(!foesAlive(b).length){L.game.finishBattle(s,true);return;}
    if(!living(s).length){L.game.finishBattle(s,false);return;}
    while(b.index<b.units.length&&s.heroes[b.units[b.index].id].hp<=0)b.index++;
    if(b.index>=b.units.length){enemyPhase(s);if(!living(s).length){L.game.finishBattle(s,false);return;}while(b.index<b.units.length&&s.heroes[b.units[b.index].id].hp<=0)b.index++;}
  }
  function act(s,action,target,ally){
    const b=s.battle,id=current(s);if(!b||!id||s.heroes[id].hp<=0)return false;
    const h=H[id],u=b.units[b.index],a=stats(s,id),alive=foesAlive(b),e=alive.find(x=>x.id===target)||alive[0];
    const weakest=living(s).sort((x,y)=>s.heroes[x].hp/stats(s,x).hp-s.heroes[y].hp/stats(s,y).hp)[0];
    const friend=s.party.includes(ally)?ally:weakest;
    if(action==="normal"){damage(s,id,e,a.atk);u.sp=Math.min(5,u.sp+(["rook","kestrel","sol"].includes(id)?2:1));b.last="attack";}
    else if(action==="guard"){u.guard=true;u.sp=Math.min(5,u.sp+1);line(b,h.name+" braces and gains 1 SP.");b.last="guard";}
    else if(action==="skill0"||action==="skill1"){
      const sk=h.skills[Number(action.slice(-1))];if(u.sp<sk.cost)return false;
      if(sk.effect==="heal"&&s.heroes[friend].hp<=0)return false;
      u.sp-=sk.cost;line(b,h.name+" uses "+sk.name+".");const p=a.atk*sk.power;
      switch(sk.effect){
        case "hit":damage(s,id,e,p);break;
        case "pierce":damage(s,id,e,p,.75);break;
        case "aoe":alive.forEach(x=>damage(s,id,x,p));break;
        case "stun":damage(s,id,e,p);e.stun=Math.max(e.stun,1);break;
        case "expose":e.expose=3;damage(s,id,e,p);break;
        case "exposeAll":alive.forEach(x=>{x.expose=3;damage(s,id,x,p);});break;
        case "ward":living(s).forEach(x=>{const v=b.units.find(z=>z.id===x);v.shield=Math.min(stats(s,x).hp, v.shield+Math.round(p));});break;
        case "heal":heal(s,friend,p);break;
        case "healAll":living(s).forEach(x=>heal(s,x,p));break;
        case "charge":b.units.filter(x=>x.id!==id&&s.heroes[x.id].hp>0).forEach(x=>x.sp=Math.min(5,x.sp+1));heal(s,weakest,p*.6);break;
        case "revive":{const dead=s.party.find(x=>s.heroes[x].hp<=0);heal(s,s.heroes[friend].hp<=0?friend:dead||friend,p,true);break;}
      }b.last="skill";
    }else return false;
    b.index++;b.seq++;settle(s);return true;
  }
  function auto(s){
    const b=s.battle,id=current(s);if(!b||!id)return false;
    const h=H[id],u=b.units[b.index],weak=living(s).sort((a,z)=>s.heroes[a].hp/stats(s,a).hp-s.heroes[z].hp/stats(s,z).hp)[0],hurt=s.heroes[weak].hp/stats(s,weak).hp<.66,dead=s.party.find(x=>s.heroes[x].hp<=0);
    const e=foesAlive(b).slice().sort((a,z)=>a.hp-z.hp)[0];
    for(let i=1;i>=0;i--){const sk=h.skills[i];if(sk.cost>u.sp)continue;const f=sk.effect;
      if(["heal","healAll","revive"].includes(f)&&!hurt&&!(f==="revive"&&dead))continue;
      if(f==="ward"&&b.units.some(x=>x.shield>stats(s,x.id).hp*.2))continue;
      if(f==="charge"&&b.units.every(x=>x.id===id||x.sp>=4))continue;
      if(f==="aoe"&&foesAlive(b).length===1&&h.skills[0].effect==="hit"&&h.skills[0].power>sk.power)continue;
      return act(s,"skill"+i,e.id,f==="revive"&&dead?dead:weak);
    }
    return act(s,"normal",e.id,weak);
  }
  L.combat={stats,enemy,make,current,living,foesAlive,heal,act,auto,settle};
})(globalThis.Lucky ||= {});
