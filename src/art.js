(function installArt(L){
  function vectorPortrait(h){
  const p=h.portrait,a=p.accent,skin=p.skin,hair=p.hair,eye=p.eye,n=p.mark,f=p.female,style=p.style,outline="#19222f",shadow="#715b67";
  const back=[
    `M43 92Q31 44 78 30Q128 13 151 60L159 139Q144 158 120 151L51 145Z`,
    `M47 87Q36 38 89 26Q146 18 155 77L164 193Q140 219 113 197L55 201Q34 170 47 87Z`,
    `M47 82Q28 45 75 24Q123 11 151 62L154 121L139 145L58 147L41 121Z`,
    `M48 75Q39 22 95 24Q146 17 153 67Q171 94 164 149L146 202L119 195L57 194L40 152Z`,
    `M44 81Q37 33 91 25Q150 21 157 84L145 135L116 149L57 135Z`,
    `M43 72Q49 22 100 24Q159 23 161 80L155 130Q146 152 123 156L57 146Z`,
    `M49 79Q36 36 84 23Q136 13 153 60L168 145Q162 184 137 197L118 163L60 196Q30 176 42 143Z`,
    `M46 83Q29 42 84 25Q140 17 156 64L154 128L140 157L50 149Z`
  ][style];
  const fringe=[
    `M43 88Q37 44 65 32Q100 12 134 31Q161 46 154 90L136 69L126 43Q112 77 93 85L102 51Q81 75 63 91L68 63Z`,
    `M44 89Q36 45 75 29Q118 15 144 43Q161 62 151 100L136 82L132 55Q119 83 97 85L107 58Q83 84 61 82L55 109Z`,
    `M44 85Q37 38 77 27Q122 14 147 47L155 84L137 75L121 41L118 71L93 79L95 45L72 83L55 100Z`,
    `M44 89Q34 48 72 31Q114 12 144 36Q162 62 154 95L139 77L126 45Q122 69 107 78L109 49Q88 76 65 82L57 104Z`,
    `M46 85Q36 44 69 30L82 22L91 31L105 18L115 29L139 26L132 38Q159 53 154 87L137 77L130 48L114 66L107 48L85 72L75 53L60 92Z`,
    `M44 88Q39 43 72 30Q115 13 143 39Q165 61 154 91L132 67L119 42Q99 67 76 72L68 60L56 98Z`,
    `M44 92Q31 50 70 30Q119 11 147 39Q165 62 154 92L137 73L128 48L112 78L101 55Q89 76 67 84L55 110Z`,
    `M45 89Q32 42 75 29Q123 14 151 43L155 85L139 69L123 47L118 83L102 60L85 83L74 54L60 95Z`
  ][style];
  const long=style===1||style===3||style===6;
  const shoulders=f?"M21 240L28 196Q45 170 75 162L125 162Q155 170 172 196L179 240Z":"M12 240L21 190Q42 169 76 160L124 160Q158 169 179 190L188 240Z";
  const clothes=[
    `<path d="M29 239L38 190L75 163L100 194L125 163L162 190L171 239Z" fill="#303a50"/><path d="M37 190L74 165L93 199L72 210Z M163 190L126 165L107 199L128 210Z" fill="${a}" stroke="#17222d" stroke-width="2"/><path d="M94 197H106V240H94Z" fill="#e0ded7"/>`,
    `<path d="M29 240L40 188L77 163L100 197L123 163L160 188L171 240Z" fill="#e4e0dc"/><path d="M40 188L77 163L91 196L65 240H25Z M160 188L123 163L109 196L135 240H175Z" fill="#2a3548"/><path d="M87 188L100 202L113 188L108 212L92 212Z" fill="${a}"/>`,
    `<path d="M25 240L38 189L73 164L100 182L127 164L162 189L175 240Z" fill="#d1d5d5"/><path d="M38 189L73 164L86 202L63 240H28Z M162 189L127 164L114 202L137 240H172Z" fill="${a}"/><path d="M94 186H106V240H94Z" fill="#252e40"/>`,
    `<path d="M20 240L29 186L74 164L100 182L126 164L171 186L180 240Z" fill="#313e4a"/><path d="M29 186L63 167L76 185L55 198L31 198Z M171 186L137 167L124 185L145 198L169 198Z" fill="#858c98" stroke="#19222f" stroke-width="2"/><path d="M72 194L128 194L118 240H82Z" fill="${a}"/><path d="M88 199H112L110 240H90Z" fill="#283346"/>`,
    `<path d="M25 240L36 186L74 163L100 191L126 163L164 186L175 240Z" fill="#263543"/><path d="M34 190L71 170L81 192L57 207Z M166 190L129 170L119 192L143 207Z" fill="#55536e"/><path d="M83 185L100 202L117 185L113 222H87Z" fill="${a}"/><path d="M44 220H68M132 220H156" stroke="#d0bd96" stroke-width="3"/>`,
    `<path d="M24 240L34 185L75 161L100 185L125 161L166 185L176 240Z" fill="#33334a"/><path d="M34 185L75 161L85 194L62 220L31 213Z M166 185L125 161L115 194L138 220L169 213Z" fill="${a}" opacity=".8"/><path d="M88 190L100 205L112 190L119 240H81Z" fill="#e3d4c6"/>`
  ][p.outfit];
  const accessory=[
    `<path d="M135 52L149 45L150 57L140 66Z" fill="${a}" stroke="#f4e2c5" stroke-width="1.6"/><path d="M141 60L151 73" stroke="#f4e2c5" stroke-width="2"/>`,
    `<path d="M40 67L35 49L49 52L55 72Z" fill="#e8d8b1" stroke="#35394a" stroke-width="2"/><circle cx="45" cy="61" r="4" fill="${a}"/>`,
    `<path d="M54 52Q100 16 147 52" fill="none" stroke="${a}" stroke-width="5"/><path d="M100 34L107 47L100 57L93 47Z" fill="#f2ead9" stroke="${a}" stroke-width="2"/>`,
    `<path d="M59 97Q78 86 92 96L90 107Q76 114 62 105Z M108 96Q123 86 141 97L138 105Q123 114 110 107Z" fill="none" stroke="#a7b1c1" stroke-width="2"/><path d="M91 99H109" stroke="#a7b1c1" stroke-width="2"/>`,
    `<path d="M44 83Q30 84 33 107Q35 121 49 115Z" fill="#343e53" stroke="${a}" stroke-width="3"/><path d="M151 83Q167 84 165 107Q163 121 151 115Z" fill="#343e53" stroke="${a}" stroke-width="3"/>`,
    `<path d="M140 46L150 33L154 48L166 53L153 59L148 73L143 61L130 55Z" fill="${a}" stroke="#e9e2df" stroke-width="1.5"/>`,
    `<path d="M48 116V137M152 116V137" stroke="#ded4b3" stroke-width="2"/><path d="M48 135L43 144L48 151L53 144Z M152 135L147 144L152 151L157 144Z" fill="${a}"/>`
  ][p.accessory];
  const eyeShape=f?"M58 97Q71 87 89 97Q82 111 65 107Z":"M58 98Q72 91 89 98L83 106L65 106Z",eyeRight=f?"M111 97Q129 87 142 97L135 107Q118 111 111 97Z":"M111 98Q128 91 142 98L135 106L117 106Z";
  const emblem=["✦","◈","✧","✶","❋","◆","✹","◇"][n%8];
  return `<svg viewBox="0 0 200 240" role="img" aria-label="${h.name}, ${h.title}" class="portrait-svg">
  <rect width="200" height="240" rx="12" fill="#111b2a"/>
  <path d="M0 174L200 24V240H0Z" fill="${a}" opacity=".12"/><path d="M0 219L200 65M0 206L200 52" stroke="${a}" opacity=".16" stroke-width="2"/>
  <circle cx="100" cy="95" r="78" fill="${a}" opacity=".12"/><circle cx="100" cy="95" r="72" stroke="${a}" stroke-dasharray="3 6" fill="none" opacity=".6"/>
  <g stroke="${outline}" stroke-width="2.4" stroke-linejoin="round">
  <path d="${back}" fill="${hair}"/>
  ${long?`<path d="M49 99Q41 143 54 193L67 205L72 144M151 99Q159 143 146 193L133 205L128 144" fill="${hair}" stroke="${outline}"/>`:""}
  <path d="${shoulders}" fill="#273345"/>
  <path d="M82 140L81 165Q100 182 119 165L118 140Z" fill="${skin}"/><path d="M82 144L99 155L118 145L117 158L100 166L83 157Z" fill="${shadow}" opacity=".25" stroke="none"/>
  ${clothes}
  <path d="M55 91Q42 86 43 104Q44 120 57 119M145 91Q158 86 157 104Q156 120 143 119" fill="${skin}"/>
  <path d="M54 70Q61 44 100 44Q139 44 146 70L146 111Q143 137 100 155Q57 137 54 111Z" fill="${skin}"/>
  <path d="M56 107Q64 136 100 155Q65 145 55 120Z" fill="${shadow}" opacity=".24" stroke="none"/>
  <path d="M61 90Q75 83 88 90M112 90Q125 83 139 90" stroke="${hair}" stroke-width="${f?2.7:3.4}" fill="none"/>
  <path d="${eyeShape} M${eyeRight.slice(1)}" fill="#f5f0e9" stroke="${outline}" stroke-width="1.5"/>
  <g stroke-width="1"><ellipse cx="75" cy="100" rx="7" ry="8" fill="${eye}"/><ellipse cx="125" cy="100" rx="7" ry="8" fill="${eye}"/><ellipse cx="75" cy="101" rx="3.2" ry="5" fill="#1e2331"/><ellipse cx="125" cy="101" rx="3.2" ry="5" fill="#1e2331"/></g>
  <g fill="#fff9e9" stroke="none"><circle cx="72.5" cy="97" r="2.1"/><circle cx="122.5" cy="97" r="2.1"/><circle cx="77" cy="104" r="1"/><circle cx="127" cy="104" r="1"/></g>
  <path d="M58 97Q72 87 89 97M111 97Q129 87 142 97" fill="none" stroke="#232631" stroke-width="${f?2.8:2.2}" stroke-linecap="round"/>
  <path d="M100 102L97 117L102 119M92 133Q100 ${f?137:131} 108 133" fill="none" stroke="#9a6c70" stroke-width="1.5" stroke-linecap="round"/>
  ${f?`<path d="M62 116L73 118M127 118L138 116" stroke="#e39999" opacity=".58" stroke-width="3" stroke-linecap="round"/>`:""}
  <path d="${fringe}" fill="${hair}"/>
  <path d="M52 66Q72 31 106 34M62 72Q80 45 99 43M125 41Q144 55 146 72" fill="none" stroke="#ffffff" opacity=".25" stroke-width="3.2" stroke-linecap="round"/>
  ${accessory}
  </g>
  <path d="M79 164L100 178L121 164" fill="none" stroke="#dbc9a9" stroke-width="2"/><path d="M100 181L108 190L100 199L92 190Z" fill="${a}" stroke="#f5e5bd" stroke-width="1.5"/>
  <g fill="${a}" opacity=".9"><text x="13" y="24" font-size="15">${emblem}</text><text x="187" y="25" font-size="10" text-anchor="end">${String(n+1).padStart(3,"0")}</text><path d="M10 42V10H40M160 230H190V198" fill="none" stroke="${a}" stroke-width="1.5"/></g>
  </svg>`;
}
  function portrait(h){
    const fallback=vectorPortrait(h),asset=L.assetManifest?.characters?.[h.id]?.portrait;
    if(!asset)return fallback;
    const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<span class="portrait-frame portrait-svg" role="img" aria-label="${escape(h.name+", "+h.title)}" style="--portrait-accent:${h.color}"><span class="portrait-fallback" aria-hidden="true">${fallback.replace('class="portrait-svg"','class="fallback-svg"')}</span><img class="portrait-image" src="${escape(asset)}" alt="" draggable="false"></span>`;
  }
  const validPoses=new Set(["idle","attack","cast","guard","hurt","support","victory","fallen"]);
  function battleAsset(h,pose="idle"){
    const entry=L.assetManifest?.characters?.[h.id];
    return entry?.poses?.[validPoses.has(pose)?pose:"idle"]||entry?.battle||null;
  }
  function battleFigure(h,pose="idle"){
    const state=validPoses.has(pose)?pose:"idle",asset=battleAsset(h,state),entry=L.assetManifest?.characters?.[h.id];
    if(!asset)return portrait(h);
    const safe=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const motion=["swift","support","astral","ranged","heavy"].includes(entry.motion)?entry.motion:"heavy",sig=entry.signature,signature=sig?.states?.includes(state)&&["ember","astral","serum","frostbolt","starpath","ember-restoration","tide-ribbon","verdant-bloom","volt-pulse","verdant-arrow","volt-grapple","ember-barrage","astral-barrage"].includes(sig.style)?`<span class="figure-signature signature-${sig.style}" aria-hidden="true"><img class="portrait-image signature-art" src="${safe(sig.asset)}" alt="" draggable="false"></span>`:"";
    return `<span class="battle-figure ${h.rarity===5?"legendary-figure":""}" data-pose="${state}" data-motion="${motion}" role="img" aria-label="${safe(h.name)} full-body illustration"><span class="battle-figure-fallback" aria-hidden="true">${portrait(h)}</span><span class="figure-ground" aria-hidden="true"></span><img class="portrait-image battle-figure-art" src="${safe(asset)}" alt="" draggable="false"><span class="figure-aura" aria-hidden="true"></span>${signature}</span>`;
  }
  function showcase(h){
    const entry=L.assetManifest?.characters?.[h.id],asset=entry?.splash||entry?.battle;
    if(!asset)return portrait(h);
    const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<span class="hero-showcase portrait-svg ${entry.showcaseAspect==="wide"?"wide-showcase":""} ${!entry.splash&&entry.battle?"full-figure-showcase":""}" role="img" aria-label="${escape(h.name)}"><span class="showcase-fallback">${portrait(h)}</span><img class="portrait-image showcase-image" src="${escape(asset)}" alt="" draggable="false"></span>`;
  }
  function vectorEnemy(e,accent){
    accent=L.content.typeColors[e.element]||accent;
    const mask=e.element==="Iron"?`<path d="M34 49L52 29L80 42L108 29L126 49L117 98L80 126L43 98Z" fill="#6f6155" stroke="${accent}" stroke-width="4"/><path d="M50 66L70 76M110 66L90 76" stroke="#ffdfab" stroke-width="6"/>`:e.element==="Verdant"?`<path d="M80 31Q127 12 127 63Q160 104 105 116L80 141L55 116Q0 104 33 63Q33 12 80 31Z" fill="#365b58" stroke="${accent}" stroke-width="4"/><path d="M52 70L70 78M108 70L90 78" stroke="#d5ffd0" stroke-width="6"/>`:e.element==="Ember"?`<path d="M80 8Q85 46 106 36L120 15Q140 66 131 96Q120 133 80 145Q40 133 29 96Q20 66 40 15L54 36Q75 46 80 8Z" fill="#9b483f" stroke="${accent}" stroke-width="4"/><path d="M50 76L72 89M110 76L88 89" stroke="#ffe09d" stroke-width="7"/>`:`<path d="M80 14L138 72L80 145L22 72Z" fill="${accent}" fill-opacity=".48" stroke="${accent}" stroke-width="4"/><path d="M80 42L110 80L80 118L50 80Z" fill="#252339"/><circle cx="80" cy="80" r="11" fill="#d9c3ff"/>`;
    return `<svg viewBox="0 0 160 160" class="enemy-svg" role="img" aria-label="${e.name}"><ellipse cx="80" cy="147" rx="55" ry="7" fill="${accent}" opacity=".2"/><circle cx="80" cy="81" r="68" fill="${accent}" opacity=".09"/>${e.boss?`<path d="M10 70L27 17L56 37L80 3L104 37L133 17L150 70" fill="none" stroke="#f3d08a" stroke-width="4" opacity=".8"/>`:""}${mask}<path d="M22 112L40 127M138 112L120 127" stroke="${accent}" stroke-width="4" stroke-linecap="round"/></svg>`;
  }
  function enemyAsset(e,biomeId){
    const m=L.assetManifest||{},fallbackBoss=m.bossByBiome?.[biomeId]||Object.values(L.content.B).find(b=>b.type===(e.element||e.type))?.boss;
    return m.enemies?.[e.name]||(e.boss&&m.enemies?.[fallbackBoss])||null;
  }
  function enemy(e,accent,biomeId){
    const fallback=vectorEnemy(e,accent),asset=enemyAsset(e,biomeId);
    if(!asset)return fallback;
    const safe=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<span class="enemy-illustration enemy-svg" role="img" aria-label="${safe(e.name)}"><span class="enemy-fallback" aria-hidden="true">${fallback.replace('class="enemy-svg"','class="enemy-fallback-svg"')}</span><img class="enemy-image portrait-image" src="${safe(asset)}" alt="" draggable="false"></span>`;
  }
  function battleLandscape(r,dungeon=false){
    const asset=L.assetManifest?.battleScenery?.[dungeon?"dungeon":r.id];
    if(!asset)return landscape(r);
    return `<div class="landscape scenic-landscape" aria-hidden="true">${landscape(r)}<img class="portrait-image scenery-image ${dungeon?"dungeon-scene":""}" src="${asset}" alt="" draggable="false"></div>`;
  }
  function landscape(r){
    return `<svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" class="landscape" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0c1826"/><stop offset="1" stop-color="${r.accent}" stop-opacity=".36"/></linearGradient></defs><rect width="800" height="260" fill="url(#sky)"/><circle cx="635" cy="58" r="42" fill="${r.accent}" opacity=".22"/><circle cx="635" cy="58" r="58" fill="none" stroke="${r.accent}" opacity=".2"/><path d="M0 187L95 95L160 147L240 56L328 164L400 108L478 161L570 86L660 154L740 81L800 140V260H0Z" fill="#172a36" opacity=".8"/><path d="M0 217L87 158L169 215L250 140L352 213L460 152L535 204L638 136L724 209L800 170V260H0Z" fill="#14212d"/><path d="M0 238Q160 198 320 238T640 231T800 224V260H0Z" fill="#0c1621"/><g fill="${r.accent}" opacity=".43"><circle cx="117" cy="40" r="2"/><circle cx="212" cy="65" r="1.6"/><circle cx="390" cy="36" r="2"/><circle cx="518" cy="61" r="1.5"/><circle cx="713" cy="36" r="2"/></g><g stroke="${r.accent}" opacity=".12" fill="none"><path d="M40 250V120H74V250M48 155H66M702 250V95H731V250M710 125H723"/><path d="M320 238L480 238L530 260H270Z"/></g></svg>`;
  }
  function uiIcon(key,fallback="✦"){
    const asset=L.assetManifest?.ui?.icons?.[key];
    return asset?`<span class="ui-art" aria-hidden="true"><span class="ui-glyph">${fallback}</span><img class="portrait-image ui-art-image" src="${asset}" alt="" draggable="false"></span>`:fallback;
  }
  function skillArt(effect,fallback="✧"){
    const kind={hit:"attack",pierce:"attack",double:"attack",execute:"attack",sacrifice:"attack",vengeance:"attack",riposte:"guard",taunt:"guard",ward:"guard",fortify:"guard",intercept:"guard",heal:"heal",healAll:"heal",revive:"heal",regen:"heal",regenAll:"heal",triage:"heal",purge:"heal",cleanse:"heal",drain:"heal",transfusion:"heal",stun:"control",expose:"control",markAll:"control",delayAll:"control",slow:"frost",haste:"speed",hasteAll:"speed",accelerate:"speed",aoe:"aoe",rendAll:"aoe",burn:"ember",poison:"poison",buffAll:"buff",rally:"buff",charge:"fate",weaken:"control"}[effect]||"fate";
    return uiIcon(kind,fallback);
  }
  function campLandscape(r){
    const asset=L.assetManifest?.scenery?.camp;if(!asset)return landscape(r);
    return `<div class="landscape scenic-landscape camp-landscape" aria-hidden="true">${landscape(r)}<img class="portrait-image scenery-image" src="${asset}" alt="" draggable="false"></div>`;
  }
  L.art={portrait,showcase,battleAsset,battleFigure,enemy,enemyAsset,landscape,battleLandscape,uiIcon,skillArt,campLandscape};
})(globalThis.Lucky ||= {});
