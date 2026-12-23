(function installPresentation(L){
  const C=L.content,W=L.world,A=L.art,H=C.H;
  const durations={encounter:420,action:360,damage:680,heal:620,shield:580,status:430,round:260,end:450};
  function createPlayer(schedule=setTimeout,cancel=clearTimeout){
    let queue=[],position=0,timer=null,frame=null,busy=false,rate=1,notify=()=>{},done=()=>{},token=0;
    function finish(){if(timer!==null)cancel(timer);timer=null;token++;queue=[];frame=null;busy=false;const fn=done;done=()=>{};fn();}
    function step(generation){
      if(generation!==token)return;
      if(position>=queue.length){finish();return;}
      frame=queue[position++];notify();
      timer=schedule(()=>step(generation),Math.max(120,Math.round((durations[frame.type]||400)/rate)));
    }
    return {
      get busy(){return busy;},get frame(){return frame;},get rate(){return rate;},
      setRate(n){rate=n===2?2:1;},
      play(frames,onFrame,onDone){if(busy)return false;if(!frames.length){onDone();return true;}queue=frames;position=0;notify=onFrame;done=onDone;busy=true;step(++token);return true;},
      skip(){if(busy)finish();}
    };
  }
  const statusNames={expose:"Exposed",stun:"Stunned",burn:"Burn",poison:"Poison",weak:"Weak",slow:"Slow",haste:"Haste",buff:"ATK up",fortify:"DEF up",regen:"Regen",taunt:"Taunt"};
  // Forecast uses the engine's scheduler on a copied snapshot.
  function initiativePreview(b){return L.combat.forecast(b,9);}
  function createRenderer(ui){
    const {esc,fmt,button,tag,progress,heading,section,icon,cost}=ui;
    const name=id=>H[id]?.name||id;
    function effectMarkup(frame,id,side){
      if(!frame||frame.targetId!==id||frame.targetSide!==side)return "";
      const type=frame.type;
      if(!["damage","heal","shield","status"].includes(type))return "";
      const label=type==="damage"?(frame.amount?"−"+fmt(frame.amount):"BLOCKED"):type==="heal"?"+"+fmt(frame.amount):type==="shield"?"+"+fmt(frame.amount):frame.label;
      const detail=[type==="damage"?frame.affinity||"":"",frame.label==="Impact"?"":frame.label,frame.absorbed?fmt(frame.absorbed)+" absorbed":""].filter(Boolean).join(" · ");
      const asset=L.assetManifest?.effects?.[type];
      return `<div class="battle-fx fx-${type}" aria-hidden="true">${asset?`<img src="${esc(asset)}" alt="">`:""}</div><div class="float-combat float-${type}" role="status"><strong>${esc(label)}</strong>${type!=="status"&&detail?`<small>${esc(detail)}</small>`:""}</div>`;
    }
    function stateClasses(frame,id,side){
      const actor=frame?.type==="action"&&frame.actorId===id&&frame.actorSide===side;
      const target=frame?.targetId===id&&frame.targetSide===side;
      return [actor?(frame.effect==="attack"?"fx-attack":frame.effect==="guard"?"fx-guard":"fx-cast"):"",target&&frame.type==="damage"?"fx-hurt":"",target&&["heal","shield","status"].includes(frame.type)?"fx-support":""].filter(Boolean).join(" ");
    }
    function actorPose(frame,id,hp,result){
      if(hp<=0)return "fallen";
      if(result)return "victory";
      if(frame?.type==="action"&&frame.actorSide==="hero"&&frame.actorId===id)return frame.effect==="attack"?"attack":frame.effect==="guard"?"guard":"cast";
      if(frame?.targetSide==="hero"&&frame.targetId===id)return frame.type==="damage"?"hurt":["heal","shield","status"].includes(frame.type)?"support":"idle";
      return "idle";
    }
    function marks(obj){return Object.entries(statusNames).filter(([k])=>obj[k]>0).map(([k,label])=>tag(label+" "+obj[k])).join("");}
    function meterMarkup(b,obj,side,hp){
      if(!b.timelineVersion||hp<=0)return "";
      const value=Math.floor(Math.max(0,Math.min(100,(obj.meter||0)/L.combat.GAUGE*100))+.000001);
      return `<div class="unit-action-meter ${side} ${value===100?"ready":""}"><span class="action-meter-label"><span>ACTION</span><b>${value===100?"READY":value+"%"}</b></span><span class="action-meter-track" role="progressbar" aria-label="Action meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><i style="width:${value}%"></i></span></div>`;
    }
    function scene(s,b,{frame=null,pending=null,busy=false,result=false,target=null,rate=1}={}){
      const reg=W.region(s.seed,b.region,s),turn=b.actor||b.order[b.cursor],night=b.kind!=="dungeon"&&b.info.clock?.night;
      const heroCards=b.units.map(v=>{
        const h=H[v.id],u=b.heroes[v.id],st=u.stats,eligible=!busy&&!result&&pending?.type==="ally"&&(u.hp>0||pending.revive),acting=turn?.side==="hero"&&turn.id===v.id;
        return `<button type="button" class="fighter battle-unit ally-card ${acting?"acting":""} ${u.hp<=0?"fallen":""} ${eligible?"valid-target":""} ${stateClasses(frame,v.id,"hero")}" data-act="ally-target" data-id="${esc(v.id)}" ${eligible?"":"disabled"} aria-label="${eligible?"Select ":""}${esc(h.name)} · ${fmt(u.hp)} HP" style="--hero:${h.color}"><div class="fighter-art">${A.battleFigure(h,actorPose(frame,v.id,u.hp,result))}${v.shield?`<span class="shield">◈ ${fmt(v.shield)}</span>`:""}${v.guard?'<span class="shield guard-badge">GUARD</span>':""}${effectMarkup(frame,v.id,"hero")}${eligible?'<span class="target-ring">SELECT ALLY</span>':""}</div><b>${esc(h.name)}</b><small>Lv ${u.level} · ${h.type} · SPD ${L.combat.effectiveSpeed(st.speed,v,"hero")}</small>${progress(u.hp,st.hp)}<small>${fmt(u.hp)} / ${fmt(st.hp)} HP</small>${result?"":meterMarkup(b,v,"hero",u.hp)}<div class="sp">${Array.from({length:C.maxSP},(_,j)=>`<i class="${j<v.sp?"filled":""}"></i>`).join("")}<small>${v.sp}/${C.maxSP} SP</small></div><div class="row wrap battle-statuses">${marks(v)}</div></button>`;
      }).join("");
      const enemies=b.foes.map(e=>{
        const eligible=!busy&&!result&&e.hp>0&&pending?.type==="enemy",canSelect=!busy&&!result&&e.hp>0&&(!pending||eligible);
        return `<button type="button" class="enemy-card battle-unit ${e.id===target?"targeted":""} ${e.hp<=0?"fallen":""} ${eligible?"valid-target":""} ${stateClasses(frame,e.id,"enemy")}" data-act="target" data-id="${esc(e.id)}" ${canSelect?"":"disabled"} aria-label="${eligible?"Select ":""}${esc(e.name)} · ${fmt(e.hp)} HP" style="--enemy:${C.typeColors[e.type]||reg.biome.accent}"><div class="fighter-art">${A.enemy({...e,element:e.type},reg.biome.accent,reg.biome.id)}${effectMarkup(frame,e.id,"enemy")}${eligible?'<span class="target-ring">SELECT ENEMY</span>':""}</div><b>${esc(e.name)}</b><small>Lv ${e.level} · ${e.type} · SPD ${L.combat.effectiveSpeed(e.speed,e,"enemy")}</small><small class="enemy-intent">${L.combat.enemyProfile(s,e)==="hunter"?"Hunter · injured targets":L.combat.enemyProfile(s,e)==="disruptor"?"Disruptor · high SP":"Balanced targeting"}</small>${progress(e.hp,e.maxHp,"enemy")}<small>${fmt(e.hp)} / ${fmt(e.maxHp)} HP</small>${result?"":meterMarkup(b,e,"enemy",e.hp)}${e.hp>0&&L.combat.sweepDue(e)?'<span class="boss-sweep-warning">SWEEP NEXT ATTACK</span>':""}<div class="row wrap battle-statuses">${marks(e)}${e.boss?tag("Boss","gold"):""}</div></button>`;
      }).join("");
      const full=b.units.some(v=>A.battleAsset(H[v.id]));
      return `<div class="battle-arena ${full?"full-figure-stage":""} ${night?"night-encounter":""} ${result?"battle-finished":""}" style="--region:${reg.biome.accent};--play-rate:${rate}">${A.battleLandscape(reg.biome,b.kind==="dungeon")}<div class="battle-atmosphere" aria-hidden="true"></div><span class="battle-side-label ally-side-label">WAYFARERS</span><span class="battle-side-label enemy-side-label">ADVERSARIES</span><div class="battle-side">${heroCards}</div><div class="versus">VS</div><div class="battle-side foes">${enemies}</div></div>`;
    }
    function initiativeMarkup(b,biome){
      const {current,following}=initiativePreview(b),active=b.actor||b.order[b.cursor];
      const item=(entry,position)=>{
        const foe=entry.side==="enemy"?b.foes.find(x=>x.id===entry.id):null,h=entry.side==="hero"?H[entry.id]:null;
        const unit=entry.side==="hero"?b.units.find(x=>x.id===entry.id):foe;
        const label=h?.name||foe?.name||entry.id,now=position===0&&active?.id===entry.id&&active?.side===entry.side;
        const picture=h?A.portrait(h):foe?A.enemy({...foe,element:foe.type},biome.accent,biome.id):"";
        const icon=entry.skipped?"◇":unit?.haste?"↑":unit?.slow?"↓":"";
        return `<div class="initiative-unit ${entry.side} ${now?"current":""}" title="${esc(label)} · effective SPD ${entry.speed}${entry.at!=null?" · virtual time +"+entry.at.toFixed(1):""}"><div class="initiative-avatar">${picture}${icon?`<span class="initiative-status">${icon}</span>`:""}</div><div><b>${esc(label)}</b><small>${now?"NOW":entry.skipped?"SKIP":"#"+position} · SPD ${entry.speed}</small></div></div>`;
      };
      return `<section class="initiative cinematic-initiative action-timeline" aria-label="Action timeline"><div class="row spread"><span class="eyebrow">ACTION TIMELINE</span><small>Continuous speed · upcoming turns</small></div><div class="initiative-track">${current.length?current.map(x=>item(x,0)).join(""):""}${following.map((x,i)=>item(x,i+1)).join("")}</div><p class="timeline-note">Forecast assumes no new skills, damage, or status changes. Faster units may appear more than once. Meter fills only as combat advances; there is no real-time countdown.</p></section>`;
    }
    const actionGlyph={hit:"⚔",pierce:"↗",aoe:"✷",stun:"✦",expose:"◇",burn:"♨",poison:"❋",slow:"❄",haste:"ϟ",weaken:"▽",ward:"⛨",heal:"✚",healAll:"✚",charge:"✧",revive:"✚",taunt:"⛨",buffAll:"↑",fortify:"⛨",execute:"⚔",regen:"❋",drain:"◈",sacrifice:"♨",cleanse:"✦",double:"⚔",intercept:"⛨",riposte:"⚔",triage:"✚",markAll:"◇",rendAll:"✷",hasteAll:"ϟ",transfusion:"◈",purge:"✦",regenAll:"❋",vengeance:"⚔",rally:"✧",delayAll:"▽",accelerate:"ϟ"};
    function commandLabel(glyph,title,desc,key,effect){
      return `<span class="command-symbol">${A.skillArt(effect|| (key===4?"ward":"hit"),glyph)}</span><span class="command-copy"><b>${esc(title)}</b><small>${esc(desc)}</small></span><kbd>${key}</kbd>`;
    }
    function battlePage(s,b,options={}){
      const {busy=false,frame=null,pending=null,target=null,rate=1}=options,reg=W.region(s.seed,b.region,s),d=b.run?W.dungeon(s.seed,b.run.id,s):null,turn=b.actor||b.order[b.cursor],h=turn?.side==="hero"?H[turn.id]:null,u=h?b.units.find(v=>v.id===h.id):null,night=b.kind!=="dungeon"&&b.info.clock?.night;
      const actionText=busy?frame?.label||"Resolving encounter":pending?`Choose ${pending.type==="enemy"?"an enemy":"an ally"} for ${pending.label}`:h?`${h.name}'s turn`:turn?"Enemy turn":"Encounter resolving";
      const initiative=initiativeMarkup(b,reg.biome);
      const speedButton=button(rate===1?"Speed 1×":"Speed 2×","battle-speed",{},false,"small");
      const actions=h&&u&&!busy?`<div class="action-panel"><div class="row spread"><div><div class="actor-command"><div class="actor-command-art">${A.portrait(h)}</div><div><div class="eyebrow">CHOOSE AN ACTION</div><h2>${esc(h.name)}</h2><div class="command-sp"><span>${u.sp}/${C.maxSP} SP</span>${Array.from({length:C.maxSP},(_,i)=>`<i class="${i<u.sp?"filled":""}"></i>`).join("")}</div></div></div></div>${pending?button("Cancel targeting","cancel-target",{},false,"small"):""}</div><div class="action-grid">${button(commandLabel("⚔","Normal attack","+"+L.combat.normalGain(h,u)+" SP",1),"fight",{kind:"normal"},false,pending?.action==="normal"?"primary selected-action":"primary")}${L.combat.activeSkills(s,h.id).map((sk,i)=>button(commandLabel(actionGlyph[sk.effect]||"✧",sk.name,sk.cost+" SP · "+sk.desc+(sk.awakenBonus?" · Power +"+sk.awakenBonus+"%":""),i+2,sk.effect),"fight",{kind:"skill"+i},u.sp<sk.cost,pending?.action==="skill"+i?"selected-action":"")).join("")}${button(commandLabel("⛨","Guard","Reduce incoming damage · +1 SP",4),"fight",{kind:"guard"})}</div><div class="row wrap">${button("Auto one action","auto-turn",{},false,"small")}<small>Select an action, then click the highlighted target. Area and self skills resolve immediately.</small></div></div>`:`<div class="battle-playback"><div><b>Resolving combat</b><small>Watch each attack, impact and enemy response.</small></div>${button("Skip animation","skip-animation",{},!busy,"small")}</div>`;
      return `${heading(d?esc(d.name):b.kind==="boss"?"Wandering boss":"Wild encounter",d?`Dungeon Lv ${d.level} · ${C.difficulties[d.difficulty].name} · Floor ${b.run.floor}/${d.floors}`:`${reg.biome.name} · ${night?"Night encounter · enemies +12% strength":"Turn-based combat"}`,"COMBAT")}<section class="panel battle-panel"><div class="row spread"><div class="row wrap">${tag("Action "+((b.actions||0)+1),"gold")}${night?tag("☾ Night","violet"):""}${b.foes.some(e=>e.hp>0&&L.combat.sweepDue(e))?tag("Boss sweep next attack","danger"):""}</div><div class="row wrap">${speedButton}${button(d?"Abandon dungeon":"Retreat","retreat",{},busy,"small danger")}</div></div>${initiative}<div class="combat-callout ${pending?"selecting":""} ${busy?"playing":""}" aria-live="polite"><span class="eyebrow">${pending?"TARGET SELECTION":busy?"ACTION":"READY"}</span><b>${esc(actionText)}</b></div><div class="combat-workspace">${scene(s,b,{frame,pending,busy,target,rate})}<div class="combat-command-rail">${actions}</div></div><details class="combat-log battle-log-drawer" data-drawer="battle-log"><summary>Combat log · recent actions</summary>${b.log.slice(-6).reverse().map(x=>`<p>${esc(x)}</p>`).join("")}</details></section>`;
    }
    function resultPage(s,result){
      const win=result.outcome!=="defeat",floor=result.outcome==="floor",headingText=!win?"Defeat":floor?"Floor cleared":result.kind==="dungeon"?"Dungeon conquered":"Victory";
      const values=Object.entries(result.resources||{}).filter(([,n])=>n>0),xp=result.xp||[],gear=result.gear||[],recipes=result.recipes||[];
      const rewardCards=values.map(([k,v])=>`<div class="reward-card"><span>${A.uiIcon(k,icon[k]||"✦")}</span><b>+${fmt(v)}</b><small>${esc(C.resources[k]||k)}</small></div>`).join("");
      const xpCards=xp.map(x=>`<article class="xp-result">${A.portrait(H[x.id])}<div><div class="row spread"><b>${esc(name(x.id))}</b><strong>+${fmt(x.amount)} XP</strong></div>${x.afterLevel>x.beforeLevel?`<p class="level-up">LEVEL UP · ${x.beforeLevel} → ${x.afterLevel}</p>`:`<small>Level ${x.afterLevel}</small>`}${progress(x.afterXp,x.nextXp,"gold")}<small>${fmt(x.afterXp)} / ${fmt(x.nextXp)} XP to next level</small></div></article>`).join("");
      const loot=gear.map(g=>`<div class="list-item"><div><b>${esc(g.name)} · Tier ${g.tier}</b><small>${Object.entries(g.stats).map(([k,v])=>esc(k.toUpperCase())+" "+(k==="pierce"?Math.round(v*100)+"%":fmt(v))).join(" · ")} · quality ${g.quality}×</small></div>${tag("NEW GEAR","gold")}</div>`).join("")+recipes.map(r=>`<div class="list-item"><b>${esc(r.name)}</b>${tag("NEW RECIPE","green")}</div>`).join("");
      const footerLabel=floor?"Continue to rest point":!win?"Return to town":"Return to exploration";
      const party=(result.view?.party||s.party).map(id=>{const h=H[id],x=xp.find(x=>x.id===id);return `<article class="victory-hero" style="--hero:${h.color}">${A.portrait(h)}<div><b>${esc(h.name)}</b><small>${x?"+ "+fmt(x.amount)+" XP":"Level "+(s.heroes[id]?.level||1)}</small>${x&&x.afterLevel>x.beforeLevel?'<span class="victory-level">LEVEL UP</span>':""}</div></article>`;}).join("");
      const actionCount=result.view?.timelineVersion?result.view.actions:0,roundCount=result.view?.timelineVersion?0:result.view?.round||0,defeated=result.defeated||[];
      return `${heading(esc(result.encounter),result.floor?`Floor ${result.floor} / ${result.floors}`:result.clock?.night?"Night battle":"Encounter complete","BATTLE REPORT")}<section class="panel result-panel ${win?"won":"lost"}"><div class="victory-banner"><div class="victory-crest" aria-hidden="true">${win?A.uiIcon("victory","✦"):A.uiIcon("guard","◇")}</div><div class="eyebrow">${win?"ENCOUNTER COMPLETE":"EXPEDITION INTERRUPTED"}</div><h1>${headingText}</h1><p>${esc(result.message)}</p><div class="row wrap victory-meta">${actionCount?tag(actionCount+" actions","gold"):roundCount?tag(roundCount+" rounds","gold"):""}${defeated.length?tag(defeated.length+" defeated","gold"):""}${result.firstConquest?tag("FIRST CONQUEST","green"):""}</div></div><div class="victory-layout"><div class="victory-party"><h2>Expedition party</h2><div class="victory-lineup">${party}</div>${xpCards?`<h3 class="subhead">Experience earned</h3><div class="xp-results">${xpCards}</div>`:""}</div><div class="victory-rewards"><h2>Rewards obtained</h2>${floor?'<p class="reward">Floor complete. All XP and loot are banked when the entire dungeon is conquered.</p>':values.length?`<div class="reward-grid">${rewardCards}</div>`:'<p class="hint">No currency rewards for this encounter.</p>'}${loot?`<h3 class="subhead">Loot & discoveries</h3>${loot}`:""}${result.firstConquest?'<div class="result-unlock">◆ Dungeon conquered for the first time. Idle expeditions unlocked.</div>':""}${!win?'<p class="hint">Your party has been rescued. No unbanked dungeon rewards were granted.</p>':""}${defeated.length?`<p class="hint">Defeated: ${esc(defeated.join(" · "))}</p>`:""}</div></div><div class="victory-footer">${button(footerLabel,"continue-battle",{},false,"primary continue-result")}</div></section>${result.view?`<details class="panel final-battlefield" data-drawer="final-field"><summary>Final battlefield · inspect encounter</summary>${scene(s,result.view,{result:true})}</details>`:""}`;
    }
    return {battlePage,resultPage};
  }
  L.presentation={createPlayer,createRenderer,durations,initiativePreview};
})(globalThis.Lucky ||= {});
