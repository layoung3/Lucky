"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const allowed=new Set(["index.html","styles/game.css","styles/frontier.css","styles/adaptive.css","src/cartography.js","src/content.js","src/world.js","src/combat.js","src/engine.js","src/art.js","src/ui.js","src/battle-presentation.js","artwork/manifest.js"]);
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".svg":"image/svg+xml",".gif":"image/gif",".json":"application/json",".webm":"video/webm"};
http.createServer((req,res)=>{
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{Allow:"GET, HEAD"});res.end();return;}
  let file;try{file=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\//,"")||"index.html";}catch{res.writeHead(400);res.end();return;}
  const asset=/^artwork\/(?:characters|enemies|effects|backgrounds|ui|animations)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:webp|png|jpe?g|svg|gif|json|webm)$/.test(file);
  if(!allowed.has(file)&&!asset){res.writeHead(404);res.end("Not found");return;}
  fs.readFile(path.join(__dirname,file),(err,data)=>{if(err){res.writeHead(404);res.end("Not found");return;}res.writeHead(200,{"Content-Type":mime[path.extname(file)],"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});res.end(req.method==="HEAD"?undefined:data);});
}).listen(Number(process.env.PORT||4173),"127.0.0.1",()=>console.log("Lucky is ready at http://127.0.0.1:"+(process.env.PORT||4173)));
