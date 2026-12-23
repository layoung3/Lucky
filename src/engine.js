(function installGame(L){
  const C=L.content,W=L.world,B=L.combat,H=C.H,R=C.R;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),nat=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
  const rec=(id)=>({id,level:1,xp:0,rank:0,echoes:0,focuses:[],loadout:[0,1],hp:H[id].hp,gear:{weapon:null,armor:null,charm:null}});
  function fresh(seed=(Math.random()*4294967296)>>>0,now=Date.now()){
    const s={version:C.saveVersion,seed:seed>>>0,pos:{q:0,r:0},lastTown:"town:0,0",moves:0,worldRevision:C.worldRevision,worldLayout:{version:3,legacyRadius:0,frozenRadius:0,previousVersion:1,previousFrozenRadius:0},known:{},spent:{},trainingDone:{},legacyDungeons:{},boards:{},bossPatrols:{},bossKills:{},conquered:{},resources:{gold:90,fate:0,dust:0,xpBank:0,wood:5,ore:5,ember:0,crystal:0},items:{...Object.fromEntries(Object.keys(C.items).map(k=>[k,0])),tonic:3,salve:1},heroes:{},party:[],starter:null,tutorial:{wins:0,joined:0},trailCarry:{},gear:[],nextGear:1,recipes:[...C.starterRecipes],pity:0,draws:0,quests:{},claimed:{},battle:null,battleResult:null,run:null,notice:"Welcome to Alderwatch. Choose your first companion.",log:[],idle:{active:false,queue:[],index:0,elapsed:0,clock:now,clears:0,ledger:{},earned:{},party:[]}};
    s.party.forEach(id=>s.heroes[id].hp=B.stats(s,id).hp);revealWorld(s);return s;
  }
  function revealWorld(s){for(const t of W.reveal(s))ensureBoard(s,t);}
  function chooseStarter(s,id){if(s.starter||s.party.length||!C.starters.includes(id)||s.pos.q!==0||s.pos.r!==0)return false;s.starter=id;s.heroes[id]=rec(id);s.party=[id];s.heroes[id].hp=B.stats(s,id).hp;revealWorld(s);tell(s,H[id].name+" joins your party. Accept the two starter quests. Practice east of town and gather west of town; turn them in for your first two Fate.");return true;}
  function tell(s,msg){s.notice=msg;s.log.unshift(msg);if(s.log.length>30)s.log.length=30;}
  function add(s,rewards){for(const [k,v] of Object.entries(rewards))s.resources[k]=(s.resources[k]||0)+v;}
  function canPay(s,cost){return Object.entries(cost).every(([k,v])=>(s.resources[k]||0)>=v);}
  function pay(s,cost){if(!canPay(s,cost))return false;for(const [k,v] of Object.entries(cost))s.resources[k]-=v;return true;}
  const nextXP=u=>35+u.level*25+Math.max(0,u.level-4)**2*5;
  function xpScale(heroLevel,sourceLevel){
    if(!Number.isFinite(sourceLevel))return 1;
    const gap=heroLevel-sourceLevel;
    return gap<=1?1:gap===2?.55:gap===3?.25:gap===4?.10:0;
  }
  function xp(s,ids,amount,sourceLevel){
    const received={};
    for(const id of ids){const u=s.heroes[id];if(!u)continue;const n=Math.floor(amount*xpScale(u.level,sourceLevel));received[id]=n;u.xp+=n;let count=0;
      while(u.xp>=nextXP(u)&&u.level<251){u.xp-=nextXP(u);const old=B.stats(s,id).hp;u.level++;if(u.hp>0)u.hp+=B.stats(s,id).hp-old;count++;for(const k of H[id].advancedSkills||[])if(k.unlock===u.level)tell(s,H[id].name+" unlocked "+k.name+". Equip it in Crew.");}
      if(count)tell(s,H[id].name+" reached level "+u.level+".");
    }
    return received;
  }
  function spendXP(s,id,amount){
    if(s.battle||s.run||!s.heroes[id]||s.heroes[id].level>=251||!Number.isSafeInteger(amount)||amount<=0||!canPay(s,{xpBank:amount}))return false;
    stopIdle(s);pay(s,{xpBank:amount});xp(s,[id],amount);tell(s,H[id].name+" received "+amount+" stored XP.");return true;
  }
  function townHere(s){if(s.battle||s.run)return null;const p=W.at(s.seed,s.pos.q,s.pos.r,s).poi;return p?.kind==="town"?p:null;}
  function dungeonHere(s){if(s.battle||s.run)return null;const p=W.at(s.seed,s.pos.q,s.pos.r,s).poi;return p?.kind==="dungeon"?p:null;}
  function stopIdle(s,now=Date.now()){if(s.idle.active)advanceIdle(s,now);s.idle.active=false;}
  function move(s,q,r){
    if(!s.starter||s.battle||s.run||!Number.isInteger(q)||!Number.isInteger(r)||W.dist(s.pos,{q,r})!==1)return false;
    stopIdle(s);s.battleResult=null;W.advanceBosses(s,s.pos,{q,r});s.pos={q,r};s.moves++;refreshBoards(s);
    for(const id of s.party){const u=s.heroes[id];if(u.hp<=0)continue;const max=B.stats(s,id).hp;if(u.hp>=max){s.trailCarry[id]=0;continue;}const amount=(s.trailCarry[id]||0)+max*(C.trailHeal+(H[id].trait==="trailHeal"?C.trailHeal:0));const n=Math.floor(amount);s.trailCarry[id]=amount-n;u.hp=Math.min(max,u.hp+n);if(u.hp===max)s.trailCarry[id]=0;}
    revealWorld(s);
    const t=W.at(s.seed,q,r,s),reg=W.region(s.seed,t.region,s),a=W.activity(s,q,r);
    // A spent tile stays depleted until its own refresh, not a global clock tick.
    if(s.moves%12===0){for(const k of Object.keys(s.spent)){const [tile,stamp]=k.split("@"),[x,y]=W.parse(tile);if(stamp!=="tutorial"&&Number(stamp)!==W.activityEpoch(s.seed,x,y,s.moves))delete s.spent[k];}}
    if(t.poi?.kind==="town"){s.lastTown=t.poi.id;ensureBoard(s,t.poi);tell(s,"Arrived at "+t.poi.name+".");return true;}
    if(t.poi?.kind==="dungeon"){tell(s,"Discovered "+t.poi.name+". Enter when prepared.");return true;}
    if(a?.kind==="gather"){s.spent[a.id]=true;if(a.training)s.trainingDone[t.key]=true;const n=a.amount||2+W.hash(s.seed,a.id,"amount")%3;const mat=a.material||reg.biome.material;add(s,{[mat]:n,gold:reg.tier*2});track(s,t.region,"gather",n);tell(s,"Gathered "+n+" "+C.resources[mat]+".");}
    else if(a?.kind==="enemy"||a?.kind==="boss"){startWorldBattle(s,a);}
    else tell(s,"Exploring "+reg.name+".");
    return true;
  }
  function startWorldBattle(s,a){
    const reg=W.region(s.seed,a.region,s),boss=a.kind==="boss",level=a.level,clock=W.clock(s);
    s.battleResult=null;
    const count=boss?1:a.count||1,factor=(boss?1.32:a.training?.72:reg.ring===0?.95:1.02)*clock.factor;
    s.battle=B.make(s,boss?"boss":"world",{...a,clock},Array.from({length:count},(_,i)=>B.enemy(s.seed,reg.biome,level,a.id+":"+i,factor,boss)));
    B.settle(s);
  }
  function floorEnemies(s,d,floor){
    const reg=W.region(s.seed,d.region,s),diff=C.difficulties[d.difficulty],factor=diff.factor*(1+(floor-1)*.055),final=floor===d.floors;
    const tutorial=d.region==="0,0"&&d.id.endsWith(":0"),count=tutorial?(final?2:1):final||d.difficulty===2?3:2;
    return Array.from({length:count},(_,i)=>{const e=B.enemy(s.seed,reg.biome,d.level,d.id+":"+floor+":"+i,factor*(i===0&&final?1.08:.88)*(tutorial?(final&&i===0?.66:.76):1),final&&i===0);if(final&&i===0)e.name=d.name+" Guardian";return e;});
  }
  function startDungeon(s){
    const d=dungeonHere(s);if(!d||!B.living(s).length)return false;stopIdle(s);
    s.battleResult=null;s.run={id:d.id,floor:1,phase:"combat"};s.battle=B.make(s,"dungeon",{id:d.id,floor:1},floorEnemies(s,d,1));B.settle(s);tell(s,"Entered "+d.name+". Complete all "+d.floors+" floors in one expedition.");return true;
  }
  function nextFloor(s){
    if(s.battle||!s.run||s.run.phase!=="camp")return false;
    const d=W.dungeon(s.seed,s.run.id,s);if(s.run.floor>=d.floors)return false;s.battleResult=null;s.run.floor++;s.run.phase="combat";
    s.battle=B.make(s,"dungeon",{id:d.id,floor:s.run.floor},floorEnemies(s,d,s.run.floor));B.settle(s);return true;
  }
  function retreat(s){
    if(s.run){s.run=null;s.battle=null;tell(s,"Dungeon abandoned. Its next attempt starts at floor 1; unbanked rewards are lost.");return true;}
    if(s.battle){s.battle=null;tell(s,"Retreated. The encounter remains until the world changes.");return true;}return false;
  }
  function rescue(s){
    const t=W.town(s.seed,s.lastTown,s)||W.town(s.seed,"town:0,0",s);s.pos={q:t.q,r:t.r};s.run=null;s.battle=null;
    for(const id of s.party){const u=s.heroes[id];u.hp=Math.max(u.hp,Math.ceil(B.stats(s,id).hp*.2));}revealWorld(s);tell(s,"Party defeated. Rescued at "+t.name+" with 20% minimum health. Dungeon progress lost.");
  }
  function worldReward(s,a,boss=false){
    const reg=W.region(s.seed,a.region,s),lv=a.level;
    const pack=boss?1:a.count||1;return {gold:Math.round(((boss?55:12)+lv*(boss?18:5))*(1+(pack-1)*.5)),[reg.biome.material]:boss?10+lv:2+Math.floor(lv/3)+(pack-1),xp:Math.round(((boss?70:15)+lv*(boss?20:7))*(1+(pack-1)*.55))};
  }
  function dungeonReward(s,d){
    const reg=W.region(s.seed,d.region,s),f=C.difficulties[d.difficulty].factor,n=d.floors,lv=d.level;
    return {gold:Math.round((35+lv*12)*n*f),fate:!s.conquered[d.id]?2+d.difficulty:d.difficulty>0&&Math.max(...s.party.map(id=>s.heroes[id].level))<=d.level+2?1:0,[reg.biome.material]:Math.round((3+lv*.5)*n*f),xp:Math.round((22+lv*10)*n*f)};
  }
  function award(s,reward,ids=s.party,sourceLevel){const {xp:amount=0,...items}=reward;add(s,items);return xp(s,ids,amount,sourceLevel);}
  function unlock(s,kind,regionId,difficulty=0){
    const reg=W.region(s.seed,regionId,s),available=C.recipes.filter(r=>!s.recipes.includes(r.id)&&r.tier<=Math.min(4,reg.tier+1+(kind==="boss"||difficulty===2?1:0)));
    if(available.length){const r=available[W.hash(s.seed,regionId,kind,difficulty,s.recipes.length)%available.length];s.recipes.push(r.id);tell(s,"Recipe learned: "+r.name+".");return r.id;}return null;
  }
  function dropGear(s,level,regionId,source,force=false){
    if(!force&&W.roll(s.seed,source,s.moves,"drop")>.26)return null;
    const pool=C.recipes.filter(r=>r.kind==="gear"&&r.tier<=Math.min(4,W.region(s.seed,regionId,s).tier+1));
    const r=W.pick(pool,s.seed,source,"gear"),quality=force?1.25:1+(.25*(W.hash(s.seed,source,"quality")%3)),tier=Math.max(r.tier,Math.ceil(level/4));
    return makeGear(s,r,tier,quality);
  }
  function makeGear(s,r,tier,quality){
    const g={id:"g"+s.nextGear++,recipe:r.id,name:r.name,slot:r.slot,tier,quality,stats:{}};
    for(const [k,v] of Object.entries(r.stats)){g.stats[k]=k==="pierce"?Math.min(.5,v*quality):k==="sp"?v:Math.round(v*(1+(tier-r.tier)*.45)*quality);}
    s.gear.push(g);return g;
  }
  function finishBattle(s,won){
    const b=s.battle;if(!b)return;
    const finalView=B.snapshot(s,b),before={resources:{...s.resources},heroes:Object.fromEntries(s.party.map(id=>[id,{level:s.heroes[id].level,xp:s.heroes[id].xp}])),gear:new Set(s.gear.map(x=>x.id)),recipes:new Set(s.recipes)};
    const dungeon=b.kind==="dungeon"?W.dungeon(s.seed,s.run.id,s):null,floor=s.run?.floor||0;
    const summary={outcome:won?"victory":"defeat",kind:b.kind,encounter:dungeon?dungeon.name:b.foes.map(e=>e.name).join(" · "),floor,floors:dungeon?.floors||0,defeated:b.foes.filter(e=>e.hp<=0).map(e=>e.name),clock:b.info.clock||null,view:finalView,resources:{},xp:[],gear:[],recipes:[],firstConquest:false,banked:false,message:""};
    B.emit(s,"end",{label:won?"Encounter cleared":"Party defeated",won});
    s.battle=null;
    let experience={};
    if(!won){rescue(s);}
    else if(dungeon){
      if(floor<dungeon.floors){
        s.run.phase="camp";summary.outcome="floor";
        tell(s,"Floor "+floor+" cleared. Use supplies before continuing. Rewards are banked only on a full clear.");
      }else{
        const first=!s.conquered[dungeon.id],rewards=dungeonReward(s,dungeon);s.conquered[dungeon.id]=(s.conquered[dungeon.id]||0)+1;s.run=null;
        experience=award(s,rewards,s.party,dungeon.level);
        track(s,dungeon.region,"delve",1);if(first){add(s,{dust:5});unlock(s,"dungeon",dungeon.region,dungeon.difficulty);}
        const g=dropGear(s,dungeon.level,dungeon.region,dungeon.id+":"+s.conquered[dungeon.id],true);
        summary.firstConquest=first;summary.banked=true;
        tell(s,"Conquered "+dungeon.name+"! "+(first?"Unlocked for idle expeditions. ":"")+"Loot: "+g.name+".");
      }
    }else{
      const a=b.info,boss=b.kind==="boss";if(boss)s.bossKills[a.region]=true;else {s.spent[a.id]=true;if(a.training)s.trainingDone[a.id.split("@")[0]]=true;}
      const rewards=worldReward(s,a,boss);experience=award(s,rewards,s.party,a.level);
      track(s,a.region,boss?"boss":"hunt",1);if(!boss&&a.region==="0,0")s.tutorial.wins++;
      const g=dropGear(s,a.level,a.region,a.id,boss);if(boss)unlock(s,"boss",a.region);
      summary.banked=true;
      tell(s,(boss?"World boss defeated!":"Encounter won.")+(g?" · Loot: "+g.name:""));
    }
    for(const [k,n] of Object.entries(s.resources)){const delta=n-(before.resources[k]||0);if(delta>0)summary.resources[k]=delta;}
    summary.xp=Object.keys(experience).length?s.party.map(id=>({id,amount:experience[id]||0,beforeLevel:before.heroes[id].level,afterLevel:s.heroes[id].level,beforeXp:before.heroes[id].xp,afterXp:s.heroes[id].xp,nextXp:nextXP(s.heroes[id])})):[];
    summary.gear=s.gear.filter(g=>!before.gear.has(g.id)).map(g=>({...g,stats:{...g.stats}}));
    summary.recipes=s.recipes.filter(id=>!before.recipes.has(id)).map(id=>({id,name:R[id].name}));
    summary.message=s.notice;
    s.battleResult=summary;
  }
  function acknowledgeBattleResult(s){if(!s.battleResult)return false;s.battleResult=null;return true;}
  function healCost(s){return Math.ceil(s.party.reduce((n,id)=>n+Math.max(0,B.stats(s,id).hp-s.heroes[id].hp),0)*.07);}
  function healTown(s){if(!townHere(s)||!pay(s,{gold:healCost(s)}))return false;stopIdle(s);s.party.forEach(id=>s.heroes[id].hp=B.stats(s,id).hp);revealWorld(s);tell(s,"The inn restores your entire active party.");return true;}
  function useItem(s,item,id){
    const spec=C.consumables[item];if(s.battle||!spec||!s.items[item]||!s.party.includes(id))return false;
    const targets=spec.all?s.party:[id],eligible=targets.filter(x=>s.heroes[x].hp<B.stats(s,x).hp&&(s.heroes[x].hp>0||spec.revive));
    if(!eligible.length)return false;stopIdle(s);s.items[item]--;
    for(const x of eligible)B.heal(s,x,s.heroes[x].hp<=0?spec.revive:spec.heal,!!spec.revive);
    revealWorld(s);tell(s,"Used "+C.items[item]+".");return true;
  }
  function assign(s,id,slot){
    if(!townHere(s)||!s.heroes[id]||!Number.isInteger(slot)||slot<0||slot>=3||slot>s.party.length)return false;stopIdle(s);
    const old=s.party.indexOf(id);if(old>=0){if(slot===s.party.length)return false;[s.party[old],s.party[slot]]=[s.party[slot],s.party[old]];}else if(slot===s.party.length)s.party.push(id);else s.party[slot]=id;
    for(const x of s.party)s.heroes[x].hp=Math.min(s.heroes[x].hp,B.stats(s,x).hp);
    if(!B.living(s).length){s.heroes[s.party[0]].hp=1;}s.tutorial.joined=Math.max(s.tutorial.joined,s.party.length-1);revealWorld(s);return true;
  }
  function craft(s,id,tier){
    const town=townHere(s),r=R[id];if(!town||!r||!s.recipes.includes(id)||!Number.isInteger(tier)||tier<r.tier||tier>town.tier||(r.kind==="item"&&tier!==r.tier))return false;
    const cost=craftCost(r,tier);if(!pay(s,cost))return false;stopIdle(s);
    if(r.kind==="item")s.items[r.item]=(s.items[r.item]||0)+1;else makeGear(s,r,tier,[1,1,1.25,1.5][W.hash(s.seed,s.nextGear,id,"craft")%4]);tell(s,"Crafted "+r.name+".");return true;
  }
  function craftCost(r,tier){return Object.fromEntries(Object.entries(r.cost).map(([k,v])=>[k,Math.ceil(v*(1+(tier-r.tier)*.65))]));}
  function equip(s,id,gid,slot){
    if(s.battle||s.run||!s.heroes[id]||!C.slots.includes(slot))return false;
    const g=gid?s.gear.find(x=>x.id===gid):null;if(gid&&(!g||g.slot!==slot))return false;stopIdle(s);
    if(g)for(const u of Object.values(s.heroes))for(const k of C.slots)if(u.gear[k]===gid)u.gear[k]=null;
    s.heroes[id].gear[slot]=gid||null;for(const u of Object.values(s.heroes))u.hp=Math.min(u.hp,B.stats(s,u.id).hp);return true;
  }
  function sell(s,material){if(!townHere(s)||!C.materials.includes(material)||!pay(s,{[material]:1}))return false;stopIdle(s);add(s,{gold:3});return true;}
  function salvage(s,gid){if(!townHere(s))return false;const i=s.gear.findIndex(g=>g.id===gid);if(i<0)return false;stopIdle(s);const g=s.gear[i],r=R[g.recipe];for(const u of Object.values(s.heroes))for(const slot of C.slots)if(u.gear[slot]===gid)u.gear[slot]=null;const mats=Object.fromEntries(Object.entries(r.cost).filter(([k])=>k!=="gold").map(([k,v])=>[k,Math.max(1,Math.floor(v*g.tier*.35))]));add(s,mats);s.gear.splice(i,1);for(const u of Object.values(s.heroes))u.hp=Math.min(u.hp,B.stats(s,u.id).hp);tell(s,"Salvaged "+g.name+".");return true;}
  function summon(s,count=1,rng=Math.random){
    if(!s.starter||s.battle||s.run||![1,10].includes(count)||!pay(s,{fate:count}))return [];stopIdle(s);
    const out=[];for(let i=0;i<count;i++){const v=rng(),rarity=s.pity>=29||v<.08?5:v<.35?4:3,all=C.heroes.filter(h=>h.rarity===rarity),pool=s.draws<2?all.filter(h=>!s.heroes[h.id]):all,h=(pool.length?pool:all)[Math.min((pool.length?pool:all).length-1,Math.floor(rng()*(pool.length?pool:all).length))],duplicate=!!s.heroes[h.id];s.pity=rarity===5?0:s.pity+1;s.draws++;
      let echoEarned=0,dustEarned=0;if(duplicate){const u=s.heroes[h.id];if(u.rank+u.echoes<C.maxAwakening){u.echoes++;echoEarned=1;}dustEarned=rarity*(echoEarned?2:3);add(s,{dust:dustEarned});}else s.heroes[h.id]=rec(h.id);out.push({id:h.id,duplicate,echoEarned,dustEarned});}
    tell(s,"Summoned "+out.map(x=>H[x.id].name+(x.duplicate?" (echo)":"")).join(", ")+".");return out;
  }
  function attune(s,id){if(!s.starter||s.battle||s.run||!H[id]||s.heroes[id]||!pay(s,{dust:H[id].rarity*12}))return false;stopIdle(s);s.heroes[id]=rec(id);tell(s,"Recruited "+H[id].name+".");return true;}
  function equipSkill(s,id,slot,index){
    const u=s.heroes[id],h=H[id];if(!u||!h||s.battle||s.run||s.battleResult||![0,1].includes(slot)||!Number.isInteger(index))return false;
    const skill=B.allSkills(h)[index];if(!skill||u.level<skill.unlock)return false;
    const slots=B.normalizeLoadout(s,id),other=slots.indexOf(index);if(other===slot)return true;
    if(other>=0)slots[other]=slots[slot];slots[slot]=index;u.loadout=slots;
    stopIdle(s);tell(s,h.name+" equipped "+skill.name+" in slot "+(slot+1)+".");return true;
  }
  function adjustFocusHP(s,id,oldMax){
    const u=s.heroes[id],max=B.stats(s,id).hp;if(u.hp>0)u.hp=Math.max(1,Math.min(max,Math.floor(u.hp/Math.max(1,oldMax)*max)));
  }
  function awaken(s,id){
    const u=s.heroes[id];if(s.battle||s.run||s.battleResult||!u||u.rank>=C.maxAwakening||u.echoes<1)return false;
    stopIdle(s);const old=B.stats(s,id).hp;u.focuses=B.normalizeFocuses(s,id);u.echoes--;u.rank++;u.focuses.push("balanced");adjustFocusHP(s,id,old);tell(s,H[id].name+" awakened. Choose a focus in Crew.");return true;
  }
  function setFocus(s,id,index,value){
    const u=s.heroes[id];if(!u||s.battle||s.run||s.battleResult||!Number.isInteger(index)||index<0||index>=u.rank||!B.focusOptions(s,id).some(x=>x.id===value))return false;
    stopIdle(s);const old=B.stats(s,id).hp;u.focuses=B.normalizeFocuses(s,id);u.focuses[index]=value;adjustFocusHP(s,id,old);return true;
  }
  function makeQuest(s,town,kind,dawn,starter=false){
    const reg=W.region(s.seed,town.region,s),tier=reg.tier,target=kind==="hunt"?(starter?2:3+W.hash(s.seed,town.id,dawn,"hunt")%3):kind==="gather"?(starter?4:5+tier*2):1;
    const reward={gold:Math.round((20+target*8)*tier),fate:kind==="delve"?2:1,xpBank:Math.round((24+target*8)*tier)};
    return {id:town.id+":dawn:"+dawn+":"+kind,town:town.id,region:town.region,kind,target,progress:0,epoch:dawn,name:kind==="hunt"?(starter?"Training patrol":"Cull the "+reg.biome.name):kind==="gather"?(starter?"First provisions":"Provision the guild"):"Conquer a local dungeon",reward};
  }
  function activeQuests(s,townId){return Object.values(s.quests).filter(q=>q.town===townId);}
  function ensureBoard(s,town){
    const current=W.dawn(s);s.boards||={};
    if(!s.boards[town.id]){
      const active=activeQuests(s,town.id),kinds=["hunt","gather","delve"].filter(k=>!active.some(q=>q.kind===k));
      const starter=town.region==="0,0",room=Math.max(0,3-active.length);
      const rolled=W.roll(s.seed,town.id,current,"quest-dawn-v3")<C.questDawnChance;
      const initial=starter?kinds:rolled&&kinds.length?[W.pick(kinds,s.seed,town.id,current,"quest-kind")]:[];
      const offers=initial.slice(0,room).map(k=>makeQuest(s,town,k,current,starter));
      s.boards[town.id]={lastDawn:current,offers,lastOutcome:starter?"starter":room===0?"full":offers.length?"posted":"quiet"};
    }
    return s.boards[town.id];
  }
  function refreshBoards(s){
    const current=W.dawn(s);
    for(const [id,b] of Object.entries(s.boards)){
      const town=W.town(s.seed,id,s);if(!town)continue;
      for(let day=b.lastDawn+1;day<=current;day++){
        const active=activeQuests(s,id);b.lastDawn=day;
        if(b.offers.length+active.length>=3){b.lastDawn=current;b.lastOutcome="full";break;}
        if(W.roll(s.seed,id,day,"quest-dawn-v3")>=C.questDawnChance){b.lastOutcome="quiet";continue;}
        const kinds=["hunt","gather","delve"].filter(k=>![...active,...b.offers].some(q=>q.kind===k));
        if(kinds.length){b.offers.push(makeQuest(s,town,W.pick(kinds,s.seed,id,day,"quest-kind"),day));b.lastOutcome="posted";}
        else b.lastOutcome="full";
      }
    }
  }
  function boardStatus(s,town=townHere(s)){
    if(!town)return null;
    const b=ensureBoard(s,town);refreshBoards(s);
    return {lastDawn:b.lastDawn,outcome:b.lastOutcome||"existing",chance:C.questDawnChance,steps:W.stepsToDawn(s),available:b.offers.length,accepted:activeQuests(s,town.id).length};
  }
  function board(s){
    const town=townHere(s);if(!town)return [];
    const b=ensureBoard(s,town);refreshBoards(s);return b.offers.slice();
  }
  function accept(s,id){
    const q=board(s).find(x=>x.id===id);if(!q||s.quests[id]||s.claimed[id])return false;stopIdle(s);
    s.boards[q.town].offers=s.boards[q.town].offers.filter(x=>x.id!==id);s.quests[id]=q;tell(s,"Accepted: "+q.name+".");return true;
  }
  function track(s,region,kind,n){for(const q of Object.values(s.quests))if(q.region===region&&q.kind===kind)q.progress=Math.min(q.target,q.progress+n);}
  function claim(s,id){const q=s.quests[id],t=townHere(s);if(!q||!t||q.town!==t.id||q.progress<q.target)return false;stopIdle(s);add(s,q.reward);s.claimed[id]=true;delete s.quests[id];tell(s,"Quest completed: "+q.name+". +"+q.reward.xpBank+" stored XP.");return true;}
  function abandon(s,id){if(!s.quests[id])return false;delete s.quests[id];return true;}
  function startIdle(s,ids,now=Date.now()){
    if(s.battle||s.run||!Array.isArray(ids))return false;
    const queue=[...new Set(ids)].filter(id=>s.conquered[id]&&W.dungeon(s.seed,id,s));if(!queue.length)return false;
    stopIdle(s,now);const same=JSON.stringify(queue)===JSON.stringify(s.idle.queue)&&JSON.stringify(s.party)===JSON.stringify(s.idle.party);
    Object.assign(s.idle,{active:true,queue,index:same?s.idle.index:0,elapsed:same?s.idle.elapsed:0,clock:now,party:[...s.party]});return true;
  }
  function idleAward(s,d,count){
    const i=s.idle,raw=dungeonReward(s,d);for(const [k,n] of Object.entries(raw)){
      if(k==="fate")continue;const amount=(i.ledger[k]||0)+n*C.idleRate*count,whole=Math.floor(amount+1e-9);i.ledger[k]=Math.max(0,amount-whole);
      if(!whole)continue;i.earned[k]=(i.earned[k]||0)+whole;if(k==="xp")xp(s,i.party,whole,d.level);else add(s,{[k]:whole});
    }i.clears+=count;
  }
  function advanceIdle(s,now=Date.now()){
    const i=s.idle,elapsed=Math.max(0,now-i.clock);i.clock=now;if(!i.active||!i.queue.length)return 0;
    const total=i.elapsed+elapsed,cycles=Math.floor(total/C.idleMs);i.elapsed=total%C.idleMs;if(!cycles)return 0;
    const n=i.queue.length,base=Math.floor(cycles/n),extra=cycles%n;
    for(let j=0;j<n;j++){const count=base+(j<extra?1:0);if(count){const d=W.dungeon(s.seed,i.queue[(i.index+j)%n],s);if(d&&s.conquered[d.id])idleAward(s,d,count);}}
    i.index=(i.index+cycles)%n;return cycles;
  }
  function serialize(s){return JSON.stringify(s);}
  function deserialize(raw,now=Date.now()){
    const s=typeof raw==="string"?JSON.parse(raw):raw;if(!s||s.version!==C.saveVersion||!Number.isInteger(s.seed)||!Number.isInteger(s.pos?.q)||!Number.isInteger(s.pos?.r)||!Array.isArray(s.party)||s.party.length>3||new Set(s.party).size!==s.party.length||(!s.starter&&s.party.length!==0)||(s.starter&&(!C.starters.includes(s.starter)||s.party.length<1||!s.heroes?.[s.starter]))||!s.party.every(id=>H[id]&&s.heroes?.[id])||!s.resources||!s.items||!Array.isArray(s.gear)||!Array.isArray(s.recipes)||!s.idle||!s.known||!s.spent||!s.conquered||!s.bossKills||!s.quests||!s.claimed)throw Error("Invalid or incompatible save.");
    W.migrateLayout(s);s.tutorial=s.tutorial||{wins:0,joined:0};s.trailCarry=s.trailCarry||{};s.battleResult=s.battleResult||null;
    if(s.worldRevision!==C.worldRevision){
      s.legacyDungeons={};for(const k of Object.keys(s.known)){const [q,r]=W.parse(k),reg=W.region(s.seed,W.regionId(q,r,s),s);for(const d of reg.dungeons)if(d.q===q&&d.r===r)s.legacyDungeons[d.id]=true;}
      for(const id of [...Object.keys(s.conquered),s.run?.id].filter(Boolean))s.legacyDungeons[id]=true;
      s.trainingDone={};for(const k of Object.keys(s.spent))if(k.includes("@")&&["1,0","2,0","0,1","-1,1"].includes(k.split("@")[0]))s.trainingDone[k.split("@")[0]]=true;
      s.spent={};s.boards={};for(const q of Object.values(s.quests)){const {xp,...reward}=q.reward;q.reward={...reward,fate:q.kind==="delve"?2:1,xpBank:xp||reward.xpBank||0};}s.worldRevision=C.worldRevision;
    }
    s.boards=s.boards||{};s.bossPatrols=s.bossPatrols||{};s.trainingDone=s.trainingDone||{};s.legacyDungeons=s.legacyDungeons||{};s.recipes=[...new Set([...s.recipes,...C.starterRecipes])];
    for(const k of Object.keys(C.resources))s.resources[k]=nat(s.resources[k]);for(const k of Object.keys(C.items))s.items[k]=nat(s.items[k]);
    for(const [id,u] of Object.entries(s.heroes)){if(!H[id]||!u.gear||!Number.isFinite(u.hp)||!Number.isInteger(u.level)||u.level<1||u.level>251)throw Error("Invalid hero.");u.rank=clamp(nat(u.rank),0,C.maxAwakening);u.echoes=clamp(nat(u.echoes),0,C.maxAwakening-u.rank);u.focuses=B.normalizeFocuses(s,id);u.hp=clamp(u.hp,0,B.stats(s,id).hp);u.loadout=B.normalizeLoadout(s,id);}
    if(s.run&&!W.dungeon(s.seed,s.run.id,s))throw Error("Invalid dungeon.");if(s.battle&&(!Array.isArray(s.battle.foes)||!Array.isArray(s.battle.units)))throw Error("Invalid battle.");if(s.battle)B.restoreBattle(s);
    if(!Array.isArray(s.idle.queue)||!Array.isArray(s.idle.party))throw Error("Invalid idle queue.");
    s.idle.queue=s.idle.queue.filter(id=>s.conquered[id]&&W.dungeon(s.seed,id,s));if(!s.idle.queue.length||s.battle||s.run)s.idle.active=false;
    s.idle.index=nat(s.idle.index)%Math.max(1,s.idle.queue.length);s.idle.clock=Number.isFinite(s.idle.clock)?Math.min(now,s.idle.clock):now;s.idle.elapsed=clamp(nat(s.idle.elapsed),0,C.idleMs-1);advanceIdle(s,now);revealWorld(s);for(const id of new Set(Object.keys(s.known).filter(k=>s.known[k]).map(k=>{const [q,r]=W.parse(k);return W.regionId(q,r,s);}))) {const t=W.region(s.seed,id,s).town;if(s.known[W.key(t.q,t.r)])ensureBoard(s,t);}refreshBoards(s);return s;
  }
  L.game={fresh,chooseStarter,tell,add,canPay,pay,xp,xpScale,spendXP,nextXP,townHere,dungeonHere,move,startWorldBattle,startDungeon,nextFloor,retreat,rescue,finishBattle,acknowledgeBattleResult,worldReward,dungeonReward,healCost,healTown,useItem,assign,craft,craftCost,equip,sell,salvage,summon,attune,awaken,setFocus,equipSkill,board,boardStatus,refreshBoards,ensureBoard,accept,claim,abandon,track,startIdle,stopIdle,advanceIdle,serialize,deserialize};
})(globalThis.Lucky ||= {});
