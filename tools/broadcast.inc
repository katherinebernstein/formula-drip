<style>
/* RRN championship broadcast */
[data-state=ready] :is(#score,#headline,.route),body:not([data-state=ready]) :is(#marquee,#openAgain),
body:not([data-state=done]) #watch,body:not([data-replay]) #film,[data-replay] #ink,
[data-replay] :is(#lower,#score,.controls,.shade){display:none}
[data-state=ready] #score{display:block;visibility:hidden}
[data-review-due] #lower{visibility:hidden}
#upNext{display:none}
[data-review-due] #upNext{display:flex;position:fixed;align-items:center;gap:18px;bottom:var(--bottom);left:var(--side);background:#08121ef2;border-left:4px solid #ffd137;padding:10px 15px;box-shadow:0 2px 6px #06162340}
#upNext b{color:#ffda45;font:900 italic 15px 'Helvetica Neue',Arial,sans-serif}
#toResult{border-left:1px solid #556375;padding-left:17px;font:700 13px 'Helvetica Neue',Arial,sans-serif}
#toResult:hover{color:#ffda45}
[data-state=done] .keys{display:none}
[data-state=ready] .shade{background:linear-gradient(0deg,#041021f0,rgba(4,18,32,.57) 26%,transparent 68%)}
[data-state=ready] #lower{width:min(90vw,clamp(500px,min(54vw,88vh),1000px));max-width:calc(100vw - var(--side) - 16px);container-type:inline-size}
#marquee{position:relative;isolation:isolate;text-shadow:none}
#marquee .cup{transform-origin:0 100%;position:absolute;bottom:calc(100% + 2.6cqw);width:100%}
#marquee .head{position:relative}
#marquee svg{display:block;height:auto;width:100%;overflow:visible;stroke:none;fill:currentColor;stroke-linecap:butt;stroke-linejoin:miter}
#marquee .face{font-family:'Helvetica Neue',Arial,sans-serif;font-weight:700}
#marquee .cond{font-family:'DIN Condensed','Arial Narrow',Impact,sans-serif;font-weight:bold}
#marquee .block{font-family:'Arial Black','Helvetica Neue',Arial,sans-serif;font-weight:900}
#marquee .city{font-size:17px}
#marquee .report{background:#080f18;display:flex;align-items:center;height:5.27cqw;color:#ffda47;
 font:700 1.9cqw/1 'Helvetica Neue',Arial,sans-serif;letter-spacing:.14cqw}
.report .rrn{color:#ffda47;font:900 italic 3.3cqw/1 'Arial Black','Helvetica Neue',Arial,sans-serif;
 letter-spacing:-.17cqw;margin:0 2cqw;text-align:center}
.report .scouting{border-left:1px solid #59646f;padding-left:1.85cqw;line-height:2.8cqw}
.report .notes{color:white;letter-spacing:0;font:500 2.1cqw/1.2 'Helvetica Neue',Arial,sans-serif;margin:0 1.55cqw}
.report .ranking{display:flex;align-items:center;justify-content:space-evenly;width:29%;height:100%;margin-left:auto;
 background:#202c39;border-left:.4cqw solid var(--gold);font:700 2cqw var(--sport);
 letter-spacing:.1cqw;text-transform:uppercase;transform:skew(-10deg);transform-origin:100% 100%}
.ranking span{transform:skew(10deg)}
.ranking .difficulty{color:white;font-size:1.92cqw;border-left:1px solid #6f7a88;padding-left:1.4cqw}
#marquee .head{overflow:hidden}
@container(max-width:480px){
 #marquee .report{height:auto;flex-wrap:wrap;letter-spacing:.75px;font-size:11px}
 .report .rrn{font-size:16px;letter-spacing:-.8px;margin:0 10px}
 .report .scouting{line-height:16px;padding-left:9px}
 .report .ranking{width:47%;height:26px;letter-spacing:.35px;border-left-width:2px;font-size:clamp(10px,3.3cqw,13px)}
 .ranking .difficulty{font-size:inherit;padding-left:2cqw}
 .report .notes{order:1;width:100%;margin:0;padding:6px 10px;background:#141d26;font-size:clamp(11px,3.5cqw,14px)}
 .head svg .face{font-size:20px;letter-spacing:1px}
}
body:is([data-state=done],[data-state=paused]) #rivalName[data-seed]::after{content:attr(data-seed);display:block;color:#cfdae4;font:700 9px/1 var(--sport);letter-spacing:1.2px;margin-top:2px}
body:is([data-state=done],[data-state=paused]) #away{height:40px}
#blade{position:absolute;top:0;bottom:0;width:2.1%;background:linear-gradient(90deg,#d59426,#ffe586 55%,white);transform:skewX(-10deg);box-shadow:-7px 0 #fff,6px 0 #b68d31}
#openAgain{width:auto;display:flex;gap:9px;padding:0 16px 0 12px;text-transform:uppercase;font:700 12px var(--sport);letter-spacing:1.25px;color:white;border-right:1px solid #415061}
#openAgain svg{width:18px;height:18px;color:var(--gold)}
body:not([data-state=ready]) #themes{display:none}
#themes{position:absolute;top:calc(100% + 5px);right:0;width:100%;display:flex;align-items:stretch;
 background:var(--matrix),#0c141def;border-radius:2px;box-shadow:0 2px 5px #08172921}
#themes button{height:37px;width:13.5%;border-left:1px solid #415061;font:700 16px var(--sport);color:#e3eaf0}
#themes button:hover{background:#31445a}
#themes button[aria-pressed=true]{background:linear-gradient(180deg,#ffdc68,#ffc527);color:#111922}
#themes #musicToggle{display:flex;align-items:center;gap:6px;justify-content:center;flex:1;min-width:0;border-left:0;
 font:700 11px/1.1 var(--sport);letter-spacing:.35px;text-transform:uppercase;text-wrap:balance;color:#fff}
#themes #musicToggle::before{flex-shrink:0}
#themes.waiting #musicToggle{background:var(--gold);color:#08121e}
#themes.waiting #musicToggle::before{border-left-color:#08121e}
#themes.waiting::after{content:"Click the glass to start the music";position:absolute;right:0;top:calc(100% + 4px);width:100%;
 text-align:center;font:600 12px/2 var(--sport);letter-spacing:.2px;background:#0c141ded;color:white;pointer-events:none}
@media(pointer:coarse){#themes.waiting::after{content:"Tap the glass to start the music"}}
@media(max-height:530px){#themes.waiting::after{display:none}}
#musicToggle::before{content:"";width:0;height:0;border:6px solid transparent;border-left:10px solid var(--gold);margin-right:-4px}
#musicToggle.playing::before{width:4px;height:12px;border:0 solid var(--gold);border-inline-width:3px;margin-right:2px}
#musicToggle:disabled{opacity:.62;cursor:default}
[data-state=ready] #notice{top:calc(var(--top) + 90px)}
@media(max-height:520px) and (min-width:700px){
 #themes{top:0;right:calc(100% + 6px)}
 #themes button{height:38px}
}
#lower #go{font:800 clamp(17px,2.9cqw,26px) 'Helvetica Neue',Arial,sans-serif;letter-spacing:-.03em;background:#ffd12f;border-left:5px solid #fff;min-width:clamp(168px,29cqw,274px);height:clamp(44px,7.7cqw,74px)}
#lower .row{margin-top:clamp(16px,3cqw,33px)}
#lower .keys{font:600 clamp(13px,2cqw,17px) 'Helvetica Neue',Arial,sans-serif}
#lower kbd{color:#101e2c;border:none;background:#f1f5fa;line-height:31px}
#lower #explain{font:500 clamp(15px,2.52cqw,22px)/1.35 'Helvetica Neue',Arial,sans-serif;margin-top:clamp(12px,2.4cqw,22px);text-shadow:0 1px 4px #0b1725b3}
body:not([data-state=ready]) #lower{width:min(760px,89vw);container-type:inline-size}
body:not([data-state=ready]) #lower .route{font:700 14px 'Helvetica Neue',Arial,sans-serif;color:#ffe5a4}
body:not([data-state=ready]) #headline{font:700 clamp(45px,12.3cqw,108px)/1 'DIN Condensed',Impact,sans-serif;transform:skewX(-5deg);letter-spacing:-.01em;margin-top:19px}
body:not([data-state=ready]) #lower #explain{margin-top:0}
[data-state=done] #lower #reset{display:none}
#watch,#skipFilm{display:flex;align-items:center;gap:10px;background:#0b1523d9;border:1px solid #b9c7d6;padding:13px 18px;font:700 15px 'Helvetica Neue',Arial,sans-serif;color:white}
#watch:hover,#skipFilm:hover{background:#253146}
#watch svg{width:18px;height:18px;color:#ffda3e}
#film{position:fixed;inset:0;isolation:isolate;background:transparent}
#filmRate{font:700 13px 'Helvetica Neue',Arial,sans-serif;color:#ffdc42;letter-spacing:1.3px;white-space:pre}
#filmTime{border-left:1px solid #495461;padding-left:14px}
@media(max-width:670px){
 #filmTime{position:absolute;top:100%;left:0;padding:5px 10px;background:#0c1522;border:0}
 #filmRate{font-size:10px;letter-spacing:.5px}
 #filmBar .network{display:none}
}
#reviewFrame{position:absolute;z-index:-2}
#film:before{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#031021df,transparent 31%,transparent 76%,#08131f72);z-index:-1}
#filmBar{position:absolute;left:var(--side);top:var(--top);display:flex;align-items:center;background:#090f18;height:40px;padding:0 16px 0 5px;gap:14px;color:#fcfdff;box-shadow:0 3px 5px #08101b40}
#filmBar strong{color:#101821;background:#ffcf36;padding:0 13px;height:100%;display:flex;align-items:center;transform:skew(-9deg);font:900 17px 'Helvetica Neue',Arial,sans-serif;letter-spacing:-.2px}
#filmTime{font:600 15px var(--readout);font-variant-numeric:tabular-nums}
#skipFilm{position:absolute;right:3vw;top:var(--top);border:0;font-size:13px;height:40px;padding:0 16px}
#skipFilm:after{content:'›';font-size:22px;color:var(--gold)}
#analysisBar{position:absolute;bottom:var(--bottom);left:var(--side);max-width:90vw}
#analysisBar span{letter-spacing:2px;font:800 clamp(12px,1.1vw,18px) 'Helvetica Neue',Arial,sans-serif;color:#ffda48;letter-spacing:2px;display:flex;align-items:center;gap:10px}
#analysisBar span:before{content:'';width:28px;height:3px;background:#ffd644}
#analysisBar b{display:block;transform:skewX(-6deg);font:700 clamp(40px,min(6.7vw,10vh),108px)/.94 'DIN Condensed',Impact,sans-serif;letter-spacing:-.02em;margin-top:15px;text-transform:uppercase;text-shadow:0 2px 5px #00101e66}
#film.bottomFinish #analysisBar{top:max(23vh,calc(var(--top) + 102px));bottom:auto}
#film.bottomFinish:before{background:linear-gradient(180deg,#071628b5 8%,#09162686 33%,transparent 65%)}
#progress{position:absolute;bottom:0;left:0;height:4px;background:#ffda32;transform-origin:0 0;width:100%}
body[data-replay] #captions{z-index:2;top:calc(var(--top) + 54px);bottom:auto;font-size:clamp(14px,1.15vw,19px);background:#08111bc2;padding:7px 14px}
@media(max-width:880px){
 #lower .row{gap:17px}
 #openAgain{padding:0 10px}
}
@media(max-width:690px){
 #lower .row{flex-wrap:wrap}
 [data-state=ready] .controls{top:var(--top)}
 #marquee .city{font-size:18px}
 #watch{font-size:13px;padding:12px}
 #skipFilm{padding:0 11px;font-size:12px;height:34px}
 #filmBar{height:34px;padding:0 10px 0 0;gap:10px}
 #filmBar strong{font-size:14px;padding:0 9px}
 #filmTime{font-size:12px}
 #analysisBar b{font-size:clamp(29px,8.7vw,51px)}
 #analysisBar span{font-size:11px;letter-spacing:1.5px}
 body[data-replay] #captions{top:calc(var(--top) + 50px);max-width:89vw}
 body:not([data-state=ready]) #lower .route{font-size:10px;flex-wrap:wrap}
 #lower #go{padding:0 14px;min-width:133px;gap:10px}
}
@media(max-height:570px){
 [data-state=ready] #lower{width:min(72vw,133vh)}
 #lower #go{height:38px;min-width:124px;padding:0 14px;font-size:15px}
 #lower #explain{font-size:13px;margin-top:8px}
 #lower .row{margin-top:10px}
 #watch{padding-block:9px}
 body[data-replay] #captions{top:calc(var(--top) + 43px);font-size:12px}
 #analysisBar b{font-size:32px;margin-top:6px}
 #analysisBar span{font-size:11px}
}
</style>
<div id="themes" role="group" aria-label="Title music" hidden>
 <button id="musicToggle" type="button">Title music</button>
 <button type="button" data-theme="0">1</button>
 <button type="button" data-theme="1">2</button>
 <button type="button" data-theme="2">3</button>
 <button type="button" data-theme="3">4</button>
</div>
<label id="musicRow" hidden>Music <input id="music" type="range" min="0" max="100" value="55"><output for="music">55</output></label>
<div id="marquee" role="heading" aria-level="1" aria-label="Raindrop Racing">
<div class="take cup">
<svg viewBox="0 0 740 150" aria-hidden="true">
<defs>
 <linearGradient id="platinum" x2="0" y2="1">
  <stop stop-color="#ffffff"/><stop offset=".25" stop-color="#e1e8ee"/><stop offset=".48" stop-color="#fdffff"/>
  <stop offset=".51" stop-color="#b4c1cf"/><stop offset=".9" stop-color="#f6fbff"/><stop offset="1" stop-color="#c7ced7"/>
 </linearGradient>
 <linearGradient id="champagne" x2=".08" y2="1">
  <stop stop-color="#fff4c6"/><stop offset=".22" stop-color="#eec174"/><stop offset=".47" stop-color="#ffdd9d"/>
  <stop offset=".51" stop-color="#b17b32"/><stop offset=".77" stop-color="#eec372"/><stop offset=".95" stop-color="#ffe4ab"/><stop offset="1" stop-color="#ba8541"/>
 </linearGradient>
 <linearGradient id="rim"><stop stop-color="#74572e"/><stop offset=".19" stop-color="#fff9d9"/><stop offset=".43" stop-color="#b18843"/><stop offset=".6" stop-color="#fff6d5"/><stop offset=".96" stop-color="#ffe7a9"/><stop offset="1" stop-color="#b68542"/></linearGradient>
 <linearGradient id="crest" x2=".27" y2="1"><stop stop-color="#23374e"/><stop offset="1" stop-color="#060e1d"/></linearGradient>
 <linearGradient id="trophy"><stop stop-color="#677688"/><stop offset=".21" stop-color="#ffffff"/><stop offset=".36" stop-color="#d7e3ee"/><stop offset=".52" stop-color="#8892a1"/><stop offset=".55" stop-color="#f7fbff"/><stop offset=".75" stop-color="#e6edf7"/><stop offset="1" stop-color="#748398"/></linearGradient>
 <path id="star" d="M0 -6L1.5 -1.9 5.8 -1.8 2.4 .9 3.6 4.9 0 2.5 -3.6 4.9 -2.4 .9 -5.8 -1.8 -1.5 -1.9Z"/>
 <path id="shield" d="M58 2Q87 15 114 14L109 82Q109 116 58 145Q7 116 7 82L2 14Q30 15 58 2Z"/>
 <path id="trophyDrop" d="M58 34C52 48 34 62 34 78C34 109 82 109 82 78C82 62 64 48 58 34Z"/>
 <g id="engraved" fill-rule="evenodd"></g>
</defs>
<g transform="translate(1 1)" style="filter:drop-shadow(0 3px 2px #02091299)">
 <use href="#shield" y="2" fill="#040e1e" stroke="#0a1223" stroke-width="3"/>
 <use href="#shield" fill="url(#crest)" stroke="url(#rim)" stroke-width="3.5"/>
 <use href="#shield" transform="translate(5 6)scale(.915)" fill="none" stroke="#daa958" stroke-width="1.5"/>
 <path d="M13 42L58 31L103 42M18 92L41 110H75L98 92" fill="none" stroke="#967642" stroke-width="1.4"/>
 <path d="M16 51L34 57L29 64L17 60ZM17 66L28 70L27 77L18 74ZM18 80L28 84L31 93L19 87Z" fill="url(#rim)" id="wing"/>
 <use href="#wing" transform="translate(116 0)scale(-1 1)"/>
 <g fill="url(#rim)"><use href="#star" x="30" y="29"/><use href="#star" transform="translate(58 21)scale(1.28)"/><use href="#star" x="86" y="29"/></g>
 <use href="#trophyDrop" fill="url(#trophy)" stroke="#fbf8df" stroke-width="1.3"/>
 <path d="M58 36C58 54 67 71 61 100Q79 96 81 78C81 63 65 49 58 36Z" fill="#27384c"/>
 <path d="M58 36C58 54 67 71 61 100Q66 93 67 81C68 61 61 54 58 36Z" fill="#0a1628"/>
 <path d="M60 56L65 55M61 67L67 66M61 78L67 78M61 89L66 90" stroke="#fff" stroke-width="2"/>
 <path d="M35 107H81L58 128Z" fill="url(#champagne)"/>
 <path d="M47 111H69L58 121Z" fill="#102237"/>
</g>
<g transform="translate(136 1)" style="filter:drop-shadow(0 2px 2px #0007)">
 <g fill="url(#rim)">
  <path d="M0 15H143V17H0ZM461 15H604V17H461Z"/>
  <use href="#star" x="160" y="16"/><use href="#star" x="444" y="16"/>
 </g>
 <text x="302" y="23" class="face" font-size="19" text-anchor="middle" fill="#fff4d4" letter-spacing="5.4">RUSH HOUR CUP</text>
 <g transform="translate(0 38)"><use href="#engraved" y="3.7" stroke="#07151c" stroke-width="4" fill="#122735"/>
 <use href="#engraved" y="2" fill="#293441" stroke="#4a5159" stroke-width="2"/>
 <use href="#engraved" class="metal-face" stroke-width="1.3" stroke="#fff"/></g>
 <path d="M0 121H604V122H0Z" fill="url(#rim)" opacity=".78"/>
 <text class="face city" x="302" y="143" text-anchor="middle" font-size="16" letter-spacing="3.1" fill="#f3f4f7">LIVE FROM THE PASSENGER WINDOW</text>
</g>
</svg>
</div>
<div class="take head">
<div class="report" aria-hidden="true">
 <b class="rrn">RRN</b><span class="scouting">SCOUTING</span><span class="notes"></span>
 <div class="ranking"><span class="seed"></span><span class="difficulty"></span></div>
</div>
<svg viewBox="0 39 740 140" aria-hidden="true">
<defs>
 <linearGradient id="chalk" x2=".05" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#d4dce4"/></linearGradient>
 <linearGradient id="homeGold" x2=".2" y2="1"><stop stop-color="#ffe17b"/><stop offset="1" stop-color="#ffc625"/></linearGradient>
 <pattern id="mesh" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#0b1320" opacity=".19"/></pattern>
</defs>
<g style="filter:drop-shadow(0 4px 6px #020d164a)">
 <path d="M0 39H740V176H0Z" fill="#080f18"/>
 <path d="M0 39H377L360 139H0Z" fill="url(#homeGold)"/>
 <path d="M381 39H740V139H363Z" fill="url(#chalk)"/>
 <path d="M0 39H138L121 139H0ZM740 39H619L602 139H740Z" fill="url(#mesh)"/>
 <path d="M115 39H132L115 139H98ZM137 39H142L125 139H120ZM627 39H644L627 139H610ZM617 39H622L605 139H600Z" fill="#0e1c2b" opacity=".18"/>
 <g fill="#0d1927">
  <g id="meters"></g>
  <text class="cond" x="58" textLength="70" lengthAdjust="spacingAndGlyphs" y="124" font-size="95" letter-spacing="-4" text-anchor="middle">08</text>
  <text class="cond" x="232" textLength="91" lengthAdjust="spacingAndGlyphs" y="110" font-size="66" text-anchor="middle">YOU</text>
  <text class="cond fitted rival" x="505" y="110" font-size="66" text-anchor="middle"></text>
  <text class="cond num" x="679" textLength="70" lengthAdjust="spacingAndGlyphs" y="124" font-size="95" letter-spacing="-4" text-anchor="middle"></text>
 </g>
 <path d="M343 61H405L395 116H333Z" fill="#091421" stroke="#fff" stroke-width="1.8"/>
 <text x="382" y="99" font-size="29" text-anchor="middle" transform="skewX(-9)" class="block" letter-spacing="-1.3">VS</text>
 <g class="face" font-size="15" letter-spacing="1.8">
  <text x="16" y="163" class="format"></text>
  <text x="722" y="163" text-anchor="end" fill="#ffdb51" data-location></text>
 </g>
 <path d="M0 176H354V179H0Z" fill="#ffcd39"/><path d="M356 176H740V179H356Z" fill="#fff"/>
</g>
</svg>
</div>

<div id="blade"></div>
</div>
<button id="openAgain" class="icon" title="Replay the opening (I)"><svg viewBox="0 0 24 24"><path d="M4 10a8.5 8.5 0 1 1 .4 6M4 4v6h6"/></svg>Opening</button>
<button id="watch" title="Watch replay (R)"><svg viewBox="0 0 24 24"><path d="M4 10a8.5 8.5 0 1 1 .4 6M4 4v6h6"/></svg>Replay</button>
<section id="film" aria-label="Instant replay">
 <canvas id="reviewFrame"></canvas>
 <div id="filmBar"><b class="network">RRN</b><strong>REPLAY</strong><b id="filmRate"></b><span id="filmTime"></span></div>
 <button id="skipFilm" title="Skip to results (Esc)">Results</button>
 <div id="analysisBar"><span>FILM ROOM</span><b id="ruling"></b></div>
 <i id="progress"></i>
</section>
<div id="upNext"><b>INSTANT REPLAY</b><button id="toResult">Skip to results ›</button></div>
