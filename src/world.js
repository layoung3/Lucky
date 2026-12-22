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
      while([town,...dungeons].some(p=>p.q===pos.q&&p.r===pos.r)||(ring===0&&i>0&&[[1,0],[2,0],[0,1],[-1,1]].some(([q,r])=>q===pos.q&&r===pos.r)))pos.q=pos.q>=center.q+5?center.q-5:pos.q+1;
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
  function at(seed,q,r){
    const reg=region(seed,regionId(q,r)),poi=[reg.town,...reg.dungeons].find(p=>p.q===q&&p.r===r)||null;
    const v=roll(seed,q,r,"terrain"),terrain=v<.15?"water":v<.36?"rock":v<.72?"grove":"plain";
    return {q,r,key:key(q,r),region:reg.id,biome:reg.biome.id,terrain,poi};
  }
  function range(pos,n){const a=[];for(let dq=-n;dq<=n;dq++)for(let dr=Math.max(-n,-dq-n);dr<=Math.min(n,-dq+n);dr++)a.push({q:pos.q+dq,r:pos.r+dr});return a;}
  function vision(s){return 5+Math.max(0,...s.party.filter(id=>s.heroes[id]?.hp>0).map(id=>C.H[id].vision||0));}
  function reveal(s){for(const p of range(s.pos,vision(s)))s.known[key(p.q,p.r)]=true;}
  function boss(s,id){
    if(s.bossKills[id])return null;
    const reg=region(s.seed,id),t=Math.floor(s.moves/3),route=[[-4,-2],[-3,-2],[-2,-2],[-1,-2],[0,-2],[1,-2],[2,-2],[3,-2],[4,-2],[4,-1],[4,0],[4,1],[4,2],[3,2],[2,2],[1,2],[0,2],[-1,2],[-2,2],[-3,2],[-4,2],[-4,1],[-4,0],[-4,-1]];
    const shift=hash(s.seed,id,"boss")%route.length;
    for(let i=0;i<route.length;i++){const [dq,dr]=route[(t+shift+i)%route.length],q=reg.center.q+dq,r=reg.center.r+dr;if(!at(s.seed,q,r).poi&&(!reg.ring?dist(reg.center,{q,r})>=4:true))return {kind:"boss",id:"boss:"+id,region:id,q,r,name:reg.biome.boss,level:reg.max+1};}
    return null;
  }
  function activity(s,q,r){
    const tile=at(s.seed,q,r);if(tile.poi)return null;
    const b=boss(s,tile.region);if(b&&b.q===q&&b.r===r)return b;
    const epoch=Math.floor(s.moves/12),rollValue=roll(s.seed,q,r,epoch,"activity"),id=tile.key+"@"+epoch;
    if(s.spent[id])return null;
    const reg=region(s.seed,tile.region),training=reg.ring===0&&dist({q:0,r:0},tile)<=2;
    if(training&&[[1,0],[2,0],[0,1],[-1,1]].some(([x,y])=>q===x&&r===y))return {kind:"enemy",id,region:tile.region,level:1,training:true};
    if(rollValue<(reg.ring===0?.29:.22))return {kind:"enemy",id,region:tile.region,level:training?1:reg.min+hash(s.seed,q,r,epoch,"lv")%4,training:reg.ring===0};
    if(rollValue<(reg.ring===0?.44:.34)){const material=tile.terrain==="rock"?"ore":tile.terrain==="water"?"crystal":region(s.seed,tile.region).biome.material;return {kind:"gather",id,region:tile.region,material};}
    return null;
  }
  function view(s,q,r){
    if(!s.known[key(q,r)])return {q,r,known:false};
    const tile=at(s.seed,q,r),visible=dist(s.pos,tile)<=vision(s);
    return {...tile,known:true,visible,activity:visible?activity(s,q,r):null};
  }
  function dungeon(seed,id){const m=/^dungeon:(-?\d+,-?\d+):([01])$/.exec(id);return m?region(seed,m[1]).dungeons[Number(m[2])]:null;}
  function town(seed,id){const m=/^town:(-?\d+,-?\d+)$/.exec(id);return m?region(seed,m[1]).town:null;}
  L.world={S,dirs,key,parse,dist,hash,roll,pick,regionId,region,at,range,vision,reveal,boss,activity,view,dungeon,town,clock,clockRules};
})(globalThis.Lucky ||= {});
