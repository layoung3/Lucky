"use strict";
// Optional dev-only browser QA. Install: npm install --no-save --package-lock=false playwright@1.66.1
// Then: npx playwright install chromium && npm run test:browser
const {chromium}=require("playwright"),assert=require("node:assert/strict"),{spawn}=require("node:child_process"),fs=require("node:fs"),path=require("node:path");
require("../src/content.js");require("../src/world.js");require("../src/combat.js");require("../src/engine.js");
const {game:G,content:C,world:W,combat:B}=globalThis.Lucky,port=Number(process.env.QA_PORT||4183),origin="http://127.0.0.1:"+port,key="lucky-hex-adventure-v3";
const sizes=[[1920,1080],[1280,720],[1024,600],[768,1024],[640,360],[390,844],[320,640]];
function fixture(){
 const s=G.fresh(12,Date.now());G.chooseStarter(s,"duelist-ember");s.resources.dust=1000;s.resources.gold=2000;s.resources.wood=100;s.resources.ore=100;s.resources.fate=10;s.resources.xpBank=400;
 for(const [i,id] of ["scout-verdant","artillery-ember"].entries()){assert.ok(G.attune(s,id));assert.ok(G.assign(s,id,i+1));}
 for(const id of s.party){s.heroes[id].level=12;s.heroes[id].hp=B.stats(s,id).hp;}
 s.heroes[s.party[0]].echoes=2;assert.ok(G.awaken(s,s.party[0]));G.craft(s,"blade",1);G.craft(s,"mail",1);s.conquered["dungeon:0,0:0"]=1;for(const pos of [{q:24,r:0},{q:36,r:14},{q:38,r:28},{q:25,r:32}]){s.pos=pos;W.reveal(s);}s.pos={q:0,r:0};W.reveal(s);return s;
}
const tab=(p,id)=>p.locator('[data-tab="'+id+'"]').click();
const action=(p,id,value)=>p.locator('[data-act="'+id+'"]'+(value?'[data-value="'+value+'"]':"")).first().click();
async function waitServer(){for(let i=0;i<80;i++){try{if((await fetch(origin)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error("Local server not ready");}
async function open(browser,w,h,s){
 const context=await browser.newContext({viewport:{width:w,height:h},reducedMotion:"reduce",deviceScaleFactor:1});
 if(s)await context.addInitScript(({key,save})=>localStorage.setItem(key,save),{key,save:G.serialize(s)});
 const p=await context.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.url().startsWith(origin)&&r.status()>=400&& !r.url().endsWith("/favicon.ico"))errors.push(r.status()+" "+r.url());});
 await p.goto(origin,{waitUntil:"networkidle"});return {p,context,errors};
}
async function inspect(p,errors,label,width){
 await p.locator("#page").waitFor({state:"visible"});
 const layout=await p.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.getAttribute("src")),outside:[...document.querySelectorAll("main *")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+4&&!e.closest(".initiative-track,.crew-roster")}).slice(0,8).map(e=>e.className?.baseVal||String(e.className))}));
 assert.ok(layout.width<=width+2,label+" horizontal overflow "+JSON.stringify(layout));
 assert.deepEqual(layout.broken,[],label+" broken images");assert.deepEqual(errors,[],label+" browser errors");
 console.log("PASS "+label+" · "+layout.width+"px");
}
async function screenshot(p,dir,name){if(!dir)return;await p.screenshot({path:path.join(dir,name+".png"),fullPage:false,animations:"disabled"});}
async function run(){
 const server=spawn(process.execPath,["server.js"],{cwd:path.join(__dirname,".."),env:{...process.env,PORT:String(port)},stdio:["ignore","ignore","inherit"]});
 let browser;
 try{await waitServer();browser=await chromium.launch({headless:true});const dir=process.env.QA_SCREENSHOTS;if(dir)fs.mkdirSync(dir,{recursive:true});
 for(const [w,h] of sizes){const label=w+"x"+h,base=fixture();
  let {p,context,errors}=await open(browser,w,h,null);await inspect(p,errors,label+" starter",w);await context.close();
  ({p,context,errors}=await open(browser,w,h,base));
  await inspect(p,errors,label+" map",w);await action(p,"fit-atlas");await inspect(p,errors,label+" atlas",w);await action(p,"local-map");
  await p.locator(".supply-drawer summary").click();await inspect(p,errors,label+" supplies",w);await p.locator(".supply-drawer summary").click();
  await screenshot(p,dir,label+"-map");
  await tab(p,"town");for(const id of ["guild","inn","forge","trade"]){await action(p,"town-service",id);await inspect(p,errors,label+" town "+id,w);}await screenshot(p,dir,label+"-town");
  await tab(p,"crew");for(const id of ["combat","training","awakening","equipment"]){await action(p,"crew-section",id);await inspect(p,errors,label+" crew "+id,w);}await action(p,"crew-section","combat");await screenshot(p,dir,label+"-crew");
  for(const id of ["summon","journal","settings"]){await tab(p,id);await inspect(p,errors,label+" "+id,w);}
  await tab(p,"idle");await inspect(p,errors,label+" idle standby",w);assert.ok(await p.locator(".idle-party .battle-figure-art").count(),label+" idle figure missing");await action(p,"start-idle");await action(p,"compact");await inspect(p,errors,label+" idle compact",w);await screenshot(p,dir,label+"-idle");await context.close();
  const battle=fixture();G.startWorldBattle(battle,{kind:"enemy",id:"browser-fixture",region:"0,0",level:1,count:3});battle.battle.foes.forEach(e=>{e.hp=1;});
  ({p,context,errors}=await open(browser,w,h,battle));await inspect(p,errors,label+" combat",w);assert.ok(await p.locator(".full-figure-stage .battle-figure-art").count(),label+" combat figure missing");await screenshot(p,dir,label+"-combat");
  await p.locator('[data-act="fight"][data-kind="normal"]').click();await p.locator('[data-act="target"]:enabled').first().click();
  for(let i=0;i<14&&!(await p.locator(".result-panel").count());i++){
   const skip=p.locator('[data-act="skip-animation"]:enabled');if(await skip.count())await skip.click();
   else {const auto=p.locator('[data-act="auto-turn"]:enabled');if(await auto.count())await auto.click();else await p.waitForTimeout(120);}
  }
  await p.locator(".result-panel").waitFor({state:"visible",timeout:10000});await p.locator(".final-battlefield summary").click();assert.ok(await p.locator(".final-battlefield .battle-figure-art").count(),label+" final field figure missing");await inspect(p,errors,label+" victory",w);await screenshot(p,dir,label+"-victory");await action(p,"continue-battle");await inspect(p,errors,label+" after victory",w);await context.close();
  const camp=fixture();camp.run={id:"dungeon:0,0:0",floor:1,phase:"camp"};camp.pos={q:3,r:0};
  ({p,context,errors}=await open(browser,w,h,camp));await inspect(p,errors,label+" dungeon rest",w);await context.close();
 }
 console.log("Responsive browser QA complete for "+sizes.length+" viewport sizes.");
 }finally{if(browser)await browser.close();server.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
