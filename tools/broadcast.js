// FDN opening, matchup and instant replay. All timing in seconds.
(()=>{
 'use strict';
 const svgns='http://www.w3.org/2000/svg';
 const glyphs={
  F:[46,'M0 0H46V14H16V29H41V43H16V70H0Z'],
  R:[51,'M0 0H41L51 10V36L43 44H39L52 70H34L22 46H16V70H0ZM16 14V32H32L35 29V17L32 14Z'],
  A:[56,'M0 70L17 0H39L56 70H39L36 55H20L17 70ZM23 42H33L28 15Z'],
  I:[16,'M0 0H16V70H0Z'],
  M:[64,'M0 70V0H19L32 31L45 0H64V70H48V28L36 56H28L16 28V70Z'],
  U:[52,'M0 0H16V52L20 56H32L36 52V0H52V59L41 70H11L0 59Z'],
  L:[44,'M0 0H16V56H44V70H0Z'],
  D:[51,'M0 0H39L51 12V58L39 70H0ZM16 14V56H30L35 51V19L30 14Z'],
  O:[52,'M11 0H41L52 11V59L41 70H11L0 59V11ZM20 14L16 18V52L20 56H32L36 52V18L32 14Z'],
  P:[49,'M0 0H39L49 10V37L39 47H16V70H0ZM16 14V33H30L33 30V17L30 14Z']
 };
 const headline=$('engraved');
 let offset=0,team='silver';
 const gameName=$('marquee').getAttribute('aria-label');
 for(const ch of gameName.toUpperCase()){
  if(ch===' '){offset+=20;team='gold';continue}
  const [w,d]=glyphs[ch],piece=document.createElementNS(svgns,'path');
  piece.setAttribute('d',d);piece.setAttribute('transform','translate('+offset+' 0)');
  piece.setAttribute('fill','var(--'+team+',currentColor)');
  piece.setAttribute('stroke','var(--edge-'+team+',currentColor)');
  headline.appendChild(piece);offset+=w+(ch==='L'?4:7.75);
 }
 headline.setAttribute('transform','scale('+(604/(offset-7.75))+' 1)');
 const metal=document.querySelector('.metal-face');
 metal.style.cssText='--silver:url(#platinum);--gold:url(#champagne);--edge-silver:#fff;--edge-gold:#ffe4ad';
 headline.ownerSVGElement.querySelectorAll('use[href="#engraved"]').forEach((use,i)=>{
  if(i<2)use.style.cssText='color:'+(i?'#4c4c47':'#09121a')+';--gold:currentColor'
 });

 const body=document.body,art=$('marquee'),title=art.querySelector('.cup'),head=art.querySelector('.head');
 $('lower').prepend(art);
 $('captions').before($('film'));
 document.querySelector('.controls').prepend($('openAgain'));
 $('go').after($('watch'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fraction=(s,a,b)=>clamp((s-a)/(b-a),0,1);
 const ease=x=>x*x*(3-2*x);
 const size=(el,n)=>{el.removeAttribute('textLength');el.removeAttribute('lengthAdjust');
  if(el.getComputedTextLength()>n){el.setAttribute('textLength',n);el.setAttribute('lengthAdjust','spacingAndGlyphs')}};
 function updateRank(){
  const {rank,difficulty}=scoutingRank(opponent.id,mode);
  const seed='No. '+rank+' seed';
  $('rivalName').dataset.seed=seed;
  head.querySelector('.seed').textContent=seed;
  head.querySelector('.difficulty').textContent=difficulty;
  return {rank,difficulty}
 }
 function fitMatch(){
  const name=head.querySelector('.rival');
  name.textContent=opponent.name.toUpperCase();size(name,168);
  head.querySelector('.num').textContent=opponent.id;
  head.querySelector('.format').textContent=$('courseName').textContent.toUpperCase();
  const notes=head.querySelector('.notes'),{rank,difficulty}=updateRank();
  notes.textContent=$('scout').textContent;
  head.querySelector('[data-location]').textContent=down()?'BOTTOM SEAL  ↓':'←  LEFT SEAL';
  $('explain').textContent=tv.instruction;
  $('meters').replaceChildren();
  for(const [i,p] of racers.entries())for(let j=0;j<7;j++){
   const rect=document.createElementNS(svgns,'rect');
   rect.setAttribute('x',(i?505:232)-52+j*15);rect.setAttribute('y','119');
   rect.setAttribute('width','12.6');rect.setAttribute('height','7.3');
   rect.setAttribute('opacity',j<p.m?1:.17);$('meters').append(rect)
  }
  art.setAttribute('aria-label','Rush Hour Cup. '+gameName+'. You start with two. '+opponent.name+', number '+rank+' seed. '+difficulty+' matchup. Starts with '+opponent.water+'. '+notes.textContent)
 }
 let introId,entryAt;
 function openPose(s){
  const inLogo=1-Math.pow(1-fraction(s,0,.43),3);
  const slide=ease(fraction(s,1.88,2.36)),wipe=ease(fraction(s,2.31,2.77));
  const small=innerWidth<660,wide=innerWidth>innerHeight*1.42;
  const start=small?1:wide?1.16:1.06,end=small?.86:.625;
  // Same crest, same anchor. Lift the title to clear the starting grid.
  const scale=(start*(1-slide)+end*slide)*(.945+.055*inLogo);
  title.style.transform='translateY('+((1-slide)*123+(1-inLogo)*9)+'%) scale('+scale+')';
  title.style.opacity=inLogo;
  head.style.clipPath=wipe===1?'none':'polygon(-5% -5%,'+(wipe*116-6)+'% -5%,'+(wipe*116-11)+'% 105%,-5% 105%)';
  head.style.opacity=wipe>0?1:0;
  $('blade').style.left=wipe*116-9+'%';$('blade').style.opacity=wipe>0&&wipe<1?1:0;
  // A single glint on the engraved lettering.
  title.style.filter=s>.38&&s<1.21?'brightness('+(1+.13*Math.sin((s-.38)*3.785))+')':'none'
 }
 function openTitle(immediate=false){
  cancelAnimationFrame(introId);
  fitMatch();entryAt=performance.now();
  function step(now){
   if(state!=='ready')return;
   const s=(now-entryAt)/1000;openPose(s);
   if(s<2.8)introId=requestAnimationFrame(step)
  }
  if(immediate||reduced.matches){openPose(3);return}
  openPose(0);introId=requestAnimationFrame(step)
 }
 $('openAgain').onclick=()=>openTitle();
 // Record a short lead-in, then keep only candidate plays. A frame owns its
 // poses and trails. Replaying it never advances the clock or calls the race.
 const review=$('reviewFrame'),pencil=review.getContext('2d');
 const maxGlassSide=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 const capture=new Map(),replayBags=new Map(),lastReplay=new Map();
 let ring=[],clip=null,reviewing=false,leader=-1;
 let replayId=0,waitId=0,age=0,startAt=0,glassKey='',resultAt=0;
 const holdAt=2.2;
 let lastFilmTime=-Infinity,lastPose=null,lastSettle=0;
 function pose(){
  return {elapsed,travel,braking,state,settle,
   beads:beads.filter(b=>!b.taken).map(({s,l})=>({s,l})),
   racers:racers.map(p=>({...p,residue:p.residue.filter(r=>!r.gone).map(r=>r.slice())}))}
 }
 function save(kind,winner,details={}){
  const key=kind==='merge'?kind:kind+winner;
  capture.set(key,{kind,winner,time:elapsed,frames:ring.slice(),...details})
 }
 function contact(p,b){
  const i=p===racers[0]?0:1;
  if(b.volume){
   save('merge',i,{counts:racers.map(r=>r.m)});
  }else if(p.m<7&&elapsed>1.4&&!capture.has('merge')){
   if(p.m===6){
    if(i!==0||!pressed.has('cling'))save('streak',i,{drop:[b.s,b.l],from:p.m})
   }else if(pace()>.6)save('pickup',i,{drop:[b.s,b.l],from:p.m})
  }
 }
 function record(){
  const both=racers[0].live&&racers[1].live;

  // Once the merge is safely on tape there is no more play to select.
  const merged=capture.get('merge');
  if(merged&&elapsed>merged.time+1.8&&state!=='done')return;
  const diff=racers[0].s-racers[1].s;
  const front=diff>0?0:diff<0?1:leader;
  if(both&&leader>=0&&front!==leader&&elapsed>3)save('pass',front);
  leader=front;
  const snapshot=pose();
  ring.push(snapshot);if(ring.length>198)ring.shift();
  for(const play of capture.values())if(elapsed-play.time<=1.8)play.frames.push(snapshot);
  if(state==='done')prepareReview()
 }
 function frameAt(play,t){
  return play.frames.findLast(f=>f.elapsed<=t+.00001)||play.frames[0]
 }
 function chooseMoment(){
  const tie=lastCall==='tie',timeout=lastCall==='void';
  const winner=timeout?Math.max(0,leader):['win','winSolo'].includes(lastCall)?0:1;
  const finish={kind:'finish',time:elapsed,frames:ring.slice(),winner,tie};
  const merge=capture.get('merge');
  if(merge)return merge;
  if(!timeout&&(tie||Math.abs(racers[0].s-racers[1].s)<5))return finish;
  const pass=capture.get('pass'+winner),burst=capture.get('streak'+winner);
  // A genuine pass has a visible leader on both sides of the change.
  if(pass&&pass.time>elapsed*.38){
   const gap=t=>{
    const r=frameAt(pass,t).racers;return r[winner].s-r[1-winner].s
   };
   if(gap(pass.time-.57)<-.65&&gap(pass.time+.85)>.85)return pass
  }
  if(burst&&frameAt(burst,burst.time-.44).racers[winner].m===6&&
     frameAt(burst,burst.time+.28).racers[winner].run>0)return burst;
  const pickup=capture.get('pickup'+winner);
  if(pickup&&frameAt(pickup,pickup.time-.52).racers[winner].m===pickup.from)return pickup;
  return timeout?null:finish
 }
 function chooseComment(play){
  const cue='replay_'+(play.equal?'even':play.kind),specific='replay_merge_4';
  if(play.merge&&opponent.id==='44'&&play.counts[0]===4&&play.counts[1]===5&&
     lastReplay.get(cue)!==specific){lastReplay.set(cue,specific);return specific}
  let bag=replayBags.get(cue);
  if(!bag?.length){
   bag=eligible(cue).filter(k=>k!==specific);
   const roll=randomStream(newSeed());
   for(let i=bag.length-1;i>0;i--){
    const j=Math.floor(roll()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]
   }
   if(bag.at(-1)===lastReplay.get(cue))bag.unshift(bag.pop());
   replayBags.set(cue,bag)
  }
  const key=bag.pop();lastReplay.set(cue,key);return key
 }
 function prepareReview(){
  resultAt=performance.now();clip=chooseMoment();
  $('watch').hidden=!clip;
  if(!clip)return;
  const i=clip.winner,name=i?opponent.name:'You';
  clip.merge=clip.kind==='merge';
  clip.equal=clip.merge&&clip.counts[0]===clip.counts[1];
  clip.title={
   merge:clip.equal?name+(i?' was':' were')+' ahead':name+' won the merge',
   streak:name+' hit seven',pass:name+' took the lead',
   pickup:name+' picked up speed',finish:clip.tie?'Dead heat':name+' hit the seal first'
  }[clip.kind];
  const leadIn={pass:.57,streak:.44,pickup:.52,merge:.41,finish:.38}[clip.kind];
  let before=frameAt(clip,clip.time-leadIn);
  if(clip.merge&&before.racers.some((p,i)=>p.m!==clip.counts[i]))
   before=clip.frames.findLast(f=>f.elapsed<clip.time)||before;
  clip.freeze=before.elapsed;clip.still=before;
  clip.key=chooseComment(clip);
  const duration=lines[clip.key].length;
  // Cue the pencil on the analyst's first phrase. Let the film run again
  // on the second phrase, leaving time to see the actual outcome.
  clip.delay=lines[currentTake].length+.22;
  clip.voiceAt=holdAt-.16;
  clip.release=holdAt+clamp(duration*.73,3.1,3.95);
  clip.length=clip.release+4.15;
  cancelAnimationFrame(waitId);
  if(reduced.matches)return;
  body.dataset.reviewDue='';
  function wait(now){
   if(state!=='done'||reviewing)return;
   if(now-resultAt<clip.delay*1000){waitId=requestAnimationFrame(wait);return}
   delete body.dataset.reviewDue;
   if(!$('settings').open)showReview()
  }
  waitId=requestAnimationFrame(wait)
 }
 function camera(){
  const pts=clip.still.racers.map(p=>project(...point(p.s,p.l)));
  const both=clip.merge||clip.kind==='pass'||clip.tie;
  const focus=both?pts[0].map((v,i)=>(v+pts[1][i])/2):pts[clip.winner].slice();
  if(clip.drop){
   const target=project(...point(...clip.drop));
   for(let i=0;i<2;i++)focus[i]=target[i]*.75+focus[i]*.25
  }
  let zoom=clamp(Math.min(W,H)/245,1.55,3.95);
  if(both)zoom=Math.min(zoom,Math.max(1,W*.68/(Math.abs(pts[0][0]-pts[1][0])+38)),
    Math.max(1,H*.52/(Math.abs(pts[0][1]-pts[1][1])+38)));
  const w=W/zoom,h=H/zoom;
  const x=clamp(focus[0]-w*.51,0,W-w),y=clamp(focus[1]-h*.48,0,H-h);
  return {x,y,w,h,zoom,map:([u,v])=>[(u-x)*zoom,(v-y)*zoom]}
 }
 function stroke(draw,progress,width=5){
  if(progress<=0)return;
  const pts=[];
  for(let j=0;j<=100*progress;j++)pts.push(draw(j/100));
  pencil.lineCap='round';pencil.lineJoin='round';pencil.lineWidth=width;
  pencil.strokeStyle='#ffde32';pencil.beginPath();
  for(const [x,y] of pts)pencil.lineTo(x,y);
  pencil.stroke()
 }
 function circle(x,y,rx,ry,q){
  // A slightly crooked second pass over the top of the circle.
  stroke(f=>{
   const a=-1.21+f*6.88;
   return [x+rx*Math.cos(a)*(1+.047*Math.sin(3.3*a))+.07*ry*Math.sin(a),
    y+ry*Math.sin(a)*(1+.067*Math.cos(2.6*a))+.04*rx*Math.cos(a)+f*3]
  },q,5.5)
 }
 function arrow(x,y,dx,dy,q){
  const sx=x+dx,sy=y+dy,rot=Math.atan2(dy,dx);
  stroke(f=>[sx-dx*f,sy-dy*f+Math.sin(f*3.14)*9],fraction(q,0,.8),5);
  for(const bend of [-.46,.46])stroke(f=>[x+f*27*Math.cos(rot+bend),y+f*27*Math.sin(rot+bend)],fraction(q,.8,1),5)
 }
 function mark(c,now){
  const q=fraction(now,holdAt,holdAt+.88),q2=fraction(now,holdAt+.81,holdAt+1.7);
  if(q===0||now>clip.release)return;
  const frame=clip.still;
  const xy=frame.racers.map(p=>c.map(project(...point(p.s,p.l))));
  const pen=clamp(Math.min(W,H)/825,.77,1.55);
  pencil.save();pencil.globalAlpha=1-fraction(now,clip.release-.27,clip.release);
  pencil.shadowBlur=4;pencil.shadowColor='#020e177d';pencil.shadowOffsetY=3;
  pencil.scale(pen,pen);
  const coords=xy.map(pt=>pt.map(v=>v/pen));
  const width=W/pen,height=H/pen;
  if(clip.merge){
   const [a,b]=coords,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
   const rx=Math.max(75,Math.abs(a[0]-b[0])/2+67),ry=Math.max(80,Math.abs(a[1]-b[1])/2+66);
   circle(x,y,rx,ry,q);
   // Callouts use the last separate water totals, even when the winning
   // meter is already at seven on the live scoreboard.
   for(const [i,pt] of coords.entries()){
    const left=a[0]<b[0]?i===0:i===1;
    const dir=left?-1:1,up=pt[1]<y?-1:1;
    const label=(i?opponent.name.toUpperCase():'YOU');
    pencil.font='bold 23px "Helvetica Neue",Arial,sans-serif';
    const labelWidth=pencil.measureText(label).width+89;
    let bx=x+dir*(rx+137),by=pt[1]+up*51;
    if(width<790||bx<labelWidth/2+12||bx>width-labelWidth/2-12){
      bx=x+dir*85;by=y+up*(ry+83)
    }
    bx=clamp(bx,labelWidth/2+8,width-labelWidth/2-8);
    by=clamp(by,105,height-123);
    if(!q2)continue;
    pencil.save();pencil.globalAlpha*=q2;
    const angle=Math.atan2(by-pt[1],bx-pt[0]);
    const edge=12+Math.cbrt(frame.racers[i].volume)*c.zoom/pen;
    const tx=pt[0]+edge*Math.cos(angle),ty=pt[1]+edge*Math.sin(angle);
    arrow(tx,ty,bx-tx,by-ty,q2);
    pencil.translate(bx,by);
    pencil.fillStyle='#08121e';pencil.fillRect(-labelWidth/2,-23,labelWidth,46);
    pencil.fillStyle=i?'#edf4f7':'#ffd235';pencil.fillRect(labelWidth/2-46,-23,46,46);
    pencil.shadowBlur=0;pencil.shadowOffsetY=0;
    pencil.textAlign='center';pencil.fillStyle='white';
    pencil.fillText(label,-23,8);
    pencil.fillStyle='#0d1824';pencil.font='900 30px "Helvetica Neue",Arial,sans-serif';
    pencil.fillText(clip.counts[i],labelWidth/2-23,11);
    pencil.restore()
   }
  }else if(clip.drop){
   const target=c.map(project(...point(...clip.drop))).map(v=>v/pen);
   const [x,y]=target,r=6.9*c.zoom/pen+20;
   // Approach the bead from the open side, away from the recorded racer.
   const [px,py]=coords[clip.winner];
   const dx=px>x?-1:1,dy=py>y?-1:1;
   let bx=clamp(x+dx*184,86,width-86),by=clamp(y+dy*137,130,height-146);
   if(Math.hypot(bx-x,by-y)<125){
    bx=clamp(x-dx*184,86,width-86);by=clamp(y-dy*137,130,height-146)
   }
   const theta=Math.atan2(by-y,bx-x);
   const tx=x+(r+6)*Math.cos(theta),ty=y+(r+6)*Math.sin(theta);
   circle(x,y,r*1.07,r,q);
   arrow(tx,ty,bx-tx,by-ty,q2);
   pencil.globalAlpha*=q2;
   pencil.translate(bx,by);pencil.textAlign='center';
   pencil.fillStyle='#091624';pencil.fillRect(-76,-23,152,46);
   pencil.fillStyle='#ffdc3b';pencil.font='bold 28px "Helvetica Neue",Arial,sans-serif';
   pencil.fillText(clip.from+'  →  '+(clip.from+1),0,10)
  }else if(clip.kind==='pass'){
   const [x,y]=coords[clip.winner];
   const radius=Math.cbrt(frame.racers[clip.winner].volume)*c.zoom/pen+23;
   circle(x,y,radius,radius,q);
   const d=down()?(x<width*.55?1:-1):(y<height*.53?1:-1);
   if(down())arrow(x+d*(radius+6),y,115*d,-80,q2);
   else arrow(x,y+d*(radius+6),140,d*95,q2)
  }else{
   const ids=clip.tie?[0,1]:[clip.winner];
   for(const i of ids){
    const [x,y]=coords[i],r=Math.cbrt(frame.racers[i].volume)*c.zoom/pen+28;
    circle(x,y,r,r*.93,q);
    if(down())arrow(x,y-r-7,92,-106,q2);
    else arrow(x+r+6,y-10,158,-52,q2)
   }
  }
  pencil.restore()
 }
 function paint(){
  const c=camera();
  // Sharp at the current screen's backing resolution up to a 4K frame.
  // The marker is its own transparent canvas above the WebGL surface.
  const dpr=Math.min(Math.max(1,devicePixelRatio),Math.sqrt(8294400/(innerWidth*innerHeight)),maxGlassSide/Math.max(innerWidth,innerHeight));
  const rw=Math.round(innerWidth*dpr),rh=Math.round(innerHeight*dpr);
  const key=[W,H,rw,rh,scaleX,scaleY,clip.time].join('/');
  const hold=age>=holdAt&&age<clip.release;
  const time=clip.freeze+.25*(Math.min(age-holdAt,0)+Math.max(0,age-clip.release));
  const f=frameAt(clip,time);
  if(glassKey!==key||gl.canvas.width!==rw||gl.canvas.height!==rh||time<lastFilmTime){
   review.width=rw;review.height=rh;
   setGlassView(c,rw,rh,f.elapsed);
   pencil.setTransform(rw/W,0,0,rh/H,0,0);
   glassKey=key;lastFilmTime=-Infinity;lastPose=null
  }
  const settleTime=f.state==='done'?clamp(.21-(time-f.elapsed),0,.21):0;
  if(lastPose!==f||lastSettle!==settleTime){
   if(lastPose)for(const g of grains)if(g.cleared&&g.collectedAt>lastPose.elapsed&&g.collectedAt<=f.elapsed){
    const [x,y]=project(g.x,g.y),r=Math.ceil(g.r*Math.max(1,g.stretch))+1;
    base.fillRect(Math.floor(x)-r,Math.floor(y)-r,2*r+1,2*r+1)
   }
   paintWater({...f,settle:settleTime});
   lastPose=f;lastSettle=settleTime
  }
  lastFilmTime=time;
  pencil.clearRect(0,0,W,H);
  pencil.save();
  const border=down()?H-(H-seal-c.y)*c.zoom:(seal-c.x)*c.zoom;
  if(border>0){
   if(down()){pencil.translate(0,H);pencil.rotate(-Math.PI/2)}
   const span=down()?W:H;
   pencil.fillStyle='#081523';pencil.fillRect(0,0,border,span);
   pencil.fillStyle='#eef3f9';
   for(let i=0;i<span;i+=38)pencil.fillRect(border-5,i,5,18)
  }
  pencil.restore();
  mark(c,age);
  $('filmTime').textContent='00:'+f.elapsed.toFixed(2).padStart(5,'0');
  $('filmRate').textContent=hold?'FREEZE FRAME':'0.25×  SLOW MOTION';
  $('progress').style.transform='scaleX('+clamp(age/clip.length,0,1)+')';
  const v=lines[clip.key],talk=age>=clip.voiceAt&&age<=clip.voiceAt+v.length+.2;
  if(talk)say(v.who,v.text);
  $('captions').hidden=!$('cc').checked||!talk
 }
 function closeReview(restore=true){
  cancelAnimationFrame(replayId);cancelAnimationFrame(waitId);
  delete body.dataset.reviewDue;
  if(!reviewing)return;
  reviewing=false;delete body.dataset.replay;
  audio?.stopReplay?.();setGlassView();
  const closing=lines[currentTake];if(closing)say(closing.who,closing.text);
  if(restore){draw();$('captions').hidden=true}
 }
 function showReview(autoRun=true){
  if(state!=='done'||!clip)return;
  closeReview(false);reviewing=true;glassKey='';body.dataset.replay='';
  $('film').classList.toggle('bottomFinish',down()&&clip.kind==='finish');
  $('film').dataset.play=clip.kind;
  $('ruling').textContent=clip.title;
  age=0;paint();startAt=performance.now();
  if(!autoRun)return;
  audio?.replay?.(clip.key,clip.voiceAt,clip.length);
  function step(now){
   if(!reviewing)return;
   age=Math.max(0,(now-startAt)/1000);
   if(age>=clip.length){closeReview();return}
   paint();replayId=requestAnimationFrame(step)
  }
  replayId=requestAnimationFrame(step)
 }
 $('watch').onclick=()=>showReview();
 $('skipFilm').onclick=()=>closeReview();
 $('toResult').onclick=()=>closeReview();
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||$('settings').open)return;
  if((reviewing||body.hasAttribute('data-review-due'))&&[' ','Escape','Enter','p','P'].includes(e.key))closeReview();
  else if(reviewing&&e.key.toLowerCase()==='r')closeReview();
  else if(state==='ready'&&e.key.toLowerCase()==='i')openTitle();
  else if(state==='done'&&e.key.toLowerCase()==='r')showReview();
  else return;
  e.preventDefault();e.stopImmediatePropagation()
 },true);
 const resetGrid=tv.reset.bind(tv);
 tv.reset=labels=>{
  closeReview(false);ring=[];capture.clear();clip=null;leader=-1;
  resetGrid(labels);
  updateRank();
  requestAnimationFrame(()=>{if(state==='ready')openTitle(true)})
 };
 // Replay rendering is read-only with respect to the time and race result.
 window.cupBroadcast={
  get reviewing(){return reviewing},record,contact,paint,
  get highlight(){if(!clip)return null;const {kind,key,length,delay,voiceAt,release,time,freeze,counts}=clip;return {kind,key,length,delay,voiceAt,release,time,freeze,counts}},
  // A deterministic playhead for the exported broadcast preview.
  openPose(s){cancelAnimationFrame(introId);fitMatch();openPose(s)},
  reviewPose(s){if(!reviewing)showReview(false);age=s;paint()},
  closeReview
 };
 openTitle()
})();
