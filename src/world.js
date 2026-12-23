(function installWorld(L){
  const C=L.content,S=13,dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const key=(q,r)=>q+","+r,parse=k=>k.split(",").map(Number),dist=(a,b)=>{const q=a.q-b.q,r=a.r-b.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));};
  function hash(seed,...parts){let h=2166136261;const str=[seed,...parts].join("|");for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0;}
  const roll=(seed,...p)=>hash(seed,...p)/4294967296;
  const pick=(a,seed,...p)=>a[hash(seed,...p)%a.length];
  // Axis bands form a gap-free axial rectangle grid. The same immutable
  // layout is used by generation, map borders, quests, dungeons and patrols.
  // A legacy prefix retains the exact 13×13 cells of an existing world.
  const legacyRadius=s=>Math.max(0,Math.floor(s?.worldLayout?.legacyRadius||0));
  function bandWidth(index,s,axis="q"){
    const n=Math.abs(index),fixed=legacyRadius(s);
    if(n<=fixed)return S;
    return S+2*Math.min(11,n+(axis==="r"&&n>1&&n%2===0?1:0));
  }
  function bandPrefix(n,s,axis){
    const fixed=legacyRadius(s),f=Math.min(n,fixed);
    let total=f*S;
    // Width caps at 35; the remaining bands are a constant-width run.
    for(let i=f+1;i<=Math.min(n,11);i++)total+=bandWidth(i,s,axis);
    if(n>Math.max(f,11))total+=(n-Math.max(f,11))*35;
    return total;
  }
  function bandBounds(index,s,axis="q"){
    if(!index)return {min:-6,max:6,width:S,center:0};
    const n=Math.abs(index),width=bandWidth(n,s,axis),start=7+bandPrefix(n-1,s,axis);
    const min=index>0?start:-(start+width-1),max=index>0?start+width-1:-start;
    return {min,max,width,center:(min+max)/2};
  }
  function axisIndex(coord,s,axis){
    if(Math.abs(coord)<=6)return 0;
    const target=Math.abs(coord);let lo=1,hi=Math.ceil((target-6)/S);
    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(target<=bandBounds(mid,s,axis).max)hi=mid;else lo=mid+1;}
    return coord<0?-lo:lo;
  }
  const rectangularId=(q,r,s)=>key(axisIndex(q,s,"q"),axisIndex(r,s,"r"));
  const frozenRadius=s=>Math.max(0,s?.worldLayout?.frozenRadius??legacyRadius(s));
  function boundaryOffset(index,y,r,s){
    // Boundary between columns index and index+1, shared by both regions.
    // Freeze borders of any protected rectangle and of the tutorial.
    const fixed=frozenRadius(s);
    if(Math.abs(y)<=fixed&&(Math.abs(index)<=fixed||Math.abs(index+1)<=fixed))return 0;
    const seed=s?.seed??0,band=bandBounds(y,s,"r"),length=band.width-1;
    const amp=Math.min(6,Math.floor(Math.min(bandWidth(index,s),bandWidth(index+1,s))/3));
    const t=(r-band.min)/Math.max(1,length),phase=roll(seed,index,y,"outline-phase")*Math.PI*2;
    // Smooth lobes and tapered ends avoid disconnected slivers at band seams.
    return Math.round(amp*Math.sin(Math.PI*t)*(0.65*Math.sin(2*Math.PI*t+phase)+0.35*Math.sin(Math.PI*t+phase)));
  }
  function rowBounds(x,y,r,s){
    const base=bandBounds(x,s,"q");
    return {min:base.min+boundaryOffset(x-1,y,r,s),max:base.max+boundaryOffset(x,y,r,s)};
  }
  function legacyRegionId(q,r,s){
    const y=axisIndex(r,s,"r");let x=axisIndex(q,s,"q");
    if(s?.worldLayout?.version!==2)return key(x,y);
    const b=rowBounds(x,y,r,s);
    if(q<b.min)x--;else if(q>b.max)x++;
    return key(x,y);
  }
  const geometryCache=new Map();
  function legacyGeometry(x,y,s){
    const qBand=bandBounds(x,s,"q"),rBand=bandBounds(y,s,"r"),cacheKey=[s?.seed??0,s?.worldLayout?.version||0,legacyRadius(s),frozenRadius(s),x,y].join("|");
    if(geometryCache.has(cacheKey))return geometryCache.get(cacheKey);
    let qMin=Infinity,qMax=-Infinity,area=0;const rows=[];
    for(let r=rBand.min;r<=rBand.max;r++){
      const b=s?.worldLayout?.version===2?rowBounds(x,y,r,s):{min:qBand.min,max:qBand.max};
      rows.push({r,...b});qMin=Math.min(qMin,b.min);qMax=Math.max(qMax,b.max);area+=b.max-b.min+1;
    }
    const bounds={qMin,qMax,rMin:rBand.min,rMax:rBand.max,width:qMax-qMin+1,height:rBand.width,area};
    const out={bounds,rows,center:{q:qBand.center,r:rBand.center}};
    geometryCache.set(cacheKey,out);if(geometryCache.size>512)geometryCache.delete(geometryCache.keys().next().value);return out;
  }
  // Layout v3: connected seeded growth. Anchor spacing sets only the average
  // regional scale; it does not prescribe a region's width, outline or area.
  // Four-way junction patches are finite work units, not region boundaries.
  // Their shared edges use the same deterministic seeds, and every claimed
  // cell has a parent path back to one regional anchor. This provides
  // connected territories without an exploration-order-dependent world map.
  const patchCache=new Map(),territoryCache=new Map(),regionCache=new Map();
  const isGrowth=s=>s?.worldLayout?.version===3;
  const layoutKey=s=>[s?.seed??0,s?.worldLayout?.version||0,legacyRadius(s),frozenRadius(s),s?.worldLayout?.previousVersion||0,s?.worldLayout?.previousFrozenRadius||0].join("|");
  function oldState(s){return {seed:s.seed,worldLayout:{version:s.worldLayout.previousVersion||1,legacyRadius:legacyRadius(s),frozenRadius:s.worldLayout.previousFrozenRadius||0}};}
  const protectedRegion=(x,y,s)=>Math.max(Math.abs(x),Math.abs(y))<=frozenRadius(s);
  const protectedPatch=(x,y,s)=>Math.min(Math.abs(x),Math.abs(x+1))<=frozenRadius(s)&&Math.min(Math.abs(y),Math.abs(y+1))<=frozenRadius(s);
  function patchIndex(value,s,axis){
    const i=axisIndex(value,s,axis);
    return value<bandBounds(i,s,axis).center?i-1:i;
  }
  function sharedCut(seed,ax,ay,bx,by,length){
    // A regional growth trait biases the meeting point independently on
    // each edge; no fixed tile quota or width is imposed.
    const weight=(x,y)=>.72+.64*roll(seed,x,y,"territory-weight");
    const center=weight(ax,ay)/(weight(ax,ay)+weight(bx,by));
    const t=Math.max(.19,Math.min(.81,center+(roll(seed,ax,ay,bx,by,"frontier-seam")-.5)*.46));
    return Math.max(1,Math.min(length-1,Math.round(length*t)));
  }
  // Minimal binary priority queue, using a stable insertion sequence for ties.
  function queue(){
    const a=[];let seq=0;
    const less=(x,y)=>x.cost<y.cost||x.cost===y.cost&&x.seq<y.seq;
    return {get size(){return a.length;},push(value){const item={...value,seq:seq++};let i=a.length;a.push(item);while(i>0){const j=(i-1)>>1;if(!less(item,a[j]))break;a[i]=a[j];i=j;}a[i]=item;},pop(){const out=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&less(a[j+1],a[j]))j++;if(!less(a[j],last))break;a[i]=a[j];i=j;}a[i]=last;}return out;}};
  }
  function growthPatch(x,y,s){
    const ck=layoutKey(s)+"|"+x+","+y;
    if(patchCache.has(ck))return patchCache.get(ck);
    const q0=bandBounds(x,s,"q").center,q1=bandBounds(x+1,s,"q").center,r0=bandBounds(y,s,"r").center,r1=bandBounds(y+1,s,"r").center;
    const width=q1-q0+1,height=r1-r0+1,owners=new Int8Array(width*height).fill(-1),ids=[key(x,y),key(x+1,y),key(x,y+1),key(x+1,y+1)],old=oldState(s);
    const frozen=protectedPatch(x,y,s),idx=(q,r)=>(r-r0)*width+q-q0;
    const set=(q,r,label)=>{const n=ids.indexOf(label);if(n<0)throw Error("Invalid legacy territory seam "+label);owners[idx(q,r)]=n;};
    if(frozen){
      for(let r=r0;r<=r1;r++)for(let q=q0;q<=q1;q++)set(q,r,legacyRegionId(q,r,old));
    }else{
      // Shared perimeter is fixed before the flood. Each label's perimeter
      // segment connects to its own anchor; old-chart neighbors keep their
      // exact previous edge assignments across the migration boundary.
      const top=sharedCut(s.seed,x,y,x+1,y,q1-q0),bottom=sharedCut(s.seed,x,y+1,x+1,y+1,q1-q0);
      const left=sharedCut(s.seed,x,y,x,y+1,r1-r0),right=sharedCut(s.seed,x+1,y,x+1,y+1,r1-r0);
      for(let q=q0;q<=q1;q++){
        set(q,r0,protectedPatch(x,y-1,s)?legacyRegionId(q,r0,old):ids[q-q0<=top?0:1]);
        set(q,r1,protectedPatch(x,y+1,s)?legacyRegionId(q,r1,old):ids[q-q0<=bottom?2:3]);
      }
      for(let r=r0;r<=r1;r++){
        set(q0,r,protectedPatch(x-1,y,s)?legacyRegionId(q0,r,old):ids[r-r0<=left?0:2]);
        set(q1,r,protectedPatch(x+1,y,s)?legacyRegionId(q1,r,old):ids[r-r0<=right?1:3]);
      }
      const heap=queue(),rates=ids.map(id=>.73+.62*roll(s.seed,id,"growth-rate"));
      const wind=ids.map(id=>hash(s.seed,id,"growth-direction")%6);
      const grow=(q,r,owner,cost)=>{
        for(let d=0;d<6;d++){
          const [dq,dr]=dirs[d],a=q+dq,b=r+dr;
          if(a<=q0||a>=q1||b<=r0||b>=r1)continue;
          const i=idx(a,b);if(owners[i]>=0)continue;
          // Coarse terrain resistance produces lobes and corridors; fine
          // edge noise and directional preference make asymmetric branches.
          const coarse=roll(s.seed,Math.floor(a/4),Math.floor(b/4),"growth-land");
          const fine=roll(s.seed,a,b,ids[owner],"growth-fringe");
          const direction=d===wind[owner]?.67:(d+3)%6===wind[owner]?1.30:1;
          const step=(.48+coarse*1.12+fine*.62)*direction/rates[owner];
          heap.push({q:a,r:b,i,owner,cost:cost+step});
        }
      };
      for(let r=r0;r<=r1;r++)for(let q=q0;q<=q1;q++)if(q===q0||q===q1||r===r0||r===r1)grow(q,r,owners[idx(q,r)],0);
      while(heap.size){const n=heap.pop();if(owners[n.i]>=0)continue;owners[n.i]=n.owner;grow(n.q,n.r,n.owner,n.cost);}
    }
    const out={q0,q1,r0,r1,width,height,owners,ids};
    patchCache.set(ck,out);if(patchCache.size>384)patchCache.delete(patchCache.keys().next().value);return out;
  }
  function regionId(q,r,s){
    if(!isGrowth(s))return legacyRegionId(q,r,s);
    const x=patchIndex(q,s,"q"),y=patchIndex(r,s,"r"),p=growthPatch(x,y,s);
    return p.ids[p.owners[(r-p.r0)*p.width+q-p.q0]];
  }
  function geometry(x,y,s){
    if(!isGrowth(s)||protectedRegion(x,y,s))return legacyGeometry(x,y,isGrowth(s)?oldState(s):s);
    const ck=layoutKey(s)+"|"+x+","+y;
    if(territoryCache.has(ck))return territoryCache.get(ck);
    const id=key(x,y),unique=new Map();
    for(const [px,py] of [[x-1,y-1],[x,y-1],[x-1,y],[x,y]]){
      const p=growthPatch(px,py,s),owner=p.ids.indexOf(id);
      for(let r=p.r0;r<=p.r1;r++)for(let q=p.q0;q<=p.q1;q++)if(p.owners[(r-p.r0)*p.width+q-p.q0]===owner)unique.set(key(q,r),{q,r});
    }
    const cells=[...unique.values()].sort((a,b)=>a.q-b.q||a.r-b.r),center={q:bandBounds(x,s,"q").center,r:bandBounds(y,s,"r").center};
    const qMin=Math.min(...cells.map(p=>p.q)),qMax=Math.max(...cells.map(p=>p.q)),rMin=Math.min(...cells.map(p=>p.r)),rMax=Math.max(...cells.map(p=>p.r));
    const interior=cells.filter(p=>dirs.every(([dq,dr])=>unique.has(key(p.q+dq,p.r+dr))));
    const out={bounds:{qMin,qMax,rMin,rMax,width:qMax-qMin+1,height:rMax-rMin+1,area:cells.length},center,cells,interior:interior.length>=3?interior:cells};
    territoryCache.set(ck,out);if(territoryCache.size>384)territoryCache.delete(territoryCache.keys().next().value);return out;
  }
  function regionCells(seed,id,s){
    const [x,y]=parse(id),g=geometry(x,y,s);
    return g.cells?g.cells.slice():g.rows.flatMap(row=>Array.from({length:row.max-row.min+1},(_,i)=>({q:row.min+i,r:row.r})));
  }
  function migrateLayout(s){
    if(s.worldLayout?.version===3&&Number.isSafeInteger(s.worldLayout.legacyRadius)&&s.worldLayout.legacyRadius>=0&&Number.isSafeInteger(s.worldLayout.frozenRadius)&&s.worldLayout.frozenRadius>=0)return s.worldLayout;
    const previous=[1,2].includes(s.worldLayout?.version)?s.worldLayout:null;
    // Preserve all referenced old region IDs, not only the visible map.
    let fixed=Math.max(0,previous?.legacyRadius||0,previous?.frozenRadius||0);
    const include=(id)=>{if(typeof id!=="string")return;const m=/^(?:town:|dungeon:|boss:)?(-?\d+),(-?\d+)(?::[01])?$/.exec(id);if(m)fixed=Math.max(fixed,Math.abs(Number(m[1])),Math.abs(Number(m[2])));};
    const coord=(q,r)=>{if(Number.isSafeInteger(q)&&Number.isSafeInteger(r))include(previous?legacyRegionId(q,r,s):key(Math.floor((q+6)/S),Math.floor((r+6)/S)));};
    for(const k of Object.keys(s.known||{})){if(s.known[k])coord(...parse(k));}
    coord(s.pos?.q,s.pos?.r);
    for(const map of [s.boards,s.bossKills,s.bossPatrols,s.conquered,s.legacyDungeons])for(const id of Object.keys(map||{}))include(id);
    for(const q of Object.values(s.quests||{})){include(q.region);include(q.town);}
    for(const id of [s.lastTown,s.run?.id,s.battle?.info?.id,s.battle?.info?.region,s.battleResult?.view?.region,s.battleResult?.view?.run?.id,...(s.idle?.queue||[])])include(id);
    s.worldLayout={version:3,legacyRadius:previous?previous.legacyRadius:fixed,frozenRadius:fixed,previousVersion:previous?.version||1,previousFrozenRadius:previous?.frozenRadius||0};return s.worldLayout;
  }
  function region(seed,id,s){
    const ck=seed+"|"+layoutKey(s)+"|"+id;if(regionCache.has(ck))return regionCache.get(ck);
    const [x,y]=parse(id),qBand=bandBounds(x,s,"q"),rBand=bandBounds(y,s,"r"),center={q:qBand.center,r:rBand.center},ring=dist({q:0,r:0},{q:x,r:y}),tier=ring+1,min=1+ring*4,max=min+3;
    const g=geometry(x,y,s),{bounds}=g,grown=!!g.cells;
    const patrolRadius=grown?Math.max(...g.cells.map(p=>dist(center,p))):Math.max(5,Math.floor((Math.max(bounds.width,bounds.height)-1)/2)-1);
    const biome=ring===0?C.biomes[0]:pick(C.biomes,seed,id,"biome");
    const spanQ=(qBand.width-5)/2,spanR=(rBand.width-5)/2;
    const shift=(tag)=>{
      if(grown)return {...pick(g.interior,seed,id,tag,"territory-poi")};
      const pos={q:center.q+(hash(seed,id,tag,"q")%(2*spanQ+1))-spanQ,r:center.r+(hash(seed,id,tag,"r")%(2*spanR+1))-spanR};
      if(regionId(pos.q,pos.r,s)===id)return pos;
      const row=geometry(x,y,s).rows[pos.r-rBand.min];return {q:Math.max(row.min+1,Math.min(row.max-1,pos.q)),r:pos.r};
    };
    const townPos=ring===0?{q:0,r:0}:shift("town"),dunPos=ring===0?{q:3,r:0}:shift("dungeon");
    if(key(townPos.q,townPos.r)===key(dunPos.q,dunPos.r)){if(grown)Object.assign(dunPos,pick(g.interior.filter(p=>key(p.q,p.r)!==key(townPos.q,townPos.r)),seed,id,"dungeon-distinct"));else dunPos.q+=regionId(dunPos.q+1,dunPos.r,s)===id?1:-1;}
    const town={kind:"town",id:"town:"+id,...townPos,region:id,tier,name:ring===0?"Alderwatch":pick(biome.towns,seed,id,"town-name")+" "+(ring>1?roman(ring):"")};
    const dungeons=[];
    for(let i=0;i<2;i++){
      let pos=i===0?{...dunPos}:shift("dungeon2");
      while([town,...dungeons].some(p=>p.q===pos.q&&p.r===pos.r)||(ring===0&&i>0&&[[1,0],[2,0],[0,1],[-1,1],[0,-1],[-1,0]].some(([q,r])=>q===pos.q&&r===pos.r))){if(grown){const used=new Set([town,...dungeons].map(p=>key(p.q,p.r)));pos={...pick(g.interior.filter(p=>!used.has(key(p.q,p.r))),seed,id,i,"distinct-poi")};}else{const row=g.rows[pos.r-rBand.min];pos.q=pos.q>=row.max-1?row.min+1:pos.q+1;}}
      const difficulty=ring===0&&i===0?0:hash(seed,id,i,"difficulty")%3;
      const floors=ring===0&&i===0?2:2+hash(seed,id,i,"length")%5;
      dungeons.push({kind:"dungeon",id:"dungeon:"+id+":"+i,...pos,region:id,name:ring===0&&i===0?"Rootvault":pick(biome.dungeons,seed,id,i,"name")+" · "+(i+1),level:ring===0&&i===0?2:min+hash(seed,id,i,"level")%4,difficulty,floors,tier});
    }
    const out={id,center,bounds,patrolRadius,ring,tier,min,max,biome,town,dungeons,name:biome.name+" "+(ring===0?"Reach":roman(ring)+" · "+id)};regionCache.set(ck,out);if(regionCache.size>768)regionCache.delete(regionCache.keys().next().value);return out;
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
    const reg=region(seed,regionId(q,r,s),s),poi=[reg.town,...reg.dungeons.filter((d,i)=>i===0||s?.legacyDungeons?.[d.id]||(reg.ring>0&&roll(seed,reg.id,"second-dungeon")<.12))].find(p=>p.q===q&&p.r===r)||null;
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
    const [x,y]=parse(reg.id),cells=isGrowth(s)&&!protectedRegion(x,y,s)?regionCells(s.seed,reg.id,s):range(reg.center,reg.patrolRadius);
    return cells.filter(p=>regionId(p.q,p.r,s)===reg.id&&(reg.ring>0||dist(reg.center,p)>=4)&&!at(s.seed,p.q,p.r,s).poi);
  }
  function bossStep(s,reg,state,n,reserved=[]){
    const here={q:state.q,r:state.r},blocked=p=>reserved.some(x=>x.q===p.q&&x.r===p.r);
    if(roll(s.seed,reg.id,n,"boss-move")>=.30)return {...here,moves:n};
    const options=dirs.map(([dq,dr])=>({q:here.q+dq,r:here.r+dr})).filter(p=>regionId(p.q,p.r,s)===reg.id&&dist(reg.center,p)<=reg.patrolRadius&&(reg.ring>0||dist(reg.center,p)>=4)&&!at(s.seed,p.q,p.r,s).poi&&!blocked(p));
    return {...(options.length?pick(options,s.seed,reg.id,n,"boss-direction"):here),moves:n};
  }
  function boss(s,id){
    if(s.bossKills[id])return null;
    const reg=region(s.seed,id,s),legacy=reg.dungeons.map(d=>s.legacyDungeons?.[d.id]?"1":"0").join(""),saved=s.bossPatrols?.[id];
    const anchor=saved&&Number.isInteger(saved.moves)&&saved.moves<=s.moves&&Number.isInteger(saved.q)&&Number.isInteger(saved.r)&&regionId(saved.q,saved.r,s)===id?saved:null;
    const cacheKey=layoutKey(s)+"|"+id+"|"+legacy+"|"+(anchor?anchor.q+","+anchor.r+"@"+anchor.moves:"origin");
    let state=bossCache.get(cacheKey);
    if(!state||state.moves>s.moves){const pos=anchor||pick(bossCells(s,reg),s.seed,id,"boss-start");state={q:pos.q,r:pos.r,moves:anchor?.moves||0};}
    for(let n=state.moves+1;n<=s.moves;n++)state=bossStep(s,reg,state,n);
    bossCache.set(cacheKey,state);if(bossCache.size>256)bossCache.delete(bossCache.keys().next().value);
    return {kind:"boss",id:"boss:"+id,region:id,q:state.q,r:state.r,name:reg.biome.boss,level:reg.max+1};
  }
  function advanceBosses(s,from,to){
    s.bossPatrols||={};const next=s.moves+1;
    for(const id of new Set([regionId(from.q,from.r,s),regionId(to.q,to.r,s)])){
      const old=boss(s,id);if(!old)continue;
      // A deliberate move onto a displayed boss starts combat. Otherwise it
      // may patrol, but cannot enter either reserved party tile this step.
      s.bossPatrols[id]=old.q===to.q&&old.r===to.r?{q:old.q,r:old.r,moves:next}:bossStep(s,region(s.seed,id,s),old,next,[from,to]);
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
    const reg=region(s.seed,tile.region,s),training=reg.ring===0&&[[1,0],[2,0],[0,1],[-1,1]].some(([x,y])=>q===x&&r===y),supplies=reg.ring===0&&[[0,-1],[-1,0]].some(([x,y])=>q===x&&r===y);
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
  function dungeon(seed,id,s){const m=/^dungeon:(-?\d+,-?\d+):([01])$/.exec(id);return m?region(seed,m[1],s).dungeons[Number(m[2])]:null;}
  function town(seed,id,s){const m=/^town:(-?\d+,-?\d+)$/.exec(id);return m?region(seed,m[1],s).town:null;}
  L.world={S,dirs,key,parse,dist,hash,roll,pick,regionId,region,regionCells,bandBounds,bandWidth,migrateLayout,at,range,vision,reveal,boss,advanceBosses,activity,view,dungeon,town,clock,clockRules,dawn,stepsToDawn,activityEpoch};
})(globalThis.Lucky ||= {});
