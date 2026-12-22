(function installWorld(L){
  const C=L.content,S=13,dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const key=(q,r)=>q+","+r,parse=k=>k.split(",").map(Number),dist=(a,b)=>{const q=a.q-b.q,r=a.r-b.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));};
  function hash(seed,...parts){let h=2166136261;const str=[seed,...parts].join("|");for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0;}
  const roll=(seed,...p)=>hash(seed,...p)/4294967296;
  const pick=(a,seed,...p)=>a[hash(seed,...p)%a.length];
  const regionId=(q,r)=>key(Math.floor((q+6)/S),Math.floor((r+6)/S));
  function region(seed,id){
    const [x,y]=parse(id),center={q:x*S,r:y*S},ring=dist({q:0,r:0},{q:x,r:y}),tier=ring+1,min=1+ring*4,max=min+3;
    const biome=ring===0?C.biomes[0]:pick(C.biomes,seed,id,"biome");
    const shift=(tag)=>({q:center.q+(hash(seed,id,tag,"q")%9)-4,r:center.r+(hash(seed,id,tag,"r")%9)-4});
    const townPos=ring===0?{q:0,r:0}:shift("town"),dunPos=ring===0?{q:3,r:0}:shift("dungeon");
    if(key(townPos.q,townPos.r)===key(dunPos.q,dunPos.r))dunPos.q++;
    const town={kind:"town",id:"town:"+id,...townPos,region:id,tier,name:ring===0?"Alderwatch":pick(biome.towns,seed,id,"town-name")+" "+(ring>1?roman(ring):"")};
    const dungeons=[];
    for(let i=0;i<2;i++){
      let pos=i===0?{...dunPos}:shift("dungeon2");
      while([town,...dungeons].some(p=>p.q===pos.q&&p.r===pos.r)||(ring===0&&i>0&&[[1,0],[2,0],[0,1],[-1,1],[0,-1],[-1,0]].some(([q,r])=>q===pos.q&&r===pos.r)))pos.q=pos.q>=center.q+5?center.q-5:pos.q+1;
      const difficulty=ring===0&&i===0?0:hash(seed,id,i,"difficulty")%3;
      const floors=ring===0&&i===0?2:2+hash(seed,id,i,"length")%5;
      dungeons.push({kind:"dungeon",id:"dungeon:"+id+":"+i,...pos,region:id,name:ring===0&&i===0?"Rootvault":pick(biome.dungeons,seed,id,i,"name")+" · "+(i+1),level:ring===0&&i===0?2:min+hash(seed,id,i,"level")%4,difficulty,floors,tier});
    }
    return {id,center,ring,tier,min,max,biome,town,dungeons,name:biome.name+" "+(ring===0?"Reach":roman(ring)+" · "+id)};
  }
  // The world advances with exploration, never with a real-time waiting gate.
  const clockRules={startMinutes:480,minutesPerStep:30,nightStart:1200,nightEnd:360,nightStrength:1.12};
  function clock(s){
    const minutes=clockRules.startMinutes+Math.max(0,Math.floor(s.moves||0))*clockRules.minutesPerStep;
    const minuteOfDay=minutes%1440,hour=Math.floor(minuteOfDay/60),minute=minuteOfDay%60;
    const night=minuteOfDay>=clockRules.nightStart||minuteOfDay<clockRules.nightEnd;
    const phase=night?"Night":hour<8?"Dawn":hour>=18?"Dusk":"Day";
    return {day:Math.floor(minutes/1440)+1,hour,minute,phase,night,label:String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0"),factor:night?clockRules.nightStrength:1};
  }
  function roman(n){return n===1?"I":n===2?"II":n===3?"III":n===4?"IV":n===5?"V":String(n);}
  function at(seed,q,r,s=null){
    const reg=region(seed,regionId(q,r)),poi=[reg.town,...reg.dungeons.filter((d,i)=>i===0||s?.legacyDungeons?.[d.id]||(reg.ring>0&&roll(seed,reg.id,"second-dungeon")<.12))].find(p=>p.q===q&&p.r===r)||null;
    const v=roll(seed,q,r,"terrain"),terrain=v<.15?"water":v<.36?"rock":v<.72?"grove":"plain";
    return {q,r,key:key(q,r),region:reg.id,biome:reg.biome.id,terrain,poi};
  }
  function range(pos,n){const a=[];for(let dq=-n;dq<=n;dq++)for(let dr=Math.max(-n,-dq-n);dr<=Math.min(n,-dq+n);dr++)a.push({q:pos.q+dq,r:pos.r+dr});return a;}
  function vision(s){return 5+Math.max(0,...s.party.filter(id=>s.heroes[id]?.hp>0).map(id=>C.H[id].vision||0));}
  function reveal(s){
    const towns=[];
    for(const p of range(s.pos,vision(s))){
      const k=key(p.q,p.r);if(!s.known[k]){const t=at(s.seed,p.q,p.r,s);if(t.poi?.kind==="town")towns.push(t.poi);}
      s.known[k]=true;
    }
    return towns;
  }
  // Boss walks are deterministic. A saved anchor records steps on which a
  // player destination was reserved; other regions can catch up lazily.
  const bossCache=new Map();
  function bossCells(s,reg){
    return range(reg.center,5).filter(p=>regionId(p.q,p.r)===reg.id&&(reg.ring>0||dist(reg.center,p)>=4)&&!at(s.seed,p.q,p.r,s).poi);
  }
  function bossStep(s,reg,state,n,reserved=[]){
    const here={q:state.q,r:state.r},blocked=p=>reserved.some(x=>x.q===p.q&&x.r===p.r);
    if(roll(s.seed,reg.id,n,"boss-move")>=.30)return {...here,moves:n};
    const options=dirs.map(([dq,dr])=>({q:here.q+dq,r:here.r+dr})).filter(p=>regionId(p.q,p.r)===reg.id&&dist(reg.center,p)<=5&&(reg.ring>0||dist(reg.center,p)>=4)&&!at(s.seed,p.q,p.r,s).poi&&!blocked(p));
    return {...(options.length?pick(options,s.seed,reg.id,n,"boss-direction"):here),moves:n};
  }
  function boss(s,id){
    if(s.bossKills[id])return null;
    const reg=region(s.seed,id),legacy=reg.dungeons.map(d=>s.legacyDungeons?.[d.id]?"1":"0").join(""),saved=s.bossPatrols?.[id];
    const anchor=saved&&Number.isInteger(saved.moves)&&saved.moves<=s.moves&&Number.isInteger(saved.q)&&Number.isInteger(saved.r)&&regionId(saved.q,saved.r)===id?saved:null;
    const cacheKey=s.seed+"|"+id+"|"+legacy+"|"+(anchor?anchor.q+","+anchor.r+"@"+anchor.moves:"origin");
    let state=bossCache.get(cacheKey);
    if(!state||state.moves>s.moves){const pos=anchor||pick(bossCells(s,reg),s.seed,id,"boss-start");state={q:pos.q,r:pos.r,moves:anchor?.moves||0};}
    for(let n=state.moves+1;n<=s.moves;n++)state=bossStep(s,reg,state,n);
    bossCache.set(cacheKey,state);if(bossCache.size>256)bossCache.delete(bossCache.keys().next().value);
    return {kind:"boss",id:"boss:"+id,region:id,q:state.q,r:state.r,name:reg.biome.boss,level:reg.max+1};
  }
  function advanceBosses(s,from,to){
    s.bossPatrols||={};const next=s.moves+1;
    for(const id of new Set([regionId(from.q,from.r),regionId(to.q,to.r)])){
      const old=boss(s,id);if(!old)continue;
      // A deliberate move onto a displayed boss starts combat. Otherwise it
      // may patrol, but cannot enter either reserved party tile this step.
      s.bossPatrols[id]=old.q===to.q&&old.r===to.r?{q:old.q,r:old.r,moves:next}:bossStep(s,region(s.seed,id),old,next,[from,to]);
    }
  }
  function activityEpoch(seed,q,r,moves){
    // Stagger independent refreshes: in each 8-step block a tile has a 64%
    // chance of rerolling on one randomly selected step. No global reset.
    for(let block=Math.floor(moves/8);block>=0;block--){
      const step=block*8+1+hash(seed,q,r,block,"refresh-step")%8;
      if(step<=moves&&roll(seed,q,r,block,"refresh-chance")<.64)return step;
    }
    return 0;
  }
  function activity(s,q,r){
    const tile=at(s.seed,q,r,s);if(tile.poi)return null;
    const b=boss(s,tile.region);if(b&&b.q===q&&b.r===r)return b;
    const reg=region(s.seed,tile.region),training=reg.ring===0&&[[1,0],[2,0],[0,1],[-1,1]].some(([x,y])=>q===x&&r===y),supplies=reg.ring===0&&[[0,-1],[-1,0]].some(([x,y])=>q===x&&r===y);
    if(training&&!s.trainingDone?.[tile.key])return {kind:"enemy",id:tile.key+"@tutorial",region:tile.region,level:1,training:true,count:1};
    if(supplies&&!s.trainingDone?.[tile.key])return {kind:"gather",id:tile.key+"@tutorial",region:tile.region,material:reg.biome.material,training:true,amount:2};
    const epoch=activityEpoch(s.seed,q,r,s.moves),rollValue=roll(s.seed,q,r,epoch,"activity-v2"),id=tile.key+"@"+epoch;
    if(s.spent[id])return null;
    // Sparse, independent local encounters. Higher levels roll larger packs.
    const low=reg.ring===0&&dist({q:0,r:0},tile)<=2;
    if(rollValue<(reg.ring===0?.085:.10)){
      const level=low?1:reg.min+hash(s.seed,q,r,epoch,"lv")%4,count=level===1?1+(hash(s.seed,id,"count")%4===0?1:0):level<=3?2:2+hash(s.seed,id,"count")%2;
      return {kind:"enemy",id,region:tile.region,level,count};
    }
    if(rollValue<(reg.ring===0?.145:.16)){const material=tile.terrain==="rock"?"ore":tile.terrain==="water"?"crystal":reg.biome.material;return {kind:"gather",id,region:tile.region,material};}
    return null;
  }
  function dawn(s){return Math.floor((clockRules.startMinutes+s.moves*clockRules.minutesPerStep-clockRules.nightEnd)/1440)+1;}
  function stepsToDawn(s){
    const minute=(clockRules.startMinutes+s.moves*clockRules.minutesPerStep)%1440;
    return Math.ceil(((clockRules.nightEnd-minute+1440)%1440||1440)/clockRules.minutesPerStep);
  }
  function view(s,q,r){
    if(!s.known[key(q,r)])return {q,r,known:false};
    const tile=at(s.seed,q,r,s),visible=dist(s.pos,tile)<=vision(s);
    return {...tile,known:true,visible,activity:visible?activity(s,q,r):null};
  }
  function dungeon(seed,id){const m=/^dungeon:(-?\d+,-?\d+):([01])$/.exec(id);return m?region(seed,m[1]).dungeons[Number(m[2])]:null;}
  function town(seed,id){const m=/^town:(-?\d+,-?\d+)$/.exec(id);return m?region(seed,m[1]).town:null;}
  L.world={S,dirs,key,parse,dist,hash,roll,pick,regionId,region,at,range,vision,reveal,boss,advanceBosses,activity,view,dungeon,town,clock,clockRules,dawn,stepsToDawn,activityEpoch};
})(globalThis.Lucky ||= {});
