"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const allowed=new Set(["index.html","styles/game.css","src/content.js","src/world.js","src/combat.js","src/engine.js","src/art.js","src/ui.js"]);
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};
http.createServer((req,res)=>{
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{Allow:"GET, HEAD"});res.end();return;}
  let file;try{file=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\//,"")||"index.html";}catch{res.writeHead(400);res.end();return;}
  if(!allowed.has(file)){res.writeHead(404);res.end("Not found");return;}
  fs.readFile(path.join(__dirname,file),(err,data)=>{if(err){res.writeHead(404);res.end("Not found");return;}res.writeHead(200,{"Content-Type":mime[path.extname(file)],"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});res.end(req.method==="HEAD"?undefined:data);});
}).listen(Number(process.env.PORT||4173),"127.0.0.1",()=>console.log("Lucky is ready at http://127.0.0.1:"+(process.env.PORT||4173)));
