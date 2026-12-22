"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const port = Number(process.env.PORT || 4173);
const mime = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".json":"application/json; charset=utf-8"};
const allowed = new Set(["index.html","src/content.js","src/engine.js","src/art.js","src/ui.js","styles/game.css"]);
http.createServer((req,res)=>{
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{Allow:"GET, HEAD"});res.end();return;}
  let file;
  try{file=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\//,"")||"index.html";}catch{res.writeHead(400);res.end();return;}
  if(!allowed.has(file)){res.writeHead(404);res.end("Not found");return;}
  fs.readFile(path.join(root,file),(err,data)=>{
    if(err){res.writeHead(404);res.end("Not found");return;}
    res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
    res.end(req.method==="HEAD"?undefined:data);
  });
}).listen(port,"127.0.0.1",()=>console.log("Lucky is ready at http://127.0.0.1:"+port));
