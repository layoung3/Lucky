(function installContent(L){
  const heroes=[
    {id:"brann",name:"Brann",title:"The Bellwarden",rarity:3,role:"Guardian",type:"Iron",hp:220,atk:27,def:12,art:"bell",color:"#e5ae65",passive:"Frontline armor +15%",skills:[{name:"Bell Guard",cost:2,effect:"ward",power:1.8},{name:"Anchor Slam",cost:3,effect:"stun",power:1.65}]},
    {id:"rook",name:"Rook",title:"The Last Railway",rarity:3,role:"Striker",type:"Ember",hp:165,atk:43,def:6,art:"rail",color:"#ef876b",passive:"Normal attack generates 2 SP",skills:[{name:"Cinder Rail",cost:3,effect:"hit",power:2.4},{name:"Furnace Sweep",cost:4,effect:"aoe",power:1.35}]},
    {id:"mira",name:"Mira",title:"Mothlight Courier",rarity:3,role:"Medic",type:"Bloom",hp:155,atk:28,def:7,art:"moth",color:"#9bd9b3",passive:"Starts each battle with 2 SP",startSP:2,skills:[{name:"Lantern Mend",cost:2,effect:"heal",power:2.1},{name:"Moonlit Chorus",cost:4,effect:"healAll",power:1.4}]},
    {id:"poppy",name:"Poppy",title:"Pocket Orchard",rarity:3,role:"Support",type:"Bloom",hp:175,atk:30,def:8,art:"orchard",color:"#f2abcf",passive:"Starts each battle with 2 SP",startSP:2,skills:[{name:"Seed Choir",cost:2,effect:"charge",power:1},{name:"Fruitfall",cost:3,effect:"healAll",power:1.1}]},
    {id:"vesper",name:"Vesper",title:"Quiet Cartographer",rarity:4,role:"Controller",type:"Aether",hp:180,atk:39,def:9,art:"map",color:"#b69cfb",passive:"Vision +2 hexes",vision:2,skills:[{name:"Fold the Map",cost:3,effect:"stun",power:1.5},{name:"False Horizon",cost:4,effect:"exposeAll",power:1.1}]},
    {id:"sable",name:"Sable",title:"Glass Jackal",rarity:4,role:"Striker",type:"Iron",hp:175,atk:48,def:8,art:"jackal",color:"#8de5e8",passive:"+10% damage against exposed foes",skills:[{name:"Shatterstep",cost:2,effect:"expose",power:1.6},{name:"Glass Fang",cost:4,effect:"pierce",power:2.8}]},
    {id:"kestrel",name:"Kestrel",title:"Storm Kite",rarity:4,role:"Striker",type:"Aether",hp:160,atk:50,def:7,art:"kite",color:"#77baff",passive:"Normal attack generates 2 SP",skills:[{name:"Sky Needle",cost:3,effect:"pierce",power:2.2},{name:"Thunder Wake",cost:4,effect:"aoe",power:1.65}]},
    {id:"nacre",name:"Nacre",title:"The Pearl Engine",rarity:4,role:"Guardian",type:"Bloom",hp:270,atk:29,def:16,art:"shell",color:"#b8e7d8",passive:"Starts each battle with 2 SP",startSP:2,skills:[{name:"Shell Covenant",cost:2,effect:"ward",power:2.3},{name:"Pearl Tide",cost:3,effect:"healAll",power:1.3}]},
    {id:"sol",name:"Sol",title:"A Sun in Chains",rarity:5,role:"Striker",type:"Ember",hp:195,atk:57,def:10,art:"sun",color:"#ffd174",passive:"Normal attack generates 2 SP",skills:[{name:"Solar Rupture",cost:3,effect:"hit",power:3.1},{name:"Corona",cost:5,effect:"aoe",power:2.1}]},
    {id:"nyx",name:"Nyx",title:"The Unwritten Queen",rarity:5,role:"Controller",type:"Aether",hp:210,atk:45,def:11,art:"ink",color:"#cf9cfa",passive:"Vision +1 hex",vision:1,skills:[{name:"Erase the Ending",cost:3,effect:"stun",power:2},{name:"Unwritten Law",cost:4,effect:"exposeAll",power:1.8}]},
    {id:"tarn",name:"Tarn",title:"Grave of Giants",rarity:5,role:"Guardian",type:"Iron",hp:310,atk:35,def:18,art:"giant",color:"#c7d29c",passive:"Frontline armor +15%",skills:[{name:"Mountain Oath",cost:2,effect:"ward",power:2.8},{name:"Gravequake",cost:4,effect:"aoe",power:1.7}]},
    {id:"lumen",name:"Lumen",title:"The Choir of One",rarity:5,role:"Medic",type:"Bloom",hp:190,atk:38,def:10,art:"choir",color:"#fff0b6",passive:"Starts each battle with 2 SP",startSP:2,skills:[{name:"Second Dawn",cost:3,effect:"revive",power:1.8},{name:"Thousand Voices",cost:4,effect:"healAll",power:1.9}]}
  ];
  heroes.forEach(h=>{h.element=h.type;h.desc=h.passive;});
  const biomes=[
    {id:"wood",name:"Copperwood",color:"#638e69",dark:"#243d35",accent:"#b6c88b",material:"wood",type:"Bloom",enemies:["Briar Hound","Mossbound","Spore Drake"],boss:"The Root Crown",towns:["Alderwatch","Mossbridge","Thornhaven"],dungeons:["Rootvault","Hollow Abbey","Verdant Ossuary"]},
    {id:"stone",name:"Iron Highlands",color:"#969185",dark:"#3e403f",accent:"#cfc0a0",material:"ore",type:"Iron",enemies:["Rust Golem","Cliff Stalker","Iron Ram"],boss:"The Walking Citadel",towns:["Stonewick","Ironrest","Highgate"],dungeons:["Bellforge","Broken Keep","Underhalls"]},
    {id:"ash",name:"Cinder Barrens",color:"#b37b58",dark:"#4e3029",accent:"#f0a474",material:"ember",type:"Ember",enemies:["Ash Jackal","Coal Wraith","Furnace Beetle"],boss:"The Cinder Tyrant",towns:["Cinderpost","Ashfall","Emberhold"],dungeons:["Furnace Maw","Red Catacomb","Ashen Spire"]},
    {id:"mist",name:"Astral Marsh",color:"#7e84ab",dark:"#30354c",accent:"#bab5ea",material:"crystal",type:"Aether",enemies:["Mist Wisp","Mirror Hound","Void Mote"],boss:"The Starless Herald",towns:["Moonfen","Glasswater","Starcross"],dungeons:["Mirror Crypt","Fallen Observatory","Dreamwell"]}
  ];
  const recipes=[
    {id:"tonic",name:"Field Tonic",tier:1,kind:"item",item:"tonic",cost:{gold:18,wood:3},desc:"Restore 35% HP to a living hero."},
    {id:"salve",name:"Camp Salve",tier:1,kind:"item",item:"salve",cost:{gold:32,wood:4,ore:2},desc:"Restore 20% HP to all living heroes."},
    {id:"blade",name:"Wayfarer Blade",tier:1,kind:"gear",slot:"weapon",stats:{atk:9},cost:{gold:42,ore:5},desc:"+9 ATK per tier."},
    {id:"mail",name:"Trail Mail",tier:1,kind:"gear",slot:"armor",stats:{def:5,hp:18},cost:{gold:45,wood:4,ore:4},desc:"+5 DEF and +18 HP per tier."},
    {id:"charm",name:"Lodestar Charm",tier:1,kind:"gear",slot:"charm",stats:{hp:35,atk:3},cost:{gold:48,crystal:3,wood:3},desc:"+35 HP and +3 ATK per tier."},
    {id:"elixir",name:"Dawn Elixir",tier:2,kind:"item",item:"elixir",cost:{gold:65,ember:4,crystal:3},desc:"Revive one fallen hero at 40% HP, or heal 60%."},
    {id:"fang",name:"Furnace Fang",tier:2,kind:"gear",slot:"weapon",stats:{atk:15,pierce:.15},cost:{gold:85,ember:6,ore:5},desc:"High ATK and armor penetration."},
    {id:"mantle",name:"Pearl Mantle",tier:2,kind:"gear",slot:"armor",stats:{hp:48,def:7},cost:{gold:90,wood:6,crystal:4},desc:"Heavy health and defense."},
    {id:"prism",name:"Timekeeper Prism",tier:3,kind:"gear",slot:"charm",stats:{atk:7,hp:20,sp:1},cost:{gold:130,crystal:9,ore:5},desc:"Extra starting SP and combat stats."},
    {id:"aegis",name:"Root Crown Aegis",tier:3,kind:"gear",slot:"armor",stats:{def:12,hp:65},cost:{gold:140,wood:10,ore:7},desc:"Superior protection for dungeon delving."},
    {id:"star",name:"Starforged Edge",tier:4,kind:"gear",slot:"weapon",stats:{atk:22,pierce:.25},cost:{gold:200,crystal:12,ember:8},desc:"Exceptional armor penetration."}
  ];
  L.content={heroes,H:Object.fromEntries(heroes.map(x=>[x.id,x])),biomes,B:Object.fromEntries(biomes.map(x=>[x.id,x])),recipes,R:Object.fromEntries(recipes.map(x=>[x.id,x])),starterRecipes:["tonic","salve","blade","mail","charm"],materials:["wood","ore","ember","crystal"],resources:{gold:"Gold",fate:"Fate",dust:"Echo dust",wood:"Timber",ore:"Ore",ember:"Ember",crystal:"Crystal"},items:{tonic:"Field Tonic",salve:"Camp Salve",elixir:"Dawn Elixir"},slots:["weapon","armor","charm"],types:{Iron:"Aether",Aether:"Ember",Ember:"Bloom",Bloom:"Iron"},difficulties:[{name:"Delve",factor:1.18,floors:3},{name:"Veteran",factor:1.42,floors:4},{name:"Nightmare",factor:1.72,floors:5}],boardMs:20*60*1000,idleMs:5*60*1000,idleRate:.04,saveVersion:2};
})(globalThis.Lucky ||= {});
