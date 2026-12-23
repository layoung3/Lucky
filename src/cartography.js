(function installCartography(L){
  // Shared SVG symbols keep the actual procedural map lightweight and accessible.
  // No external SVG fragments or network resources are required.
  function defs(){const patterns=Object.entries(L.assetManifest?.terrainTextures||{}).map(([id,path])=>`<pattern id="paint-${id}" width="67" height="67" patternUnits="userSpaceOnUse"><image href="${path}" width="67" height="67" preserveAspectRatio="xMidYMid slice"/></pattern>`).join("");return `<defs>${patterns}<pattern id="paint-wood" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M2 7l3-3 3 3M15 19l2-5 2 5M10 11l1-3" stroke="#d0d59b" fill="none" opacity=".45" stroke-width=".7"/><circle cx="19" cy="4" r="1.2" fill="#203f42" opacity=".55"/></pattern>
    <linearGradient id="terrain-light" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#fff3a5" stop-opacity=".19"/><stop offset=".55" stop-color="#d8e2bf" stop-opacity=".015"/><stop offset="1" stop-color="#071826" stop-opacity=".35"/></linearGradient>
    <radialGradient id="map-fog"><stop stop-color="#7889a5" stop-opacity=".16"/><stop offset="1" stop-color="#141c32" stop-opacity="0"/></radialGradient>
    <linearGradient id="tile-tree" x1="0" x2="1" y1="0" y2=".6"><stop stop-color="#8da978"/><stop offset=".42" stop-color="#4b755b"/><stop offset="1" stop-color="#203d42"/></linearGradient>
    <linearGradient id="tile-stone" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#d1c9aa"/><stop offset=".55" stop-color="#88928b"/><stop offset="1" stop-color="#3b5364"/></linearGradient>
    <linearGradient id="tile-crystal" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#d1e9ff"/><stop offset=".5" stop-color="#969cf7"/><stop offset="1" stop-color="#5457a0"/></linearGradient>
    <symbol id="map-tree" viewBox="0 0 14 20"><ellipse cx="7.2" cy="17.1" rx="6.2" ry="2.1" fill="#081d25" opacity=".42"/><path d="M6.3 13h1.7v5.2H6.3z" fill="#917150"/><path d="M7 1L1.4 11.2h2L.5 16h13L10.5 11h2Z" fill="url(#tile-tree)" stroke="#223e40" stroke-width=".45"/><path d="M7 1L2 11h4.6L2 15.6h4.8Z" fill="#b0bd77" opacity=".23"/></symbol>
    <symbol id="map-mountain" viewBox="0 0 30 24"><ellipse cx="15" cy="20.5" rx="13" ry="2.7" fill="#142a38" opacity=".44"/><path d="M1 20L10 5l7 9 4-6 8 12Z" fill="url(#tile-stone)" stroke="#45586a" stroke-width=".7"/><path d="M10 5L14 20H1Z" fill="#c4bea5" opacity=".56"/><path d="M10 5L17 14 20 20h-6Z" fill="#546675"/><path d="M8 8l2-3 3 4-2 1-1-1-2 2Z" fill="#eee9d7"/></symbol>
    <symbol id="map-city" viewBox="0 0 44 42"><ellipse cx="22" cy="35" rx="20" ry="4.5" fill="#172637" opacity=".6"/><path d="M6 32V20l16-6 16 6v12l-16 7Z" fill="#c5b18b" stroke="#554c49" stroke-width="1"/><path d="M22 25v14l16-7V20Z" fill="#988774"/><path d="M3 20L22 10l19 10-19 7Z" fill="#506c96" stroke="#293f62" stroke-width="1"/><path d="M8 28V12l6-5 6 5v18M27 30V13l6-5 6 5v15" fill="#e1d1b0" stroke="#665e59" stroke-width=".85"/><path d="M6 13L14 1l8 12-8 4ZM25 14L33 2l8 12-8 4Z" fill="#5675a0" stroke="#31465f" stroke-width=".8"/><path d="M17 21V10l5-4 5 4v12" fill="#e9dab8" stroke="#675b53" stroke-width=".85"/><path d="M15 10L22 0l7 10-7 3Z" fill="#7190bc"/><path d="M20 34v-7a2.5 2.5 0 015 0v7l-2.5 1.3Z" fill="#344456"/><g fill="#fff0a5"><path d="M12 20h3v4h-3zM31 21h3v4h-3zM21 14h2v4h-2z"/></g></symbol>
    <symbol id="map-portal" viewBox="0 0 32 36"><ellipse cx="16" cy="31" rx="14" ry="3.5" fill="#101629" opacity=".6"/><path d="M4 30V15a12 12 0 0124 0v15Z" fill="#9494a4" stroke="#39364f" stroke-width="1.2"/><path d="M9 29V15a7 7 0 0114 0v14Z" fill="#4b2f72"/><path d="M16 9l5 9-5 9-5-9Z" fill="#c4b3ff"/><path d="M4 30h24M6 13l5 2M26 13l-5 2" stroke="#ddd1d5" stroke-width="1.4"/><path d="M2 32h28" stroke="#746985" stroke-width="2"/></symbol>
    <symbol id="map-crystal" viewBox="0 0 34 30"><ellipse cx="17" cy="25" rx="15" ry="3.8" fill="#102a39" opacity=".55"/><path d="M3 24L5 15l6-4 5 13Z M10 25L13 7l5-5 7 13-4 12Z M22 25l2-13 5-4 3 15Z" fill="url(#tile-crystal)" stroke="#465080" stroke-width=".8"/><path d="M13 7l5-5 1 19-6 4ZM24 12l5-4-1 14-6 3Z" fill="#d2e8ff" opacity=".7"/></symbol>
    <symbol id="map-player" viewBox="0 0 32 42"><ellipse cx="16" cy="34" rx="13" ry="5" fill="#f4c26e" opacity=".2" stroke="#f5d99e" stroke-width="1.5"/><ellipse cx="16" cy="34" rx="9" ry="3.2" fill="none" stroke="#fff1bb" stroke-width=".8"/><path d="M8 5h17L22 8v19l-7-4-7 4Z" fill="#425c9e" stroke="#ffe0a0" stroke-width="1.4"/><path d="M16 9l2.7 5.1 4 1.5-4 1.4-2.7 5.2-2.7-5.2-4-1.4 4-1.5Z" fill="#f7df9d"/><path d="M7 3v31" stroke="#ffda8f" stroke-width="1.6"/><circle cx="7" cy="2.7" r="2" fill="#fff0ac"/></symbol>
    <symbol id="map-threat" viewBox="0 0 26 26"><path d="M13 1L24 7v12l-11 6L2 19V7Z" fill="#482c36" stroke="#f0b07d" stroke-width="1.2"/><path d="M6 5l4 1 10 12-2 2-12-10ZM20 5l-4 1L6 18l2 2 12-10Z" fill="#f2d5a3"/><path d="M5 19l4-4 3 3-4 4ZM14 18l3-3 4 4-3 3Z" fill="#c48f6e"/></symbol>
    <symbol id="map-boss" viewBox="0 0 28 30"><path d="M14 1L27 9v12l-13 8L1 21V9Z" fill="#602c3a" stroke="#f4a585" stroke-width="1.5"/><path d="M6 9L3 4l6 4 5-3 5 3 6-4-3 5-1 10-7 6-7-6Z" fill="#e39983"/><path d="M8 12l4 2-4 2ZM20 12l-4 2 4 2Z" fill="#542e3e"/></symbol>
  </defs>`;}
  const use=(id,x,y,w,h)=>`<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  function tile(s,t,x,y){
    if(!t.known)return `<g class="terrain-art" transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="16" ry="13" fill="url(#map-fog)"/></g>`;
    const n=L.world.hash(s.seed,t.q,t.r,"terrain-art"),b=t.biome;
    let art="";
    if(t.terrain==="grove"){
      const placements=[[-16,-9,11,17],[-4,-15,13,20],[6,-9,11,17],[-10,-2,12,19],[1,-1,12,19]];
      art=placements.map(([a,b,w,h],i)=>use("map-tree",a+(n>>(i*3)&3)-1,b,w,h)).join("");
      if(b==="ash")art=`<g class="ash-wood">${art}</g><path d="M-14 13L-11 9M9 14l2-4" stroke="#d8a26f" stroke-width="1"/>`;
      else if(b==="mist")art=`<g class="mist-wood">${art}</g><ellipse cx="0" cy="10" rx="17" ry="3" fill="#c6c7ee" opacity=".2"/>`;
      else if(b==="stone")art=`<g class="highland-wood">${art}</g>`;
    }else if(t.terrain==="rock"){
      art=use("map-mountain",-17,-12,34,27)+`<path d="M-16 13l4-3 4 3M8 16l3-4 4 2" fill="none" stroke="#c0b89a" opacity=".6"/>`;
    }else if(t.terrain==="water"){
      art=`<path d="M-16-6Q-10-9-4-6T8-6T16-6M-15 1Q-8-2-2 1T10 1T17 1M-13 8Q-6 5 1 8T13 8" stroke="#b7d8e5" stroke-width="1" fill="none" opacity=".5"/><path d="M-15 13Q-7 10 0 13T14 13" stroke="#8caeae" fill="none" opacity=".42"/>`;
    }else{
      const dots=Array.from({length:6},(_,i)=>{const xx=((n>>>(i*4))&15)-8,yy=((n>>>(i*3+2))&15)-8;return `<path d="M${xx-2} ${yy+4}l2-3 1 3 2-4" stroke="#ced5a1" stroke-width=".7" opacity=".46" fill="none"/>`}).join("");
      art=`<path d="M-17 4Q-4-4 15-9M-15 11Q-3 6 17 4" stroke="#b9c18d" stroke-width=".8" opacity=".24" fill="none"/>${dots}`;
    }
    return `<g class="terrain-art ${t.visible?"":"remembered"}" transform="translate(${x} ${y})">${art}</g>`;
  }
  function marker(t,x,y,here){
    const a=t.poi||t.activity;let art="";
    if(a?.kind==="town")art=use("map-city",-19,-22,38,36);
    else if(a?.kind==="dungeon")art=use("map-portal",-14,-18,28,31);
    else if(a?.kind==="gather")art=use("map-crystal",-14,-12,28,25);
    else if(a?.kind==="enemy")art=use("map-threat",-12,-12,24,24);
    else if(a?.kind==="boss")art=use("map-boss",-14,-15,28,30);
    if(here)art+=(a?.kind==="town"||a?.kind==="dungeon")?use("map-player",5,-20,21,27):use("map-player",-14,-25,28,37);
    return art?`<g class="map-marker" transform="translate(${x} ${y})">${art}</g>`:"";
  }
  function placeLabel(t,x,y,conquered=false){
    if(!t.known||!t.poi)return "";
    const p=t.poi,raw=p.name||"",safe=raw.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),width=Math.max(34,Math.min(106,raw.length*4.1+10));
    return `<g class="place-label" transform="translate(${x} ${y+14})"><rect x="${-width/2}" y="0" width="${width}" height="11" rx="2" fill="#111e30" fill-opacity=".92" stroke="${conquered?"#97cda2":p.kind==="town"?"#d9b87a":"#aa99d7"}" stroke-width=".65"/><text y="7.7" text-anchor="middle" fill="#f1e4c6" font-size="6.7" font-weight="600">${safe}</text></g>`;
  }
  const zoomLevels=[3,5,8,12,18,26,38,54,80];
  function zoomStep(value,delta){
    if(delta>0)return zoomLevels.find(x=>x>value)||value;
    return zoomLevels.slice().reverse().find(x=>x<value)||value;
  }
  function fitKnown(s){
    const W=L.world,known=Object.keys(s.known).filter(k=>s.known[k]).map(k=>{const [q,r]=W.parse(k);return {q,r};});
    if(!known.length)return {camera:{...s.pos},zoom:5};
    let q0=Infinity,q1=-Infinity,r0=Infinity,r1=-Infinity;
    for(const p of known){q0=Math.min(q0,p.q);q1=Math.max(q1,p.q);r0=Math.min(r0,p.r);r1=Math.max(r1,p.r);}
    const camera={q:Math.round((q0+q1)/2),r:Math.round((r0+r1)/2)};
    let radius=5;for(const p of known)radius=Math.max(radius,W.dist(camera,p)+1);
    return {camera,zoom:radius};
  }
  function viewport(s,camera,zoom){
    const W=L.world;
    if(zoom<18)return W.range(camera,zoom);
    // At atlas scale, render charted cells only instead of generating huge
    // arrays of empty unknown hexes. All remembered POIs remain available.
    return Object.keys(s.known).filter(k=>s.known[k]).map(k=>{const [q,r]=W.parse(k);return {q,r};}).filter(p=>W.dist(camera,p)<=zoom);
  }
  function regionEdges(s,t,x,y,radius){
    if(!t.known)return "";
    const W=L.world,parts=[];
    for(let i=0;i<6;i++){
      const [dq,dr]=W.dirs[i],q=t.q+dq,r=t.r+dr;
      if(!s.known[W.key(q,r)]||W.regionId(q,r,s)===t.region)continue;
      // Each shared edge drawn once, on its lower lexicographic coordinate.
      if(q<t.q||q===t.q&&r<t.r)continue;
      const a=-i*Math.PI/3,p1=a-Math.PI/6,p2=a+Math.PI/6;
      parts.push(`M${(x+radius*Math.cos(p1)).toFixed(2)} ${(y+radius*Math.sin(p1)).toFixed(2)}L${(x+radius*Math.cos(p2)).toFixed(2)} ${(y+radius*Math.sin(p2)).toFixed(2)}`);
    }
    return parts.length?`<path class="region-boundary" d="${parts.join(" ")}" fill="none"/>`:"";
  }
  function regionLabel(reg,x,y,zoom){
    const name=reg.biome.name,sz=Math.min(3,Math.max(.8,zoom/16)),width=Math.max(72,name.length*5.6+10);
    return `<g class="region-label" transform="translate(${x} ${y-17}) scale(${sz})"><rect x="${-width/2}" y="-11" width="${width}" height="25" rx="3" fill="#101c31" fill-opacity=".95" stroke="${reg.biome.accent}" stroke-width=".9"/><text text-anchor="middle" y="-1" font-size="8.2" font-weight="700" fill="#f4dfb3">${name}</text><text text-anchor="middle" y="9" font-size="7.7" fill="#e7edf3">LV ${reg.min}–${reg.max} · ${reg.id}</text></g>`;
  }
  function overviewTile(t,x,y){
    if(!t.known)return "";
    const sign=t.terrain==="grove"?use("map-tree",-6,-10,12,18):t.terrain==="rock"?use("map-mountain",-12,-9,24,19):t.terrain==="water"?'<path d="M-12 -3Q-6 -6 0 -3T12 -3M-12 5Q-6 2 0 5T12 5" stroke="#b4d8e1" fill="none" stroke-width="1.4"/>':'<circle r="2.1" fill="#c6d39d" opacity=".75"/>';
    return `<g class="terrain-art atlas-terrain" transform="translate(${x} ${y})">${sign}</g>`;
  }
  L.cartography={defs,tile,marker,placeLabel,zoomLevels,zoomStep,fitKnown,viewport,regionEdges,regionLabel,overviewTile};
})(globalThis.Lucky ||= {});
