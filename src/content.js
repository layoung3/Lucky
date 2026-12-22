(function installContent(L){
  const heroes = [
    {id:"brann",name:"Brann",title:"The Bellwarden",rarity:3,role:"Guardian",element:"Iron",hp:260,atk:24,def:13,skill:"Toll of Shelter",effect:"ward",desc:"A bronze diver who carries the bell of a drowned city. Shields the entire party.",color:"#e5ae65",art:"bell"},
    {id:"mira",name:"Mira",title:"Mothlight Courier",rarity:3,role:"Medic",element:"Bloom",hp:170,atk:29,def:6,skill:"Lantern Mend",effect:"heal",desc:"A silk-winged messenger who heals allies with stolen moonlight.",color:"#9bd9b3",art:"moth"},
    {id:"rook",name:"Rook",title:"The Last Railway",rarity:3,role:"Striker",element:"Ember",hp:185,atk:43,def:7,skill:"Cinder Rail",effect:"burst",desc:"A runaway locomotive spirit with a furnace-heart and a wicked cannon.",color:"#ef876b",art:"rail"},
    {id:"vesper",name:"Vesper",title:"The Quiet Cartographer",rarity:4,role:"Controller",element:"Aether",hp:190,atk:39,def:9,skill:"Fold the Map",effect:"break",desc:"A faceless atlas-maker who folds the battlefield to disrupt enemy attacks.",color:"#b69cfb",art:"map"},
    {id:"sable",name:"Sable",title:"Glass Jackal",rarity:4,role:"Striker",element:"Iron",hp:195,atk:52,def:8,skill:"Shatterstep",effect:"expose",desc:"A crystalline jackal duelist who leaves a trail of fractured armor.",color:"#8de5e8",art:"jackal"},
    {id:"poppy",name:"Poppy",title:"The Pocket Orchard",rarity:3,role:"Support",element:"Bloom",hp:185,atk:28,def:8,skill:"Seed Choir",effect:"inspire",desc:"A walking greenhouse with tiny singing fruits, empowering the whole crew.",color:"#f2abcf",art:"orchard"},
    {id:"kestrel",name:"Kestrel",title:"Storm Kite",rarity:4,role:"Striker",element:"Aether",hp:175,atk:55,def:7,skill:"Sky Needle",effect:"pierce",desc:"A wind-up aviator whose electric kite cuts straight through armor.",color:"#77baff",art:"kite"},
    {id:"nacre",name:"Nacre",title:"The Pearl Engine",rarity:4,role:"Guardian",element:"Bloom",hp:300,atk:28,def:15,skill:"Shell Covenant",effect:"fortify",desc:"A sentient sea shell with a mechanical cathedral inside, protecting the weakest ally.",color:"#b8e7d8",art:"shell"},
    {id:"sol",name:"Sol",title:"A Sun in Chains",rarity:5,role:"Striker",element:"Ember",hp:215,atk:67,def:10,skill:"Solar Rupture",effect:"flare",desc:"An imprisoned star with black iron chains orbiting a burning crown.",color:"#ffd174",art:"sun"},
    {id:"nyx",name:"Nyx",title:"The Unwritten Queen",rarity:5,role:"Controller",element:"Aether",hp:245,atk:51,def:12,skill:"Erase the Ending",effect:"rewrite",desc:"A living ink silhouette with a crown of torn pages. Denies enemy turns.",color:"#cf9cfa",art:"ink"},
    {id:"tarn",name:"Tarn",title:"Grave of Giants",rarity:5,role:"Guardian",element:"Iron",hp:345,atk:38,def:20,skill:"Mountain Oath",effect:"bulwark",desc:"A moss-covered colossus bearing the bones of an ancient giant.",color:"#c7d29c",art:"giant"},
    {id:"lumen",name:"Lumen",title:"The Choir of One",rarity:5,role:"Medic",element:"Bloom",hp:230,atk:45,def:11,skill:"Second Dawn",effect:"revive",desc:"A luminous automaton whose halo houses a thousand tiny voices.",color:"#fff0b6",art:"choir"}
  ];
  const regions=[
    {name:"The Copperwood",subtitle:"I · The waking ruins",material:"iron",accent:"#d59b62",foes:["Rustling Husk","Copper Stag","Clockwork Briar","The Root Sentinel"],element:"Iron"},
    {name:"The Blooming Archive",subtitle:"II · A garden of forgotten things",material:"fiber",accent:"#81c9a8",foes:["Paper Wasp","Spore Scribe","Vine Librarian","The Verdant Index"],element:"Bloom"},
    {name:"The Cinder Sea",subtitle:"III · Beneath a red horizon",material:"ember",accent:"#f38b76",foes:["Ash Wraith","Furnace Eel","Coal Knight","The Furnace Heart"],element:"Ember"},
    {name:"The Astral Wreck",subtitle:"IV · Where the sky fell",material:"crystal",accent:"#9d9cf2",foes:["Void Mote","Mirror Hound","Astral Remnant","The Star Eater"],element:"Aether"}
  ];
  const recipes=[
    {id:"blade",name:"Railforged Edge",slot:"weapon",effect:"atk",value:22,cost:{gold:80,iron:8},desc:"+22 attack · reliable damage"},
    {id:"staff",name:"Sporeglass Scepter",slot:"weapon",effect:"skill",value:.35,cost:{gold:100,fiber:8,crystal:3},desc:"+35% skill power"},
    {id:"fang",name:"Furnace Fang",slot:"weapon",effect:"pierce",value:18,cost:{gold:100,ember:8,iron:3},desc:"+18 attack and armor piercing"},
    {id:"plate",name:"Bellsteel Carapace",slot:"armor",effect:"def",value:15,cost:{gold:80,iron:8},desc:"+15 defense"},
    {id:"coat",name:"Living Silk Mantle",slot:"armor",effect:"hp",value:110,cost:{gold:80,fiber:8},desc:"+110 max health"},
    {id:"mantle",name:"Phoenixweave",slot:"armor",effect:"regen",value:9,cost:{gold:120,ember:8,fiber:4},desc:"Regenerate 9 health each turn"},
    {id:"prism",name:"Timekeeper Prism",slot:"charm",effect:"charge",value:1,cost:{gold:120,crystal:8,iron:3},desc:"Skill charge requirement reduced by 1"},
    {id:"seed",name:"Verdant Compass",slot:"charm",effect:"heal",value:.28,cost:{gold:100,fiber:8,iron:3},desc:"+28% healing and shielding"},
    {id:"ember",name:"Cinder Signet",slot:"charm",effect:"crit",value:.22,cost:{gold:120,ember:8,crystal:3},desc:"+22% damage against exposed foes"}
  ];
  L.content={heroes,heroBy:Object.fromEntries(heroes.map(h=>[h.id,h])),regions,recipes,recipeBy:Object.fromEntries(recipes.map(r=>[r.id,r])),slots:["weapon","armor","charm"],resources:{gold:"Gold",essence:"Essence",tickets:"Fate",dust:"Echo dust",iron:"Iron",fiber:"Silk",ember:"Ember",crystal:"Crystal"},affixes:["Keen","Stalwart","Vital","Resonant"],elements:{Iron:"Aether",Aether:"Ember",Ember:"Bloom",Bloom:"Iron"},pity:30,version:1};
})(globalThis.Lucky ||= {});
