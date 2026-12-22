(function installContent(L){
  const roster=(function roster(){
  const types=[
    ["Ember","#ef9075","#aa4945","#ffc176","Blazing Brand","burn",1.65,3,"Strike and burn for 3 turns."],
    ["Tide","#75bfe6","#486b9e","#8df4f6","Returning Tide","healAll",1.3,3,"Heal all living allies."],
    ["Verdant","#91d5a1","#497f68","#b5ea97","Thorn Covenant","poison",1.25,3,"Strike and poison for 4 turns."],
    ["Volt","#e9d385","#b79148","#fff0a1","Flash Circuit","haste",1.4,3,"Strike and hasten yourself for 3 rounds."],
    ["Frost","#a8dbe7","#b7cfe1","#8cd6ff","Winter Lock","slow",1.6,3,"Strike and slow the enemy for 3 rounds."],
    ["Iron","#c7c3bc","#67737e","#c8dded","Steel Vow","ward",1.7,3,"Shield all living allies."],
    ["Aether","#b5a1ef","#8071b8","#e3baff","Astral Relay","charge",1,3,"Grant other living allies 2 SP; gain 1 SP."],
    ["Umbral","#db92b9","#514064","#ef98c3","Hollow Verdict","drain",1.9,3,"Damage and recover half of the damage dealt."]
  ];
  const kits=[
    ["vanguard","Vanguard","Frontier Knight",225,38,15,83,"frontArmor","15% extra defense while frontmost.","Oathbreaker","taunt",1.6,2,"Strike, shield yourself, and draw attacks."],
    ["duelist","Duelist","Blade Dancer",162,48,7,122,"chargeNormal","Normal attacks generate 2 SP.","Crosscut","pierce",2.5,3,"Strike, ignoring 75% of defense."],
    ["medic","Medic","Field Physician",185,36,10,96,"startSP","Begin each encounter with 3 SP.","First Light","heal",2.6,2,"Heal one living ally."],
    ["scout","Scout","Pathfinder",173,42,8,134,"scout","Living party vision +2 hexes.","Trail Marker","expose",1.75,2,"Strike and mark a foe for 25% extra damage."],
    ["artillery","Artillery","Siege Artist",150,55,5,67,"heavyFirst","First damaging action deals 25% extra damage.","Wide Barrage","aoe",1.8,3,"Hit every enemy."],
    ["saboteur","Saboteur","Silent Agent",165,42,7,117,"statusDamage","15% bonus damage against status-afflicted foes.","Fracture","weaken",1.65,2,"Strike and reduce enemy attack by 25%."],
    ["conductor","Conductor","Battle Conductor",180,34,9,110,"roundSP","Gain 1 SP every third round.","Rousing Measure","buffAll",1.3,3,"Increase the party's attack by 30% for 3 rounds."],
    ["sentinel","Sentinel","Bulwark",265,31,19,65,"guardShield","Guard also shields 10% of maximum HP.","Unbroken Line","fortify",2.3,3,"Shield a chosen ally and improve defense."],
    ["reaper","Reaper","Night Hunter",165,51,7,108,"killSP","Recover 2 SP upon defeating an enemy.","Final Cut","execute",1.9,3,"Double skill damage below 35% enemy HP."],
    ["oracle","Oracle","Fate Reader",170,37,8,102,"healing","Healing and shields created are 15% stronger.","Second Breath","revive",2,3,"Revive a fallen ally or heal a living one."],
    ["trickster","Trickster","Phantom",150,44,6,143,"evade","Every third incoming attack deals 60% less.","Broken Rhythm","stun",1.55,3,"Damage and skip a foe's next action."],
    ["alchemist","Alchemist","Remedy Maker",183,37,9,92,"trailHeal","Recover an extra 0.15% max HP per world step.","Restorative Mist","regen",1.45,2,"Heal a chosen ally and apply regeneration."],
    ["berserker","Berserker","Bloodbound",210,51,8,97,"lowHP","Below 50% HP, deal 25% extra damage.","Red Reckoning","sacrifice",3.1,3,"Heavy damage; spend 8% own max HP without self-KO."],
    ["warden","Warden","Hex Warden",200,39,12,88,"shieldStrike","Deal 15% more damage while shielded.","Null Seal","cleanse",1.5,2,"Heal, cleanse and shield a chosen ally."],
    ["ranger","Ranger","Wind Rider",167,46,7,126,"advantage","Positive affinity advantage is 8 percentage points stronger.","Twin Arrows","double",1.15,2,"Strike twice, applying defense separately."]
  ];
  const names=[
    ["Adrian Vale","Marina Voss","Rowan Thorne","Kaito Ren","Ilya Sokolov","Leon Hart","Selene Ardent","Dorian Vey"],
    ["Reina Ashford","Kai Moriyama","Elara Reed","Akira Sato","Freya Lind","Cassian Wolfe","Noah Astrin","Mika Kurose"],
    ["Amelia Ward","Nerissa Hale","Clara Wren","Yuna Takahashi","Anya Frost","Hugo Bell","Liora Celest","Mirelle Noct"],
    ["Rafael Cruz","Sora Minato","Aster Rowan","Hana Ishikawa","Nikolai Varga","Tessa Flint","Orion Lux","Rin Shigure"],
    ["Lucia Calder","Morgan Reef","Sylvie Moss","Kenji Okada","Vera Isen","Gareth Knox","Estelle Raye","Viktor Crow"],
    ["Mateo Rojas","Nami Hoshino","Iris Fern","Riku Akiyama","Sasha Moroz","Dante Forge","Ariadne Solis","Maeve Dusk"],
    ["Elena Marlowe","Dylan Mercer","Juniper Gale","Aoi Fujita","Liv Andersen","Cedric Hale","Seraphina Wynn","Nox Arashi"],
    ["Gabriel Stern","Thalia Brooks","Emery Birch","Haruto Shimizu","Katarina Vale","Bastian Cole","Evelyn Vesper","Silas Kane"],
    ["Isabel Emberly","Jasper Shore","Callum Briar","Keiko Tanaka","Arvid Holm","Valeria Cross","Felix Novae","Nadia Blackwell"],
    ["Celia Montrose","Sienna Lake","Leif Alder","Mio Hayashi","Astrid Nyberg","Edmund Grey","Lyra Cassel","Raven Locke"],
    ["Luca Ferretti","Nico Wells","Piper Sloane","Ren Ishida","Nina Volkov","Ronan Steel","Alina Skye","Asher Graves"],
    ["Emilia Rose","Talia Morgan","Robin Sage","Chiyo Watanabe","Maja Winter","Owen March","Nell Aurelia","Kieran Shade"],
    ["Cyrus Drake","Seth Mariner","Briar Hayes","Taro Nakamura","Katya Belya","Magnus Dorn","Ariel Zenith","Lilith Crane"],
    ["Sabrina Pyre","Isla Rivers","Fiona Hawthorn","Natsuki Mori","Eira Frostholm","Tristan Dacre","Ione Mercer","Damien Kade"],
    ["Julian Reyes","Milo Seabrook","Rosalie Green","Ayame Kisaragi","Finn Larsen","Avery Stone","Nova Sinclair","Zara Nox"]
  ];
  const starters=["vanguard-iron","duelist-ember","medic-tide","scout-volt"],hair=["#26313f","#7e473b","#d7c4aa","#8b789c","#455b71","#a75f56","#b7b9c4","#475b52","#cfa56d","#6a4c78","#362f3d","#ce8d83"],skin=["#f4d9c7","#e8bb9e","#f1c9ae","#c88f72","#a97961","#f0d9d4","#d9a788","#b98a76"];
  // Advanced skills are sidegrades, not a third and fourth action slot.
  // Index order and unlock levels are save-stable.
  const roleMastery=[
    ["Citadel Stance","intercept",1.9,3,"Guard, shield yourself and taunt all single-target attackers."],
    ["Moonstep","riposte",1.9,2,"Strike and immediately enter guard stance."],
    ["Emergency Protocol","triage",1.7,3,"Restore HP and shield the chosen living ally."],
    ["Ambush Signal","markAll",.8,3,"Strike every enemy and expose them."],
    ["Siege Breaker","pierce",2.6,3,"Concentrate artillery on one target, ignoring 75% defense."],
    ["Silent Sabotage","rendAll",1.05,3,"Damage every enemy and weaken their attacks."],
    ["Quickening Chorus","hasteAll",0,3,"Hasten every living ally for the next three rounds."],
    ["Hold the Gate","intercept",2.2,3,"Guard, create a powerful personal shield and draw enemy fire."],
    ["Blood Requiem","transfusion",1.75,3,"Strike and heal the most injured ally for half the damage dealt."],
    ["Circle of Dawn","purge",1.15,4,"Heal every living ally and remove burn, poison, slow and weakness."],
    ["Phantom Encore","riposte",1.65,2,"Strike and enter guard stance to evade retaliation."],
    ["Aromatic Sanctuary","regenAll",.85,3,"Heal the party and apply three rounds of regeneration."],
    ["Last Stand","vengeance",1.7,3,"Deal bonus damage proportional to missing HP, up to +100%."],
    ["Sigil of Refuge","triage",1.9,3,"Restore HP and shield a chosen living ally."],
    ["Pinning Volley","markAll",.95,3,"Hit and expose all enemies for your allies."]
  ];
  const affinityMastery=[
    ["Phoenix Brand","transfusion",1.8,3,"Strike and restore the weakest ally by half the damage dealt."],
    ["Tidal Refuge","triage",1.8,3,"Heal and shield one living ally."],
    ["Thornstorm","markAll",1,3,"Strike and expose every living enemy."],
    ["Thunder Cadence","hasteAll",0,3,"Grant party-wide haste for three rounds."],
    ["Glacial Shatter","rendAll",1.15,3,"Hit every enemy and reduce its attack."],
    ["Iron Bastion","intercept",1.8,3,"Guard, shield yourself and taunt incoming attacks."],
    ["Starwell","rally",0,4,"Give other living allies 2 SP and a temporary attack buff."],
    ["Eclipse Reversal","vengeance",1.65,3,"Deal up to double damage based on your missing HP."]
  ];
  const mastery=(data,level,suffix)=>({name:data[0]+suffix,effect:data[1],power:data[2],cost:data[3],desc:data[4],unlock:level});
  // Continuous initiative balancing: role baseline plus affinity and individual variance.
  const speeds=[91,111,98,115,86,106,100,83,104,96,118,94,97,92,110];
  const affinitySpeed=[1,0,0,-2,-3,-1,-3,0]; // tempo/control affinities pay a small speed tradeoff
  const balance={
    pierce:[2.15,3,"Strike, ignoring 75% of defense."],
    aoe:[1.45,4,"Hit every living enemy."],
    taunt:[1.45,2,"Strike, shield yourself and taunt for 2 of your turns."],
    heal:[1.65,3,"Heal one living ally."],
    expose:[1.45,2,"Strike, expose (+20% damage taken) for 2 target turns, and delay meter by 15%."],
    weaken:[1.4,2,"Strike and reduce enemy attack by 20% for 2 target turns."],
    buffAll:[0,3,"Increase allies' attack by 25% for 2 of their own turns."],
    fortify:[1.7,3,"Shield one ally and increase defense by 25% for 2 of their turns."],
    execute:[1.8,3,"Deal double skill damage below 35% enemy HP."],
    revive:[1.55,4,"Revive or heal one ally. Revived allies start at 0% meter."],
    stun:[1.3,4,"Strike and skip a normal foe's next action. Bosses are delayed 10%; recently stunned foes are delayed 20% instead."],
    regen:[1,3,"Heal one ally, then restore a smaller amount at the start of their next 3 turns."],
    sacrifice:[2.6,3,"Heavy damage; spend 8% own max HP without self-KO."],
    cleanse:[1.05,3,"Heal, cleanse and shield one ally."],
    double:[1,2,"Strike twice, applying defense separately."],
    burn:[1.45,3,"Strike and burn at the start of the target's next 3 turns."],
    healAll:[.9,4,"Heal every living ally."],
    poison:[1.15,3,"Strike and poison at the start of the target's next 3 turns."],
    haste:[1.35,3,"Strike, advance own meter 10%, and gain +20% speed for 2 personal turns."],
    slow:[1.35,3,"Strike, delay meter 15%, and reduce speed by 20% for 2 target turns. Bosses take half the delay and speed penalty."],
    ward:[1.3,3,"Shield all living allies for 2 of their own turns (35% max HP cap)."],
    charge:[0,3,"Other allies gain 1 SP and 15% meter; caster regains 1 SP. When alone, advance own meter 15% instead."],
    drain:[1.75,3,"Strike and recover 35% of damage dealt."],
    intercept:[1.65,3,"Guard, shield yourself and taunt for 2 of your turns."],
    riposte:[1.65,2,"Strike and guard until your next turn."],
    triage:[1.25,3,"Heal and shield one living ally."],
    markAll:[.85,3,"Strike every foe and expose for 2 of their turns."],
    rendAll:[1,3,"Strike every foe and weaken for 2 of their turns."],
    hasteAll:[0,4,"Advance all allies by 12% meter and grant +20% speed for 2 of their turns."],
    transfusion:[1.55,3,"Strike and restore the most injured ally for 35% of damage dealt."],
    purge:[.8,4,"Heal all living allies and remove burn, poison, slow and weakness."],
    regenAll:[.65,4,"Heal all living allies and grant 3 personal-turn regeneration."],
    vengeance:[1.65,3,"Deal up to double damage proportional to missing HP."],
    rally:[0,4,"Other allies gain 1 SP; all gain +25% attack for 2 personal turns."],
    delayAll:[.75,3,"Strike every foe and delay their meter by 12%."],
    accelerate:[0,3,"Advance one ally by 25% meter and grant +20% speed for 2 of their turns."]
  };
  const tune=(skill,role)=>{
    const [power,cost,desc]=balance[skill.effect]||[skill.power,skill.cost,skill.desc];
    const bonus=role==="Artillery"&&["aoe","pierce"].includes(skill.effect)?1.10:1;
    return {...skill,power:Math.round(power*bonus*100)/100,cost,desc};
  };
  roleMastery[3]=["Ambush Signal","delayAll",.75,3,"Delay every enemy."];
  affinityMastery[3]=["Thunder Cadence","accelerate",0,3,"Advance an ally."];
  // A role/affinity collision must not leave a character with two copies
  // of the same effect. Keep the existing slot and unlock level stable.
  const personalMastery={
    "vanguard-iron":["Iron Covenant","fortify",1.7,3,""],
    "medic-tide":["Tidal Renewal","regen",1,3,""],
    "saboteur-frost":["Glacial Fracture","delayAll",.75,3,""],
    "sentinel-iron":["Steel Counter","riposte",1.65,2,""],
    "reaper-ember":["Cinder Requiem","sacrifice",2.6,3,""],
    "berserker-umbral":["Eclipse Finish","execute",1.8,3,""],
    "warden-tide":["Purifying Tide","purge",.8,4,""],
    "ranger-verdant":["Thorn Rain","delayAll",.75,3,""]
  };
  const heroes=kits.flatMap((k,i)=>types.map((t,j)=>{
    const id=k[0]+"-"+t[0].toLowerCase(),starter=starters.includes(id),rarity=starter?3:(i*3+j*5)%10<5?3:(i*3+j*5)%10<8?4:5, female=starter?[false,true,true,true][starters.indexOf(id)]:(i*7+j*3)%5<3;
    const speed=speeds[i]+affinitySpeed[j]+((j*7+i*3)%9)-4,role=k[1];
    const passive=k[7]==="chargeNormal"?"Every second normal attack generates 2 SP instead of 1.":k[7]==="roundSP"?"Gain 1 SP after every third personal turn.":k[7]==="killSP"?"Gain 1 SP when your action defeats one or more enemies.":k[8];
    const cadence=["Duelist","Artillery","Sentinel"].includes(role);
    return {id,name:names[i][j],title:k[2]+" of "+t[0],rarity,role:k[1],type:t[0],element:t[0],color:t[1],hp:k[3]+(starter?35:0)+((j%3)-1)*6,atk:Math.round((k[4]+(starter?4:0)+((j%4)-1)*2)*Math.pow(100/speed,.6)),def:k[5]+(starter?2:0)+(j%3),speed,speedBaseline:speeds[i],cadence,trait:k[7],vision:k[7]==="scout"?2:0,passive,desc:passive,skills:[{name:k[9],effect:k[10],power:k[11],cost:k[12],desc:k[13]},{name:t[4]+" · "+["Oath","Dance","Remedy","Trail","Salvo","Scheme","Chorus","Aegis","Requiem","Vision","Ruse","Elixir","Fury","Seal","Volley"][i],effect:t[5],power:t[6],cost:t[7],desc:t[8]}].map(x=>tune(x,role)),advancedSkills:[mastery(roleMastery[i],5," · "+t[0]),mastery(personalMastery[id]||affinityMastery[j],12," · "+k[1])].map(x=>tune(x,role)),portrait:{female,skin:skin[(i*3+j)%skin.length],hair:(i+j)%3===0?t[2]:hair[(i*5+j*7)%hair.length],eye:t[3],style:(i*3+j)%8,outfit:i%6,accessory:(i+j*2)%7,mark:(i*8+j),accent:t[1]}};
  }));
  return {heroes,starters,pentad:types.slice(0,5).map(t=>t[0]),triad:types.slice(5).map(t=>t[0]),typeColors:Object.fromEntries(types.map(t=>[t[0],t[1]]))};
})();
  const {heroes,starters,pentad,triad,typeColors}=roster;
  const biomes=[
    {id:"wood",name:"Copperwood",color:"#638e69",dark:"#243d35",accent:"#b6c88b",material:"wood",type:"Verdant",enemyTypes:["Verdant","Tide","Ember"],enemies:["Briar Hound","Mossbound","Spore Drake"],boss:"The Root Crown",towns:["Alderwatch","Mossbridge","Thornhaven"],dungeons:["Rootvault","Hollow Abbey","Verdant Ossuary"]},
    {id:"stone",name:"Iron Highlands",color:"#969185",dark:"#3e403f",accent:"#cfc0a0",material:"ore",type:"Iron",enemyTypes:["Iron","Volt","Frost"],enemies:["Rust Golem","Cliff Stalker","Iron Ram"],boss:"The Walking Citadel",towns:["Stonewick","Ironrest","Highgate"],dungeons:["Bellforge","Broken Keep","Underhalls"]},
    {id:"ash",name:"Cinder Barrens",color:"#b37b58",dark:"#4e3029",accent:"#f0a474",material:"ember",type:"Ember",enemyTypes:["Ember","Umbral","Iron"],enemies:["Ash Jackal","Coal Wraith","Furnace Beetle"],boss:"The Cinder Tyrant",towns:["Cinderpost","Ashfall","Emberhold"],dungeons:["Furnace Maw","Red Catacomb","Ashen Spire"]},
    {id:"mist",name:"Astral Marsh",color:"#7e84ab",dark:"#30354c",accent:"#bab5ea",material:"crystal",type:"Aether",enemyTypes:["Aether","Tide","Umbral"],enemies:["Mist Wisp","Mirror Hound","Void Mote"],boss:"The Starless Herald",towns:["Moonfen","Glasswater","Starcross"],dungeons:["Mirror Crypt","Fallen Observatory","Dreamwell"]}
  ];
  const recipes=[
    {id:"tonic",name:"Field Tonic",tier:1,kind:"item",item:"tonic",cost:{gold:30,wood:4},desc:"Restore 45 HP to one living hero."},
    {id:"salve",name:"Camp Salve",tier:1,kind:"item",item:"salve",cost:{gold:48,wood:6,ore:3},desc:"Restore 25 HP to each living hero."},
    {id:"blade",name:"Wayfarer Blade",tier:1,kind:"gear",slot:"weapon",stats:{atk:9},cost:{gold:42,ore:5},desc:"+9 ATK per tier."},
    {id:"mail",name:"Trail Mail",tier:1,kind:"gear",slot:"armor",stats:{def:5,hp:18},cost:{gold:45,wood:4,ore:4},desc:"+5 DEF and +18 HP per tier."},
    {id:"charm",name:"Lodestar Charm",tier:1,kind:"gear",slot:"charm",stats:{hp:35,atk:3,speed:4},cost:{gold:48,crystal:3,wood:3},desc:"+35 HP, +3 ATK and +4 SPD."},
    {id:"elixir",name:"Dawn Elixir",tier:2,kind:"item",item:"elixir",cost:{gold:105,ember:6,crystal:5},desc:"Restore 90 HP or revive a fallen hero with 65 HP."},
    {id:"tonic2",name:"Greater Tonic",tier:2,kind:"item",item:"tonic2",cost:{gold:75,wood:7,ore:5},desc:"Restore 100 HP to one living hero."},
    {id:"tonic3",name:"Royal Tonic",tier:3,kind:"item",item:"tonic3",cost:{gold:150,wood:12,ember:8,crystal:5},desc:"Restore 220 HP to one living hero."},
    {id:"tonic4",name:"Astral Tonic",tier:4,kind:"item",item:"tonic4",cost:{gold:300,wood:20,ember:12,crystal:12},desc:"Restore 450 HP to one living hero."},
    {id:"salve2",name:"Greater Salve",tier:3,kind:"item",item:"salve2",cost:{gold:180,wood:12,ore:9,crystal:7},desc:"Restore 120 HP to each living hero."},
    {id:"fang",name:"Furnace Fang",tier:2,kind:"gear",slot:"weapon",stats:{atk:15,pierce:.15},cost:{gold:85,ember:6,ore:5},desc:"High ATK and armor penetration."},
    {id:"mantle",name:"Pearl Mantle",tier:2,kind:"gear",slot:"armor",stats:{hp:48,def:7},cost:{gold:90,wood:6,crystal:4},desc:"Heavy health and defense."},
    {id:"prism",name:"Timekeeper Prism",tier:3,kind:"gear",slot:"charm",stats:{atk:7,hp:20,sp:1,speed:9},cost:{gold:130,crystal:9,ore:5},desc:"Extra starting SP, speed and combat stats."},
    {id:"aegis",name:"Root Crown Aegis",tier:3,kind:"gear",slot:"armor",stats:{def:12,hp:65},cost:{gold:140,wood:10,ore:7},desc:"Superior protection for dungeon delving."},
    {id:"star",name:"Starforged Edge",tier:4,kind:"gear",slot:"weapon",stats:{atk:22,pierce:.25},cost:{gold:200,crystal:12,ember:8},desc:"Exceptional armor penetration."}
  ];
  L.content={heroes,H:Object.fromEntries(heroes.map(x=>[x.id,x])),biomes,B:Object.fromEntries(biomes.map(x=>[x.id,x])),recipes,R:Object.fromEntries(recipes.map(x=>[x.id,x])),starterRecipes:["tonic","salve","blade","mail","charm","tonic2","tonic3","tonic4","salve2"],materials:["wood","ore","ember","crystal"],resources:{gold:"Gold",fate:"Fate",dust:"Echo dust",xpBank:"Stored XP",wood:"Timber",ore:"Ore",ember:"Ember",crystal:"Crystal"},items:{tonic:"Field Tonic",salve:"Camp Salve",elixir:"Dawn Elixir",tonic2:"Greater Tonic",tonic3:"Royal Tonic",tonic4:"Astral Tonic",salve2:"Greater Salve"},consumables:{tonic:{heal:45},salve:{heal:25,all:true},elixir:{heal:90,revive:65},tonic2:{heal:100},tonic3:{heal:220},tonic4:{heal:450},salve2:{heal:120,all:true}},slots:["weapon","armor","charm"],starters,pentad,triad,typeColors,difficulties:[{name:"Delve",factor:1.18},{name:"Veteran",factor:1.45},{name:"Nightmare",factor:1.85}],trailHeal:.0015,questDawnChance:.35,maxSP:10,maxAwakening:5,worldRevision:2,idleMs:5*60*1000,idleRate:.04,saveVersion:3};
})(globalThis.Lucky ||= {});
