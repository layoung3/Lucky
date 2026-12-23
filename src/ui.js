(function installUI(L){
  const C=L.content,W=L.world,G=L.game,B=L.combat,A=L.art,H=C.H,R=C.R,KEY="lucky-hex-adventure-v3";
  const $=id=>document.getElementById(id),esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),fmt=n=>Math.floor(n||0).toLocaleString(),name=id=>H[id]?.name||id;
  const icon={gold:"◈",fate:"✧",dust:"◇",wood:"❋",ore:"⬢",ember:"◉",crystal:"⬡"};
  const cost=o=>Object.entries(o).map(([k,v])=>fmt(v)+" "+(C.resources[k]||k.toUpperCase())).join(" · ");
  const stars=h=>`<span class="stars r${h.rarity}">${"◆".repeat(h.rarity)}</span>`;
  const button=(label,action,attrs={},disabled=false,cl="")=>`<button type="button" class="btn ${cl}" data-act="${esc(action)}" ${Object.entries(attrs).map(([k,v])=>`data-${k}="${esc(v)}"`).join(" ")} ${disabled?"disabled":""}>${label}</button>`;
  const tag=(txt,cl="")=>`<span class="tag ${cl}">${esc(txt)}</span>`;
  const progress=(n,max,cl="")=>`<div class="meter ${cl}" role="progressbar" aria-valuemin="0" aria-valuemax="${Math.ceil(max)}" aria-valuenow="${Math.ceil(n)}"><i style="width:${Math.max(0,Math.min(100,100*n/Math.max(1,max)))}%"></i></div>`;
  const heading=(title,sub,over="WAYFARER'S JOURNAL")=>`<div class="page-title"><div><div class="eyebrow">${over}</div><h1>${title}</h1><p>${sub}</p></div></div>`;
  const section=(title,sub,body,cl="")=>`<section class="panel ${cl}"><header><h2>${title}</h2>${sub?`<p>${sub}</p>`:""}</header>${body}</section>`;
  const timeText=ms=>`${Math.floor(Math.max(0,ms)/60000)}:${String(Math.floor(Math.max(0,ms)/1000)%60).padStart(2,"0")}`;
  let s,tab="map",selected=null,camera=null,zoom=5,chosen=null,target=null,ally=null,results=[],compact=false,saveOK=true,boardEpoch=-1,lastSave=0,toastTimer=0,idleSelection=null,filterType="all",filterRole="all",filterOwned=false,filterPage=0;
  let pending=null,townService="guild",crewSection="combat";
  const drawerState={};let rosterOffset={x:0,y:0};
  const player=L.presentation.createPlayer(),battleRenderer=L.presentation.createRenderer({esc,fmt,button,tag,progress,heading,section,icon,cost});
  function playCombatFrames(frames){
    pending=null;target=null;ally=null;save();
    if(frames.length)window.scrollTo?.(0,0);player.play(frames,render,render);
  }
  function performCombat(run){
    if(player.busy||s.battleResult)return false;
    const {value,frames}=B.capture(s,run);
    if(!value){toast("That action is unavailable. Check your target or SP.");render();return false;}
    playCombatFrames(frames);return true;
  }
  function requestAction(action){
    const id=B.current(s),h=H[id],u=s.battle?.units.find(x=>x.id===id);
    if(!h||!u)return;
    const sk=action==="skill0"||action==="skill1"?B.activeSkills(s,id)[Number(action.slice(-1))]:null;
    if(sk&&u.sp<sk.cost){toast("Not enough SP.");return;}
    const type=B.targetKind(s,action);
    if(type==="none"){performCombat(()=>B.act(s,action));return;}
    pending={action,type,label:sk?.name||"Normal attack",revive:sk?.effect==="revive"};
    target=null;ally=null;render();
  }
  function clockChip(clock=W.clock(s)){return `<span class="clock-chip ${clock.night?"night":clock.phase.toLowerCase()}"><span>${clock.night?"☾":clock.phase==="Dawn"||clock.phase==="Dusk"?"◒":"☀"}</span><b>Day ${clock.day} · ${clock.label}</b><small>${clock.phase}</small></span>`;}
  function load(){
    try{const raw=localStorage.getItem(KEY);s=raw?G.deserialize(raw):G.fresh();}
    catch(e){s=G.fresh();saveOK=false;console.warn(e);}
    camera={...s.pos};selected={...s.pos};chosen=s.party[0]||null;
  }
  function save(){try{localStorage.setItem(KEY,G.serialize(s));saveOK=true;}catch(e){saveOK=false;console.warn(e);}lastSave=Date.now();}
  function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),3500);}
  function hud(){
    $("wallet").innerHTML=["fate","gold","dust"].map(k=>`<div class="money"><i class="${k}">${A.uiIcon(k,icon[k])}</i><b>${fmt(s.resources[k])}</b><small>${C.resources[k]}</small></div>`).join("");
    const reg=W.region(s.seed,W.regionId(s.pos.q,s.pos.r,s),s);
    $("location").innerHTML=`<b>${esc(reg.name)}</b><small>Lv ${reg.min}–${reg.max} · (${s.pos.q}, ${s.pos.r})</small>`;
    const worldClock=$("world-clock");if(worldClock)worldClock.innerHTML=clockChip();
    $("save-status").textContent=saveOK?"Local save active":"Save unavailable — export a backup";
    $("idle-status").textContent=s.idle.active?"◉ Idle running":"◌ Active adventuring";
    $("idle-status").classList.toggle("running",s.idle.active);
  }
  function materials(){return `<div class="materials">${C.materials.map(k=>`<div><span class="resource-label">${A.uiIcon(k,icon[k])} ${C.resources[k]}</span><b>${fmt(s.resources[k])}</b></div>`).join("")}</div>`;}
  function partyMini(){
    const hp=s.party.reduce((n,id)=>n+s.heroes[id].hp,0),max=s.party.reduce((n,id)=>n+B.stats(s,id).hp,0);
    return `<div class="party-summary"><div class="row spread"><b>Party health</b><span>${fmt(hp)} / ${fmt(max)}</span></div>${progress(hp,max)}<div class="party-mini">${s.party.map((id,i)=>{const h=H[id],u=s.heroes[id],st=B.stats(s,id);return `<div class="mini-hero ${u.hp<=0?"fallen":""}" style="--hero:${h.color}">${A.portrait(h)}<div><b>${i===0?"♜ ":""}${h.name}</b><small>Lv ${u.level} · ${h.type}</small>${progress(u.hp,st.hp)}<small>${fmt(u.hp)} / ${fmt(st.hp)} HP</small></div></div>`;}).join("")}</div></div>`;
  }
  function supplies(){
    const low=s.party.slice().sort((a,b)=>s.heroes[a].hp/B.stats(s,a).hp-s.heroes[b].hp/B.stats(s,b).hp)[0];
    return `<div class="supplies"><label>Use supplies on <select id="item-target">${s.party.map(id=>`<option value="${id}" ${id===low?"selected":""}>${name(id)} · ${fmt(s.heroes[id].hp)} HP</option>`).join("")}</select></label><div class="row wrap">${Object.entries(C.items).map(([k,v])=>button(`${esc(v)} ×${s.items[k]}`, "item",{id:k},!s.items[k]||!!s.battle,"small")).join("")}</div><p class="hint">Fixed HP healing: Field Tonic +45, Camp Salve +25 each, Dawn Elixir +90 or revive at +65, Greater/Royal/Astral Tonic +100/+220/+450, Greater Salve +120 each.</p></div>`;
  }
  const radius=23,xy=(q,r)=>({x:Math.sqrt(3)*radius*(q+r/2),y:1.5*radius*r});
  const polygon=(x,y,r=radius-1)=>Array.from({length:6},(_,i)=>{const a=(60*i-30)*Math.PI/180;return `${(x+r*Math.cos(a)).toFixed(2)},${(y+r*Math.sin(a)).toFixed(2)}`;}).join(" ");
  function mapSVG(){
    const base=xy(camera.q,camera.r),D=L.cartography,atlas=zoom>=18;
    const w=Math.ceil(2*Math.sqrt(3)*radius*(zoom+1.05)),h=Math.ceil(3*radius*(zoom+1.05));
    const labels=[],edges=[],regions=new Map(),pointsInView=D.viewport(s,camera,zoom);
    const tiles=pointsInView.map(p=>{
      const t=W.view(s,p.q,p.r),pos=xy(p.q,p.r),x=pos.x-base.x,y=pos.y-base.y,biome=t.known?C.B[t.biome]:null;
      const here=p.q===s.pos.q&&p.r===s.pos.r,adj=W.dist(s.pos,p)===1,sel=selected?.q===p.q&&selected?.r===p.r;
      // Charted terrain retains its true biome colors and landform even out of sight.
      const fill=biome?(t.terrain==="water"?"#426d7c":biome.color):"#151e30";
      const marker=t.poi||t.activity,title=t.known?(t.poi?`${t.poi.name} · ${t.poi.kind}`:t.activity?`${t.activity.kind} · ${biome.name}`:`${biome.name} · ${t.terrain}`):"Unexplored";
      const points=polygon(x,y);
      if(t.known){
        edges.push(D.regionEdges(s,t,x,y,radius));
        const r=regions.get(t.region)||{reg:W.region(s.seed,t.region,s),count:0,x:0,y:0};
        r.count++;r.x+=x;r.y+=y;regions.set(t.region,r);
      }
      if(t.known&&t.poi&&(zoom<=12||sel||here||zoom<=38&&t.poi.kind==="town"))labels.push(D.placeLabel(t,x,y,!!s.conquered[t.poi.id]));
      return `<g class="hex ${adj?"adjacent":""} ${here?"here":""} ${sel?"inspected":""} ${!t.known?"unexplored":t.visible?"visible":"remembered"}" data-q="${p.q}" data-r="${p.r}" role="button" tabindex="${adj?0:-1}" aria-label="${esc(title)} (${p.q}, ${p.r})"><title>${esc(title)}</title><polygon class="hex-cell" points="${points}" fill="${fill}" stroke="${here||sel?"#f7d795":adj?"#c5d6ad":t.known?"#44575b":"#28394b"}" stroke-width="${here?2.2:sel?1.8:adj?.9:.6}"/>${t.known?`<polygon points="${points}" fill="url(#terrain-light)" class="terrain-light"/>${!atlas&&t.terrain!=="water"?`<polygon points="${points}" fill="url(#paint-${t.biome})" class="painted-tile"/>`:""}`:""}${atlas?D.overviewTile(t,x,y):D.tile(s,t,x,y)}${D.marker(t,x,y,here)}${!here&&marker?.kind==="dungeon"&&s.conquered[marker.id]?`<circle cx="${x+11}" cy="${y+10}" r="4" fill="#9cdda8" stroke="#1c3c3a" stroke-width="1"/>`:""}${here?`<text class="player-map-label" x="${x}" y="${y+20}" text-anchor="middle" font-size="6.8" font-weight="bold" fill="#fff1c5">PARTY</text>`:""}</g>`;
    }).join("");
    const regionNames=zoom>=12?[...regions.values()].filter(r=>r.count>=3).map(r=>D.regionLabel(r.reg,r.x/r.count,r.y/r.count,zoom)).join(""):"";
    return `<svg class="hex-map ${atlas?"atlas-map":""}" viewBox="${-w/2} ${-h/2} ${w} ${h}" role="group" aria-label="Procedural hex map">${D.defs()}${tiles}<g class="map-region-edges" aria-hidden="true">${edges.join("")}</g><g class="map-region-labels" aria-hidden="true">${regionNames}</g><g class="map-place-labels" aria-hidden="true">${labels.join("")}</g></svg>`;
  }
  function regionCrest(reg){const path=L.assetManifest?.ui?.regions?.[reg.biome.id];return path?`<img class="region-crest" src="${esc(path)}" alt="" draggable="false">`:"";}
  function localInfo(){
    const p=W.at(s.seed,s.pos.q,s.pos.r,s),reg=W.region(s.seed,p.region,s),poi=p.poi;
    let text=`<div class="eyebrow">CURRENT HEX</div><h2>${esc(poi?.name||reg.name)}</h2><p>${esc(reg.biome.name)} · Region Lv ${reg.min}–${reg.max} · ${esc(p.terrain)}</p>`;
    if(poi?.kind==="town")text+=`<div class="row wrap">${tag("Town · tier "+poi.tier,"gold")}${button("Enter town","tab",{value:"town"},false,"primary")}</div><p class="hint">Rest, craft, swap party members and accept local quests.</p>`;
    else if(poi?.kind==="dungeon"){const d=poi,diff=C.difficulties[d.difficulty];text+=`<div class="row wrap">${tag("Level "+d.level)}${tag(diff.name,"violet")}${tag(d.floors+" floors")}${s.conquered[d.id]?tag("Conquered","green"):""}</div><p class="hint">All floors must be defeated without leaving. No automatic healing. Rewards are banked at full clear.</p><p class="reward">${cost(G.dungeonReward(s,d))}</p>${button("Enter dungeon","enter",{},false,"primary")}`;}
    else text+=`<p class="hint">Click an adjacent hex to travel. Visible encounters and gathering nodes are triggered on arrival.</p>`;
    return text;
  }
  function inspect(){
    const t=W.view(s,selected.q,selected.r);
    if(!t.known)return `<h3>Unexplored hex (${selected.q}, ${selected.r})</h3><p>Travel nearby to reveal its terrain.</p>`;
    const reg=W.region(s.seed,t.region,s),a=t.activity;
    return `${t.known?`<div class="inspector-scenery biome-${esc(t.biome)}" aria-hidden="true">${A.battleLandscape(reg.biome,false)}</div>`:""}<div class="atlas-region-heading">${regionCrest(reg)}<div><h3>${esc(t.poi?.name||reg.name)}</h3><p>Region ${reg.id} · Lv ${reg.min}–${reg.max}</p><small>${reg.bounds.width} × ${reg.bounds.height} bounding hexes · ${fmt(reg.bounds.area)} territory tiles</small></div></div><div class="row wrap">${tag(t.visible?"In sight":"Charted · activity unknown",t.visible?"green":"")}${tag(t.terrain==="grove"?"Forest":t.terrain==="rock"?"Rocky":t.terrain==="water"?"Water":"Plains")}${tag("("+t.q+", "+t.r+")")}</div>${reg.min>Math.max(1,...s.party.map(id=>s.heroes[id].level))+1?`<div class="region-threat">⚠ High-level region · substantially stronger enemies. Entry is unrestricted.</div>`:""}${t.poi?.kind==="dungeon"?`<p>Dungeon Lv ${t.poi.level} · ${C.difficulties[t.poi.difficulty].name} · ${t.poi.floors} floors${s.conquered[t.poi.id]?" · Conquered":""}</p>`:""}${t.poi?.kind==="town"?`<p>Town tier ${t.poi.tier}</p>`:""}${a?`<p class="reward">${esc(a.name||(a.kind==="enemy"?"Enemy patrol":"Gathering node · "+C.resources[a.material]))}${a.level?" · Lv "+a.level+(a.count?" · "+a.count+" enemies":"")+(W.clock({moves:s.moves+1}).night?" · night strength +12%":""):""}</p>`:t.visible?"<p>No current activity.</p>":"<p>Terrain and landmarks are remembered. Live enemies and events are hidden outside vision.</p>"}`;
  }

  function starterPage(){
    return `${heading("Choose your first companion","Your journey begins in Alderwatch. Select one of four heroes; your other party members will be recruited through active adventuring.","CHAPTER I · THE FRONTIER")}${section("Four paths, one adventure","All four are balanced for the introductory region. Your choice is permanent for this world.",`<div class="starter-grid">${C.starters.map(id=>{const h=H[id];return `<article class="starter-card" style="--hero:${h.color}">${A.portrait(h)}<div class="starter-copy">${stars(h)}<h2>${esc(h.name)}</h2><p>${esc(h.title)}</p><div class="row wrap">${tag(h.role)}${tag(h.type)}</div><p>${esc(h.passive)}</p><div class="starter-stats"><span>HP ${h.hp}</span><span>ATK ${h.atk}</span><span>DEF ${h.def}</span><span>SPD ${h.speed}</span></div>${h.skills.map(k=>`<div class="starter-skill"><b>${esc(k.name)} · ${k.cost} SP</b><small>${esc(k.desc)}</small></div>`).join("")}${button("Choose "+h.name,"starter",{id},false,"primary")}</div></article>`;}).join("")}</div>`)}<p class="hint">First steps: accept Training patrol and First provisions, defeat practice enemies east of town and gather west of town, turn in the quests for two Fate, then summon and assign allies.</p>`;
  }
  function tutorialBanner(){
    if(s.party.length===3&&s.conquered["dungeon:0,0:0"])return "";
    const tasks=[{done:s.tutorial.wins>=1,title:"Accept Training patrol; win two practice encounters east of town (1,0 and 2,0)."},{done:s.draws>=1,title:"Turn in the patrol and provisions quests for Fate; draw your recruits."},{done:s.party.length===3,title:"Recruit two allies and assign them to empty slots in Alderwatch."},{done:!!s.conquered["dungeon:0,0:0"],title:"Conquer Rootvault at (3,0); unlock Idle."}];
    return `<section class="panel tutorial"><div class="eyebrow">ALDERWATCH FIELD GUIDE</div><h2>Learn the frontier</h2><div class="tutorial-list">${tasks.map(t=>`<div class="${t.done?"done":""}"><span>${t.done?"✓":"◇"}</span>${esc(t.title)}</div>`).join("")}</div><p class="hint">The first two summons are guaranteed to recruit new characters. Walking restores 0.15% max HP per step for living heroes; the inn restores the full party.</p></section>`;
  }
  function filterRoster(){
    return C.heroes.filter(h=>(filterType==="all"||h.type===filterType)&&(filterRole==="all"||h.role===filterRole)&&(!filterOwned||s.heroes[h.id])).sort((a,b)=>(!!s.heroes[b.id]-!!s.heroes[a.id])||a.name.localeCompare(b.name));
  }
  function filterControls(total){
    return `<div class="filter-controls"><label>Affinity<select data-change="filter-type"><option value="all">All 8 affinities</option>${[...C.pentad,...C.triad].map(t=>`<option value="${t}" ${filterType===t?"selected":""}>${t}</option>`).join("")}</select></label><label>Role<select data-change="filter-role"><option value="all">All roles</option>${[...new Set(C.heroes.map(h=>h.role))].map(t=>`<option value="${t}" ${filterRole===t?"selected":""}>${t}</option>`).join("")}</select></label><label class="row"><input type="checkbox" data-change="filter-owned" ${filterOwned?"checked":""}> Owned only</label><div class="row spread"><small>${total} characters · Page ${filterPage+1}/${Math.max(1,Math.ceil(total/24))}</small><div class="row">${button("‹","filter-page",{value:-1},filterPage===0,"small")}${button("›","filter-page",{value:1},(filterPage+1)*24>=total,"small")}</div></div></div>`;
  }
  function affinityGuide(){
    const groups=[C.pentad,C.triad];return `<div class="affinity-groups">${groups.map((g,i)=>`<div><h3>${i?"Triad · ±15%":"Pentad · adjacent ±10%, star ±5%"}</h3><div class="affinity-cycle">${g.map(t=>`<span style="--affinity:${C.typeColors[t]}">${t}</span>`).join("<b>→</b>")}<b>↻</b></div><table class="affinity-table"><thead><tr><th>ATK →</th>${g.map(t=>`<th>${t.slice(0,3)}</th>`).join("")}</tr></thead><tbody>${g.map(a=>`<tr><th>${a}</th>${g.map(d=>{const v=Math.round((B.affinity(a,d)-1)*100);return `<td class="${v>0?"plus":v<0?"minus":""}">${v>0?"+":""}${v}%</td>`;}).join("")}</tr>`).join("")}</tbody></table></div>`).join("")}</div><p class="hint">Attacking across the two groups, or attacking your own type, is neutral. Enemy attacks obey the same rules.</p>`;
  }
  function mapPage(){
  const reg=W.region(s.seed,W.regionId(s.pos.q,s.pos.r,s),s),count=Object.keys(s.known).reduce((n,k)=>{if(!s.known[k])return n;const [q,r]=W.parse(k);return n+(W.regionId(q,r,s)===reg.id?1:0);},0),pan=Math.max(2,Math.floor(zoom/2));
  const map=`<section class="panel map-panel"><div class="map-toolbar"><div class="row wrap">${clockChip()}${tag("Vision "+W.vision(s)+" hexes","green")}${tag(fmt(Object.keys(s.known).length)+" charted")}</div><div class="row wrap map-zoom-controls">${button("−","zoom",{},L.cartography.zoomStep(zoom,1)===zoom,"small")}${tag("Radius "+zoom,"gold")}${button("+","zoom-in",{},L.cartography.zoomStep(zoom,-1)===zoom,"small")}${button("Fit atlas","fit-atlas",{},false,"small")}${button("Local view","local-map",{},false,"small")}${button("Center","center",{},false,"small")}</div></div><div class="map-frame ${W.clock(s).phase.toLowerCase()}">${mapSVG()}<img class="atlas-compass" src="${esc(L.assetManifest.ui.compass)}" alt="" aria-hidden="true"><div class="pan-tools">${[[0,-pan,"↖"],[pan,-pan,"↗"],[-pan,0,"←"],[pan,0,"→"],[-pan,pan,"↙"],[0,pan,"↘"]].map(([q,r,label])=>button(label,"pan",{q,r},false,"small")).join("")}</div></div><div class="map-region-progress"><div class="row">${regionCrest(reg)}<div><b>${esc(reg.name)}</b><small>Lv ${reg.min}–${reg.max} · ${reg.bounds.width}×${reg.bounds.height} bounds</small></div></div><div>${progress(count,reg.bounds.area,"gold")}<small>${fmt(count)} / ${fmt(reg.bounds.area)} charted · ${Math.min(100,Math.floor(100*count/reg.bounds.area))}%</small></div></div><div class="map-footer"><div class="world-time-note ${W.clock(s).night?"night":""}">${W.clock(s).night?"☾ Night: enemies +12% HP, ATK and DEF.":"☀ Daylight: normal enemy strength."} One move = 30 minutes.${!W.clock(s).night&&W.clock({moves:s.moves+1}).night?" Night falls next step.":""}</div><details class="map-legend" data-drawer="legend"><summary>Map legend &amp; controls</summary><div class="legend"><span>♜ Town</span><span>◆ Dungeon</span><span>⚔ Encounter</span><span>✦ Materials</span><span>✹ Wandering boss</span><span class="legend-remembered">Charted terrain</span><span class="legend-boundary">Region boundary</span><span>Unexplored = dark blue</span></div><p class="hint">Adjacent hexes move; distant hexes inspect. Fit atlas shows your explored world. Local view returns to your party.</p></details></div></section>`;
  return `${heading("The frontier","Explore the charted world and inspect distant locations.","PROCEDURAL WORLD")}<div class="world-layout"><div class="map-stack">${map}<section class="panel party-dock"><header class="row spread"><div><h2>Expedition party</h2><p>Health persists between encounters.</p></div>${button("Crew","tab",{value:"crew"},false,"small")}</header>${partyMini()}<details class="supply-drawer" data-drawer="supplies"><summary>${A.uiIcon("potion","✚")} Supplies &amp; healing items</summary>${supplies()}</details></section></div><aside class="sidebar"><section class="panel local-info">${localInfo()}</section>${section("Inspect hex","Landmarks and terrain remain charted outside your vision.",inspect(),"hex-inspector")}</aside></div>${tutorialBanner()}<details class="panel journal-drawer" data-drawer="journal"><summary>Expedition journal · recent events</summary><div class="journal">${(s.log.length?s.log.slice(0,6):[s.notice]).map(x=>`<p>${esc(x)}</p>`).join("")}</div></details>`;
}
  function questCard(q,kind){
    const done=q.progress>=q.target;
    return `<article class="quest"><div><h3>${esc(q.name)}</h3><p>${q.kind==="hunt"?"Defeat local roaming encounters":q.kind==="gather"?"Gather materials from local nodes":"Complete any dungeon in this region"} · ${q.progress}/${q.target}</p>${progress(q.progress,q.target,"gold")}<small>${cost(q.reward)}</small></div><div class="quest-actions">${kind==="offer"?button("Accept","accept",{id:q.id},!!s.quests[q.id]||!!s.claimed[q.id],"primary small"):kind==="active"?button("Turn in","claim",{id:q.id},!done||G.townHere(s)?.id!==q.town,"primary small")+button("Abandon","abandon",{id:q.id},false,"small"):tag("Claimed","green")}</div></article>`;
  }
  function craftCard(r,t){
    const locked=!s.recipes.includes(r.id),tier=r.tier;
    return `<article class="craft-card ${locked?"locked":""}"><div class="craft-symbol">${A.uiIcon(r.kind==="item"?"potion":r.slot==="weapon"?"attack":r.slot==="armor"?"armor":"charm")}</div><div><h3>${esc(r.name)}</h3><p>${esc(r.desc)}</p>${locked?`<small>Recipe undiscovered · tier ${r.tier}</small>`:`<small id="cost-${r.id}">${cost(G.craftCost(r,tier))}</small>`}</div><div class="craft-actions">${r.kind==="gear"&&!locked&&t.tier>=tier?`<label class="tiny">Tier<select data-change="craft-tier" data-id="${r.id}" id="tier-${r.id}">${Array.from({length:t.tier-tier+1},(_,i)=>`<option value="${tier+i}">${tier+i}</option>`).join("")}</select></label>`:""}${button(locked?"Locked":t.tier<tier?"Tier "+tier:"Craft","craft",{id:r.id},locked||t.tier<tier||!G.canPay(s,G.craftCost(r,tier)),"small primary")}</div></article>`;
  }
  function townPage(){
    const t=G.townHere(s);
    if(!t)return `${heading("Town services","Travel to a marked town hex to rest, craft, and change your formation.","SAFE HAVENS")}${section("No town nearby","These services require your party to physically return to a town.",button("Return to map","tab",{value:"map"},false,"primary"))}`;
    const reg=W.region(s.seed,t.region,s),offers=G.board(s),active=Object.values(s.quests).filter(q=>q.town===t.id);
    const services=[["inn","✚","Inn","Heal your party"],["guild","☷","Guild board",offers.length+" available · "+active.length+" accepted"],["forge","⚒","Forge","Craft equipment and supplies"],["trade","⚖","Trading post","Sell materials and salvage"]];
    const tabs=services.map(([id,icon,label,desc])=>`<button type="button" class="town-service ${townService===id?"active":""}" data-act="town-service" data-value="${id}" aria-pressed="${townService===id}"><span>${A.uiIcon(id==="guild"?"quest":id,icon)}</span><div><b>${label}</b><small>${esc(desc)}</small></div></button>`).join("");
    const inn=()=>section("The inn","Restore every member of your current party, including fallen heroes.",partyMini()+`<div class="row wrap">${button("Rest & heal · "+fmt(G.healCost(s))+" gold","heal",{},!G.canPay(s,{gold:G.healCost(s)})||G.healCost(s)===0,"primary")}${button("Manage party","tab",{value:"crew"})}</div>`);
    const dawnStatus=G.boardStatus(s,t),dawnText={starter:"Starter postings issued",posted:"A new quest was posted",quiet:"No new quest this dawn",full:"Board was full at dawn",existing:"Existing postings retained"}[dawnStatus.outcome]||"Board checked";
    const guild=()=>section("Guild board",`${offers.length+active.length}/3 postings · 35% chance of one new quest at dawn.`,`<div class="dawn-board-status"><img src="${esc(L.assetManifest.ui.compass)}" alt=""><div><b>${esc(dawnText)}</b><small>Last check: dawn ${dawnStatus.lastDawn} · Next dawn in ${dawnStatus.steps} steps. No rerolls when entering town.</small></div></div>${active.length?`<h3 class="subhead">Accepted (${active.length})</h3>${active.map(q=>questCard(q,"active")).join("")}`:""}${offers.length?`<h3 class="subhead">Available (${offers.length})</h3>${offers.map(q=>questCard(q,"offer")).join("")}`:"<p class='hint'>No available postings. Explore until another dawn.</p>"}<p class="hint">Available and accepted quests share three slots. Unclaimed postings persist.</p>`);
    const forge=()=>materials()+section("Town forge",`Tier ${t.tier} station. Unlock advanced recipes by conquering dungeons and defeating world bosses.`,`<div class="forge-grid">${C.recipes.map(r=>craftCard(r,t)).join("")}</div>`);
    const trade=()=>materials()+section("Trading post","Sell materials for 3 gold each or salvage unwanted equipment.",`<div class="row wrap">${C.materials.map(k=>button("Sell "+C.resources[k],"sell",{id:k},!s.resources[k],"small")).join("")}</div><div class="subhead">Equipment salvage</div>${s.gear.length?s.gear.map(g=>`<article class="list-item"><div><b>${esc(g.name)} · T${g.tier}</b><small>${gearStats(g)}${owner(g.id)?" · Equipped: "+name(owner(g.id)):""}</small></div>${button("Salvage","salvage",{id:g.id},false,"small danger")}</article>`).join(""):"<p class='hint'>No equipment to salvage.</p>"}`);
    const scenery=t.region==="0,0"?'<img class="town-scenery" src="artwork/backgrounds/towns/alderwatch-skyline.webp" alt="">':A.battleLandscape(reg.biome,false);
    return `<section class="town-hero panel">${scenery}<div class="town-hero-shade"></div><div class="town-title">${regionCrest(reg)}<div class="eyebrow">SAFE HAVEN · TIER ${t.tier}</div><h1>${esc(t.name)}</h1><p>${esc(reg.biome.name)} · Region Lv ${reg.min}–${reg.max}</p></div><div class="town-depart">${button("Depart to frontier →","tab",{value:"map"},false,"primary")}</div></section><div class="town-hub"><aside class="town-service-rail panel"><div class="eyebrow">TOWN SERVICES</div>${tabs}<button class="town-service" data-act="tab" data-value="crew"><span>${A.uiIcon("formation","♟")}</span><div><b>Formation</b><small>Arrange and train heroes</small></div></button></aside><div class="town-content">${({inn,guild,forge,trade}[townService]||guild)()}</div><aside class="town-party panel"><header><h2>Wayfarers</h2><p>Current party</p></header>${partyMini()}${button("Manage crew","tab",{value:"crew"},false,"small")}</aside></div>${t.region==="0,0"?tutorialBanner():""}`;
  }
  function owner(gid){return Object.values(s.heroes).find(u=>Object.values(u.gear).includes(gid))?.id;}
  function gearStats(g){return Object.entries(g.stats).map(([k,v])=>`${k==="pierce"?Math.round(v*100)+"%":fmt(v)} ${k.toUpperCase()}`).join(" · ");}
  
  const skillIcon={hit:"⚔",pierce:"↗",aoe:"✷",stun:"✦",expose:"◇",burn:"♨",poison:"❋",slow:"❄",haste:"ϟ",weaken:"▽",ward:"⛨",heal:"✚",healAll:"✚",charge:"✧",revive:"✚",taunt:"⛨",buffAll:"↑",fortify:"⛨",execute:"⚔",regen:"❋",drain:"◈",sacrifice:"♨",cleanse:"✦",double:"⚔",intercept:"⛨",riposte:"⚔",triage:"✚",markAll:"◇",rendAll:"✷",hasteAll:"ϟ",transfusion:"◈",purge:"✦",regenAll:"❋",vengeance:"⚔",rally:"✧",delayAll:"▽",accelerate:"ϟ"};
  function skillLoadout(h,u){
    const pool=B.allSkills(h),active=u?B.normalizeLoadout(s,h.id):[0,1],level=u?.level||1;
    const skills=pool.map((k,i)=>{const slot=active.indexOf(i),locked=level<k.unlock;
      return `<article class="ability-card ${locked?"ability-locked":slot>=0?"ability-equipped":""}" style="--affinity:${h.color}"><div class="ability-icon">${A.skillArt(k.effect,skillIcon[k.effect]||"✧")}</div><div class="ability-info"><b>${esc(k.name)}</b><small>${esc(k.desc)}</small><div class="row wrap">${tag(k.cost+" SP","violet")}${u&&B.focusTotals(s,h.id).skills[i]?tag("Power +"+B.focusTotals(s,h.id).skills[i]+"%","gold"):""}${locked?tag("Unlock Lv "+k.unlock):slot>=0?tag("Equipped "+(slot+1),"gold"):tag("Available","green")}</div></div>${u&&!locked?`<div class="ability-actions">${button("Slot 1","equip-skill",{id:h.id,slot:0,index:i},slot===0,"small")}${button("Slot 2","equip-skill",{id:h.id,slot:1,index:i},slot===1,"small")}</div>`:""}</article>`;});
    return `<div class="ability-summary"><span>ACTIVE ABILITIES <b>2 / 2</b></span><small>New options at Lv 5 and Lv 12 · free swaps outside combat and dungeons</small></div><div class="ability-library">${skills.join("")}</div>`;
  }
  function awakeningPanel(h,u){
    const options=B.focusOptions(s,h.id),selected=B.normalizeFocuses(s,h.id),f=B.focusTotals(s,h.id),full=u.rank>=C.maxAwakening;
    const choose=selected.map((value,i)=>`<label class="echo-focus"><span class="echo-focus-rank">${i+1}</span><div><small>Awakening ${i+1} focus</small><select data-change="awakening-focus" data-id="${h.id}" data-index="${i}" aria-label="Awakening focus ${i+1}">${options.map(o=>`<option value="${esc(o.id)}" ${o.id===value?"selected":""}>${esc(o.name+" · "+o.desc)}</option>`).join("")}</select></div></label>`).join("");
    return `<section class="awakening-panel"><div class="awakening-title"><img src="${esc(L.assetManifest.ui.echo)}" alt="" draggable="false"><div><div class="eyebrow">ECHO ATTUNEMENT</div><h3>Awakening ${u.rank} / ${C.maxAwakening}</h3><p>${u.echoes} unspent ${u.echoes===1?"echo":"echoes"} · ${full?"Maximum rank reached":"One duplicate = one awakening"}</p></div></div><div class="echo-track">${Array.from({length:C.maxAwakening},(_,i)=>`<span class="${i<u.rank?"unlocked":i<u.rank+u.echoes?"available":""}" title="${i<u.rank?"Awakened":i<u.rank+u.echoes?"Echo available":"Locked"}">◆</span>`).join("")}</div><p class="hint">Each rank grants +5% HP, ATK and DEF plus one freely selectable focus. Harmony reproduces the original +9% all-stat rank. Skill power increases the selected skill’s numerical coefficient, not its SP cost or duration.</p><div class="focus-bonuses"><span>HP +${f.hp}%</span><span>ATK +${f.atk}%</span><span>DEF +${f.def}%</span><span>SPD +${f.speed}</span></div>${choose?'<div class="echo-focus-list">'+choose+'</div>':""}${button(full?"Fully awakened":"Awaken · consume 1 echo","awaken",{id:h.id},u.echoes<1||full,"primary")}<p class="hint">Change focuses freely outside combat and dungeon attempts. Alternate skills still unlock by level, not duplicates. Extra duplicates after five ranks convert to additional dust.</p></section>`;
  }
  function crewPage(){
  const town=G.townHere(s);if(!H[chosen])chosen=s.party[0];const h=H[chosen],u=s.heroes[chosen],st=u?B.stats(s,chosen):h;
  const filtered=filterRoster();filterPage=Math.min(filterPage,Math.max(0,Math.ceil(filtered.length/24)-1));
  const roster=filtered.slice(filterPage*24,filterPage*24+24).map(x=>`<button class="hero-tile ${chosen===x.id?"selected":""} ${s.heroes[x.id]?"":"locked"}" style="--hero:${x.color}" data-act="choose" data-id="${x.id}" aria-pressed="${chosen===x.id}">${A.portrait(x)}<b>${esc(x.name)}</b>${stars(x)}<small>${s.heroes[x.id]?"Lv "+s.heroes[x.id].level+" · "+x.role:"Undiscovered"}</small>${s.party.includes(x.id)?'<span class="party-mark">PARTY</span>':""}</button>`).join("");
  const stat=(k,value)=>`<div><b>${value}</b><small>${k}</small></div>`;
  const stats=[stat("HP",u?fmt(u.hp)+"/"+fmt(st.hp):fmt(h.hp)),stat("ATK",fmt(st.atk)),stat("DEF",fmt(st.def)),stat("SPD",fmt(st.speed))].join("");
  const showcase=`<div class="hero-detail hero-profile" style="--hero:${h.color}">${A.showcase(h)}<div class="profile-stats">${stars(h)}<h2>${esc(h.name)}</h2><p>${esc(h.title)}</p><div class="row wrap">${tag(h.role)}${tag(h.type)}${u?tag("Lv "+u.level,"gold"):tag("Undiscovered")}${A.battleAsset(h)?tag("Battle artwork","green"):""}</div><div class="stat-grid profile-stat-grid">${stats}</div>${u?`<div class="row spread"><small>XP ${fmt(u.xp)} / ${fmt(G.nextXP(u))}</small><small>Awaken ${u.rank}/${C.maxAwakening}</small></div>${progress(u.xp,G.nextXP(u),"gold")}`:""}<p class="profile-passive">${esc(h.passive)}</p></div></div>`;
  const tabs=[["combat","attack","Abilities"],["training","xpBank","Training"],["awakening","dust","Awakening"],["equipment","armor","Gear & party"]],current=u?crewSection:"combat";
  const tabBar=u?`<div class="crew-subnav" aria-label="Character management">${tabs.map(([id,icon,label])=>`<button type="button" class="crew-tab ${current===id?"active":""}" data-act="crew-section" data-value="${id}" aria-pressed="${current===id}">${A.uiIcon(icon)}<span>${label}</span></button>`).join("")}</div>`:"";
  const combat=()=>`<h3 class="subhead">Combat kit</h3><p class="hint">Normal attack: ${esc(B.basicDescription(h))}. ${u?"Guard grants 1 SP; cap 10. Base speed "+h.speed+" (role baseline "+h.speedBaseline+").":""}</p>${skillLoadout(h,u)}${!u?`<h3 class="subhead">Recruitment</h3><p>Available in the permanent banner or direct attunement.</p><div class="row wrap">${button("Attune · "+h.rarity*12+" dust","attune",{id:h.id},s.resources.dust<h.rarity*12,"primary")}${button("Go to summons","tab",{value:"summon"})}</div>`:""}`;
  const training=()=>`<h3 class="subhead">Training & experience</h3><div class="training-balance">${A.uiIcon("xpBank")}<div><small>Stored experience</small><b>${fmt(s.resources.xpBank)} XP</b></div></div><p class="hint">Spend quest experience on this character, including newly recruited allies. Combat XP is earned by the active party.</p><div class="row spread"><b>Level ${u.level}</b><small>${fmt(u.xp)} / ${fmt(G.nextXP(u))} XP</small></div>${progress(u.xp,G.nextXP(u),"gold")}<div class="row wrap training-actions">${button("Next level","spend-xp",{id:h.id,amount:Math.min(s.resources.xpBank,Math.max(0,G.nextXP(u)-u.xp))},!s.resources.xpBank||u.level>=251,"primary")}${button("Spend all","spend-xp",{id:h.id,amount:s.resources.xpBank},!s.resources.xpBank||u.level>=251,"small")}</div><p class="hint">Alternative skills unlock at levels 5 and 12. Speed gains diminish at higher values.</p>`;
  const equipment=()=>`<h3 class="subhead">Equipment</h3><p class="hint">Swap outside battles and dungeon runs. No durability.</p><div class="equipment-grid">${C.slots.map(slot=>`<label class="equipment-card">${A.uiIcon(slot==="weapon"?"attack":slot==="armor"?"armor":"charm")}<div><b>${slot.toUpperCase()}</b><select data-change="equip" data-id="${h.id}" data-slot="${slot}" aria-label="${slot}"><option value="">Empty</option>${s.gear.filter(g=>g.slot===slot).map(g=>`<option value="${g.id}" ${u.gear[slot]===g.id?"selected":""}>${esc(g.name)} T${g.tier} · ${gearStats(g)}${owner(g.id)&&owner(g.id)!==h.id?" · "+name(owner(g.id)):""}</option>`).join("")}</select></div></label>`).join("")}</div><h3 class="subhead">Formation</h3><p class="hint">${town?"Frontline characters and guardians attract more attacks. Taunts override single-target attacks.":"Return to a town to change the party."}</p><div class="formation">${Array.from({length:3},(_,i)=>{const id=s.party[i];return `<div><small>${["FRONT","MID","REAR"][i]}</small><b>${id?name(id):"Empty slot"}</b>${button("Assign "+h.name,"assign",{id:h.id,slot:i},!town||id===h.id||i>s.party.length||(!id&&s.party.includes(h.id)),"small")}</div>`;}).join("")}</div>`;
  const content=({combat,training,awakening:()=>awakeningPanel(h,u),equipment}[current]||combat)();
  return `${heading("The crew","Inspect heroes, equip abilities and build your party.","WAYFARERS")}<div class="crew-layout">${section("Collection",`${Object.keys(s.heroes).length} / ${C.heroes.length} recruited`,`${filterControls(filtered.length)}<div class="hero-grid crew-roster">${roster}</div>`,"roster-panel")}<section class="panel detail crew-detail">${showcase}${tabBar}<div class="crew-tab-content">${content}</div></section></div>`;
}
  function summonPage(){
    const filtered=filterRoster();filterPage=Math.min(filterPage,Math.max(0,Math.ceil(filtered.length/24)-1));
    return `${heading("The Fate Loom","Fate comes from quest turn-ins, first dungeon conquests and challenging repeat clears. Routine encounters and bosses do not award Fate.","PERMANENT SUMMONS")}<section class="panel summon-banner"><div><div class="eyebrow">NO LIMITED BANNERS</div><h2>Echoes of the Shattered Sky</h2><p>Legendary 8% · Epic 27% · Rare 65%. Guaranteed legendary on the 30th draw without one. First two draws guarantee undiscovered characters.</p><div class="row spread"><b>Legendary pity</b><span>${s.pity}/30</span></div>${progress(s.pity,30,"violet")}<div class="row wrap">${button("Draw ×1 · 1 Fate","draw",{count:1},s.resources.fate<1,"primary")}${button("Draw ×10 · 10 Fate","draw",{count:10},s.resources.fate<10,"accent")}</div></div><div class="featured">${C.heroes.filter(h=>h.rarity===5).slice(0,4).map(h=>`<div style="--hero:${h.color}">${A.portrait(h)}<b>${h.name}</b>${stars(h)}</div>`).join("")}</div></section>${results.length?section("Summon results","Duplicates provide Echo dust and awakening echoes. After maximum rank, duplicates grant extra dust.",`<div class="hero-grid">${results.map((x,i)=>`<div class="hero-tile result" style="--hero:${H[x.id].color};--delay:${i*60}ms">${A.portrait(H[x.id])}<b>${name(x.id)}</b>${stars(H[x.id])}<small>${x.duplicate?(x.echoEarned?"+1 Echo · ":"")+ "+"+x.dustEarned+" dust":"NEW"}</small></div>`).join("")}</div>`):""}${section("Direct recruitment","Choose an undiscovered character with Echo dust rather than relying on luck.",`${filterControls(filtered.length)}<div class="attune-grid">${filtered.slice(filterPage*24,filterPage*24+24).map(h=>`<article class="attune-card">${A.portrait(h)}<div><b>${h.name}</b>${stars(h)}<small>${h.title} · SPD ${h.speed}</small><small>${esc(h.skills.map(k=>k.name).join(" / "))}</small>${button(s.heroes[h.id]?"Recruited":h.rarity*12+" dust","attune",{id:h.id},!!s.heroes[h.id]||s.resources.dust<h.rarity*12,"small")}</div></article>`).join("")}</div>`)}`;
  }
  function battlePage(){
    const frame=player.frame,view=frame?.view||B.snapshot(s);
    return battleRenderer.battlePage(s,view,{frame,busy:player.busy,pending,target,rate:player.rate});
  }
  function resultPage(){return battleRenderer.resultPage(s,s.battleResult);}
  function campPage(){
    const d=W.dungeon(s.seed,s.run.id,s);return `${heading(esc(d.name),`Floor ${s.run.floor}/${d.floors} completed · ${C.difficulties[d.difficulty].name}`,"DUNGEON REST POINT")}<section class="panel dungeon-camp"><div class="floor-track">${Array.from({length:d.floors},(_,i)=>`<div class="${i<s.run.floor?"cleared":i===s.run.floor?"next":""}"><span>${i<s.run.floor?"✓":i===s.run.floor?"◆":"◇"}</span><small>Floor ${i+1}</small></div>`).join("")}</div><h2>Catch your breath</h2><p>Use carried healing supplies before the next encounter. Leaving loses this attempt's progress and all unbanked rewards.</p>${partyMini()}${supplies()}<div class="row wrap">${button("Continue to floor "+(s.run.floor+1),"next-floor",{},false,"primary")}${button("Abandon dungeon","retreat",{},false,"danger")}</div></section>`;
  }
  function idlePage(){
    const i=s.idle,ids=Object.keys(s.conquered).filter(id=>W.dungeon(s.seed,id,s)),current=i.queue[i.index],d=current?W.dungeon(s.seed,current,s):null,reg=d?W.region(s.seed,d.region,s):null;
    if(!idleSelection)idleSelection=new Set(i.queue.length?i.queue:ids.slice(0,1));
    return `${heading("Idle expedition","Watch previously conquered dungeons while you work. This is a background bonus, not the main progression path.","WATCH MODE")}<section class="panel idle-panel ${i.active?"idle-on":""}"><div class="row spread"><div><div class="eyebrow">${i.active?"EXPEDITION RUNNING":"EXPEDITION STANDBY"}</div><h2 id="idle-dungeon">${esc(d?.name||"Select a conquered dungeon")}</h2><p id="idle-sub">${d?"Lv "+d.level+" · "+C.difficulties[d.difficulty].name:"Conquer a dungeon manually to unlock idle runs."}</p></div><div class="row wrap">${button(compact?"Full view":"Compact view","compact",{},false,"small")}${i.active?button("Stop idle","stop-idle",{},false,"danger"):button("Start selected","start-idle",{},!ids.length,"primary")}</div></div><div id="idle-scene" class="idle-scene">${idleScene()}</div><div class="row spread"><b id="idle-phase">${i.active?"Traversing dungeon":"Paused"}</b><b id="idle-time">${timeText(C.idleMs-i.elapsed)}</b></div><div id="idle-progress">${progress(i.elapsed,C.idleMs,"gold")}</div><p class="hint">5 minutes per clear · 4% of normal gold, materials and XP · zero Fate, gear or recipe unlocks. Active actions stop idle mode.</p><div id="idle-totals" class="stat-grid">${idleTotals()}</div></section>${section("Dungeon queue","Select one or more conquered dungeons. Each is replayed in order, then the queue repeats.",ids.length?`<div class="queue">${ids.map(id=>{const d=W.dungeon(s.seed,id,s);return `<label class="queue-item"><input type="checkbox" data-change="idle-select" value="${id}" ${idleSelection.has(id)?"checked":""} ${i.active?"disabled":""}><div><b>${esc(d.name)}</b><small>Lv ${d.level} · ${C.difficulties[d.difficulty].name} · ${d.floors} floors</small></div><span>${s.conquered[id]} active clears</span></label>`;}).join("")}</div>`:"<p class='hint'>No conquered dungeons yet. Rootvault is near the starting town.</p>","idle-options")}`;
  }
  function idleScene(){
    const i=s.idle,d=W.dungeon(s.seed,i.queue[i.index]||"",s),reg=d?W.region(s.seed,d.region,s):W.region(s.seed,W.regionId(s.pos.q,s.pos.r,s),s),crew=i.party.length?i.party:s.party;
    const floor=d?Math.min(d.floors,1+Math.floor(i.elapsed/C.idleMs*d.floors)):1,enemy=d?{name:floor===d.floors?d.name+" Guardian":reg.biome.enemies[(floor-1)%reg.biome.enemies.length],element:reg.biome.type,boss:floor===d.floors}:null;
    return `${d?A.battleLandscape(reg.biome,true):A.campLandscape(reg.biome)}<div class="idle-party">${crew.map(id=>`<div style="--hero:${H[id].color}">${A.battleFigure(H[id],"idle")}<b>${name(id)}</b></div>`).join("")}</div><div class="idle-spark">✦</div><div class="idle-foe">${enemy?A.enemy(enemy,reg.biome.accent,reg.biome.id):'<div class="ghost">◆</div>'}<b>${esc(enemy?.name||"Awaiting expedition")}</b></div>`;
  }
  function idleTotals(){return [["Clears",s.idle.clears],["Gold",s.idle.earned.gold||0],["XP / hero",s.idle.earned.xp||0],["Materials",C.materials.reduce((n,k)=>n+(s.idle.earned[k]||0),0)]].map(([k,v])=>`<div><b>${fmt(v)}</b><small>${k}</small></div>`).join("");}
  function journalPage(){
    const known=Object.keys(s.known).map(k=>{const [q,r]=W.parse(k);return W.at(s.seed,q,r,s).poi;}).filter(Boolean).sort((a,b)=>W.dist(s.pos,a)-W.dist(s.pos,b));
    const active=Object.values(s.quests);
    return `${heading("Journal & atlas","Discovered towns and dungeons remain known even outside vision.","EXPEDITION RECORD")}<div class="two-col">${section("Active quests","Turn in at the original town. Idle runs do not advance quests.",active.length?active.map(q=>questCard(q,"active")).join(""):"<p>No accepted quests.</p>")}${section("Discovered places","Inspect a location on the map; you still need to travel there.",known.map(p=>`<article class="list-item"><div><b>${p.kind==="town"?"♜":"◆"} ${esc(p.name)}</b><small>(${p.q}, ${p.r}) · ${p.kind==="town"?"Town tier "+p.tier:"Lv "+p.level+" · "+C.difficulties[p.difficulty].name+(s.conquered[p.id]?" · Conquered":"")} · ${W.dist(s.pos,p)} hexes away</small></div>${button("Locate","locate",{q:p.q,r:p.r},false,"small")}</article>`).join(""))}</div>${section("Recent events","World and expedition history",`<div class="journal">${s.log.map(x=>`<p>${esc(x)}</p>`).join("")}</div>`)}`;
  }
  function settingsPage(){
    return `${heading("Camp & settings","Free, local-first, no energy, paid draws or artificial active-play delays.","SYSTEMS")} ${section("How to play","The new exploration-first game loop.",`<div class="guide"><p><b>Explore:</b> move one hex at a time. Your vision is five hexes plus the highest living scout passive. Towns and dungeons stay marked; enemies, gathering events and wandering bosses are only visible in current sight. World tiles refresh independently as you walk; bosses have a 30% chance to move one hex each step, but cannot move into your origin or destination hex. Enter a visible boss hex to engage it. Region boundaries and levels stay marked on the charted atlas. Outer territories grow procedurally with distance, using seeded irregular boundaries and varying areas. Previously charted regions retain their original coordinates. Living heroes recover 0.15% HP per movement (Alchemists recover 0.30%). Each hex advances the world clock 30 minutes. From 20:00 to 06:00, open-world enemies have 12% more HP, attack and defense. Towns, dungeons and idle are unaffected.</p><p><b>Fight:</b> each hero has separate HP and up to 10 SP. Use normal attacks, two unique skills, and guard. All living units fill an action meter at their effective speed. At 100% they act, then refill; faster units act more frequently. The game pauses for player decisions. Haste grants +20% speed, Slow reduces speed by 20% (10% on bosses), and turn-meter skills advance or delay actions immediately. Buffs and damage-over-time effects count the affected unit’s own turns, not shared rounds. Boss sweeps occur on every third successful attack. Shields have a 35% max-HP cap and last two personal turns. Enemies weigh formation, defenders, injured heroes and high-SP targets; taunts override single-target attacks. Learn alternative skills at levels 5 and 12 and freely equip two in Crew outside combat/dungeons. Duplicates grant awakening ranks with selectable stat or skill power focuses. Basic attacks are always free and generate SP. Eight affinities form a pentad and a separate triad. HP persists; SP resets each encounter. Choose a single-target action then click the highlighted enemy or ally; watch the action replay, and acknowledge the battle report before returning to exploration.</p><p><b>Town:</b> spend gold to restore the party, swap your formation, craft learned recipes at an appropriate station tier, trade, or accept a quest. At dawn each discovered town has a 35% chance of posting one new quest if fewer than three quests are available or accepted. Quest XP is stored and can be assigned in Crew.</p><p><b>Dungeons:</b> level controls baseline stats; difficulty controls strength independently of the generated floor count (2–6). Finish the entire dungeon in one run to bank its rewards. Use consumables between floors. Retreating or defeat resets the run. A defeated party is rescued to its last town at minimum 20% HP.</p><p><b>Idle:</b> choose conquered dungeons, start the queue, and watch the expedition. One idle clear per 5 minutes gives 4% of the active gold/material/XP rewards. No Fate, gear, recipes or quest progress. Offline time counts only when idle is running. Active actions stop it.</p></div>`)}${section("Affinity reference","Damage modifiers: row attacks column.",affinityGuide())}${section("Save & display","Your existing version-3 save remains compatible.",`<div class="row wrap">${button("Export save","export",{},false,"primary")}${button("Import save","import")}${button(compact?"Full view":"Compact view","compact")}${button("New world","reset",{},false,"danger")}</div><input id="import-file" type="file" accept=".json,application/json" hidden><p class="hint">World seed: ${s.seed}. Saves preserve explored fog, party HP, in-progress battles, dungeon floors and idle queues.</p>`)}`;
  }
  function render(){
    for(const el of document.querySelectorAll("details[data-drawer]"))if(el.dataset?.drawer)drawerState[el.dataset.drawer]=!!el.open;
    const previousRoster=document.querySelector(".crew-roster");if(previousRoster&&Number.isFinite(previousRoster.scrollLeft))rosterOffset={x:previousRoster.scrollLeft,y:previousRoster.scrollTop};
    document.body.classList.toggle("compact",compact&&tab==="idle");
    document.body.dataset.screen=!s.starter?"starter":player.busy||s.battle?"battle":s.battleResult?"result":s.run?"camp":tab;
    const locked=player.busy||!!s.battleResult||!!s.battle||!!s.run||!s.starter;
    document.querySelectorAll("[data-tab]").forEach(el=>{el.classList.toggle("active",!locked&&el.dataset.tab===tab||locked&&el.dataset.tab==="map");el.disabled=!s.starter||player.busy||!!s.battleResult||locked&&el.dataset.tab!=="map";});
    $("page").innerHTML=!s.starter?starterPage():player.busy?battlePage():s.battleResult?resultPage():s.battle?battlePage():s.run?campPage():({map:mapPage,town:townPage,crew:crewPage,summon:summonPage,idle:idlePage,journal:journalPage,settings:settingsPage}[tab]||mapPage)();
    for(const el of document.querySelectorAll("details[data-drawer]"))if(el.dataset?.drawer)el.open=!!drawerState[el.dataset.drawer];
    const nextRoster=document.querySelector(".crew-roster");if(nextRoster&&Number.isFinite(nextRoster.scrollLeft)){nextRoster.scrollLeft=rosterOffset.x;nextRoster.scrollTop=rosterOffset.y;}
    boardEpoch=W.dawn(s);hud();
  }
  function go(next){if(!s.starter||player.busy||s.battleResult||s.battle||s.run)return;tab=next;window.scrollTo?.(0,0);if(next==="map"&&!camera)camera={...s.pos};if(next==="idle")idleSelection=null;if(next==="town")townService="guild";render();}
  function tile(q,r){
    if(!s.starter||player.busy||s.battleResult||s.battle||s.run)return;selected={q,r};
    if(W.dist(s.pos,{q,r})===1){
      const {value,frames}=B.capture(s,()=>G.move(s,q,r));
      if(value){camera={...s.pos};selected={...s.pos};target=null;ally=null;tab=G.townHere(s)?"town":"map";if(tab==="town")townService="guild";playCombatFrames(frames);return;}
    }
    render();
  }
  function act(kind,d){
    if(kind==="battle-speed"){player.setRate(player.rate===1?2:1);render();return;}
    if(kind==="skip-animation"){player.skip();return;}
    if(player.busy)return;
    if(s.battleResult&&kind!=="continue-battle")return;
    G.advanceIdle(s);let ok=true;
    switch(kind){
      case "starter":ok=G.chooseStarter(s,d.id);if(ok){chosen=d.id;tab="town";}break;
      case "filter-page":filterPage=Math.max(0,filterPage+Number(d.value));render();return;
      case "tab":go(d.value);return;
      case "town-service":if(["inn","guild","forge","trade"].includes(d.value))townService=d.value;break;
      case "center":camera={...s.pos};break;
      case "local-map":camera={...s.pos};zoom=5;break;
      case "crew-section":if(["combat","training","awakening","equipment"].includes(d.value))crewSection=d.value;break;
      case "pan":camera={q:camera.q+Number(d.q),r:camera.r+Number(d.r)};break;
      case "zoom":zoom=L.cartography.zoomStep(zoom,1);break;
      case "zoom-in":zoom=L.cartography.zoomStep(zoom,-1);break;
      case "fit-atlas":{const fit=L.cartography.fitKnown(s);camera=fit.camera;zoom=fit.zoom;break;}
      case "locate":camera={q:Number(d.q),r:Number(d.r)};selected={...camera};tab="map";break;
      case "enter":performCombat(()=>G.startDungeon(s));return;
      case "next-floor":performCombat(()=>G.nextFloor(s));return;
      case "continue-battle":{
        const result=s.battleResult;if(!G.acknowledgeBattleResult(s))return;
        pending=null;target=null;ally=null;camera={...s.pos};selected={...s.pos};tab=result.outcome==="defeat"?"town":"map";if(tab==="town")townService="inn";break;
      }
      case "retreat":if(s.run&&!confirm("Abandon this dungeon? All floor progress and unbanked rewards will be lost."))return;pending=null;target=null;ally=null;ok=G.retreat(s);tab="map";camera={...s.pos};break;
      case "target":{
        if(!s.battle?.foes.some(e=>e.id===d.id&&e.hp>0))return;
        if(pending?.type==="enemy"){const action=pending.action;performCombat(()=>B.act(s,action,d.id));return;}
        if(!pending){target=d.id;render();}return;
      }
      case "ally-target":{
        if(pending?.type!=="ally"||!s.party.includes(d.id)||(!pending.revive&&s.heroes[d.id].hp<=0))return;
        const action=pending.action;performCombat(()=>B.act(s,action,null,d.id));return;
      }
      case "cancel-target":pending=null;target=null;ally=null;render();return;
      case "fight":requestAction(d.kind);return;
      case "auto-turn":performCombat(()=>B.auto(s));return;
      case "equip-skill":ok=G.equipSkill(s,d.id,Number(d.slot),Number(d.index));break;
      case "spend-xp":ok=G.spendXP(s,d.id,Number(d.amount));break;
       case "item":ok=G.useItem(s,d.id,$("item-target")?.value);break;
      case "heal":ok=G.healTown(s);break;
      case "assign":ok=G.assign(s,d.id,Number(d.slot));break;
      case "choose":chosen=d.id;break;
      case "recruit-info":tab="summon";toast("Recruit "+name(d.id)+" through draws or direct attunement.");break;
      case "awaken":ok=G.awaken(s,d.id);break;
      case "craft":ok=G.craft(s,d.id,Number($("tier-"+d.id)?.value||R[d.id].tier));break;
      case "sell":ok=G.sell(s,d.id);break;
      case "salvage":if(!confirm("Salvage this item permanently?"))return;ok=G.salvage(s,d.id);break;
      case "accept":ok=G.accept(s,d.id);break;
      case "claim":ok=G.claim(s,d.id);break;
      case "abandon":if(!confirm("Abandon this quest?"))return;ok=G.abandon(s,d.id);break;
      case "draw":results=G.summon(s,Number(d.count));ok=results.length>0;break;
      case "attune":ok=G.attune(s,d.id);break;
      case "start-idle":ok=G.startIdle(s,[...(idleSelection||[])]);break;
      case "stop-idle":G.stopIdle(s);break;
      case "compact":compact=!compact;if(tab==="settings")tab="idle";break;
      case "export":{save();const url=URL.createObjectURL(new Blob([G.serialize(s)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="lucky-hex-save.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Save exported.");return;}
      case "import":$("import-file").click();return;
      case "reset":if(!confirm("Start a new world and erase this version's progress? Export a backup first."))return;s=G.fresh();camera={...s.pos};selected={...s.pos};tab="map";chosen=null;filterPage=0;results=[];idleSelection=null;break;
      default:return;
    }
    if(!ok)toast("That action is unavailable. Check your location, resources or SP.");save();render();
  }
  // A missing or replaced image must never make a character unplayable.
  document.addEventListener("error",e=>{if(e.target?.classList?.contains("portrait-image"))e.target.remove();},true);
  document.addEventListener("click",e=>{const t=e.target.closest("[data-tab],[data-act],.hex[data-q]");if(!t||t.disabled)return;if(t.dataset.tab)go(t.dataset.tab);else if(t.dataset.act)act(t.dataset.act,t.dataset);else tile(Number(t.dataset.q),Number(t.dataset.r));});
  document.addEventListener("change",async e=>{const el=e.target,d=el.dataset;
    if(el.id==="import-file"&&el.files.length){try{const imported=G.deserialize(await el.files[0].text());if(!confirm("Replace current progress with this save?"))return;s=imported;camera={...s.pos};selected={...s.pos};tab="map";results=[];idleSelection=null;pending=null;target=null;ally=null;save();render();toast("Save imported.");}catch(err){toast("Invalid save: "+err.message);}return;}
    if(d.change==="filter-type"||d.change==="filter-role"||d.change==="filter-owned"){if(d.change==="filter-type")filterType=el.value;if(d.change==="filter-role")filterRole=el.value;if(d.change==="filter-owned")filterOwned=el.checked;filterPage=0;render();return;}
    if(d.change==="awakening-focus"){if(!G.setFocus(s,d.id,Number(d.index),el.value))toast("Cannot change focus now.");save();render();return;}
    if(d.change==="equip"){G.advanceIdle(s);if(!G.equip(s,d.id,el.value||null,d.slot))toast("Cannot equip now.");save();render();}
    if(d.change==="idle-select"){if(el.checked)idleSelection.add(el.value);else idleSelection.delete(el.value);}
    if(d.change==="craft-tier"){const r=R[d.id],tier=Number(el.value);$("cost-"+r.id).textContent=cost(G.craftCost(r,tier));const b=document.querySelector(`[data-act="craft"][data-id="${r.id}"]`);b.disabled=!G.canPay(s,G.craftCost(r,tier));}
    if(el.id==="ally-target")ally=el.value;
  });
  document.addEventListener("keydown",e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||["INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName))return;if(e.target.closest?.(".hex")&&["Enter"," "].includes(e.key)){e.preventDefault();tile(Number(e.target.dataset.q),Number(e.target.dataset.r));return;}
    if(player.busy||s.battleResult)return;
    if(e.key==="Escape"&&pending){e.preventDefault();act("cancel-target",{});return;}
    if(s.battle&&["1","2","3","4"].includes(e.key)){e.preventDefault();act("fight",{kind:{1:"normal",2:"skill0",3:"skill1",4:"guard"}[e.key]});return;}
    if(s.starter&&tab==="map"&&!s.run&&!s.battle){const dir={d:[1,0],e:[1,-1],w:[0,-1],a:[-1,0],q:[-1,1],x:[0,1]}[e.key.toLowerCase()];if(dir){e.preventDefault();tile(s.pos.q+dir[0],s.pos.r+dir[1]);}}
  });
  function update(){
    const now=Date.now(),oldIndex=s.idle.index,oldFloor=Math.floor(s.idle.elapsed/C.idleMs*(W.dungeon(s.seed,s.idle.queue[s.idle.index]||"",s)?.floors||1)),cycles=G.advanceIdle(s,now);
    if(tab==="idle"&&!s.battle&&!s.run&&$("idle-progress")){const d=W.dungeon(s.seed,s.idle.queue[s.idle.index]||"",s),floor=d?Math.min(d.floors,1+Math.floor(s.idle.elapsed/C.idleMs*d.floors)):0;
      $("idle-progress").innerHTML=progress(s.idle.elapsed,C.idleMs,"gold");$("idle-time").textContent=timeText(C.idleMs-s.idle.elapsed);$("idle-phase").textContent=s.idle.active&&d?"Floor "+floor+" / "+d.floors+" · simulated patrol":"Paused";
      if(d&&(oldIndex!==s.idle.index||oldFloor!==floor-1||cycles)){$("idle-scene").innerHTML=idleScene();$("idle-dungeon").textContent=d.name;$("idle-sub").textContent="Lv "+d.level+" · "+C.difficulties[d.difficulty].name;}
      if(cycles)$("idle-totals").innerHTML=idleTotals();
    }
    if(tab==="town"&&!player.busy&&!s.battleResult&&!s.battle&&!s.run&&W.dawn(s)!==boardEpoch&&!$("page").contains(document.activeElement))render();
    if(cycles)hud();if(now-lastSave>4000)save();
  }
  window.addEventListener("pagehide",()=>{G.advanceIdle(s);save();});
  document.addEventListener("visibilitychange",()=>{G.advanceIdle(s);save();if(!document.hidden)render();});
  load();save();render();setInterval(update,500);
})(globalThis.Lucky ||= {});
