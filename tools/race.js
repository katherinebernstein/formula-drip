'use strict';
const $=id=>document.getElementById(id), tv=window.raceTV;
const gl=$('glass').getContext('webgl2',{alpha:false,antialias:false}), ctx=$('ink').getContext('2d');
let W=1440,H=740,tag=1,seal=51;
if(!gl){$('error').hidden=false;throw Error('WebGL2 required')}
function off(w=W,h=H){const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')}
const wet=off(),base=off(),sky=off(2400,740);
let seed=72413;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function scenery(){
 const g=sky.createLinearGradient(0,0,0,740);
 [ [0,'#b3c7d7'],[.33,'#dde8ed'],[.58,'#91a5ac'],[.85,'#465c63'],[1,'#293a43'] ].forEach(([s,c])=>g.addColorStop(s,c));
 sky.fillStyle=g;sky.fillRect(0,0,2400,740);
 sky.filter='blur(30px)';
 for(let i=0;i<80;i++){
   let x=rand()*2400,h=100+rand()*270;
   sky.fillStyle=['#38545a88','#536a6faa','#30494999','#566c6888'][i%4];
   const treeWidth=42+rand()*125;for(let dx of [-2400,0,2400]){
    sky.beginPath();sky.ellipse(x+dx,505,treeWidth,h,.1,0,7);sky.fill()
   }
 }
 sky.filter='blur(12px)';sky.fillStyle='#b0b9bf95';sky.fillRect(-100,558,2600,35);
 sky.fillStyle='#162b34b0';sky.fillRect(-100,607,2600,12);
 for(let x=0;x<2400;x+=480)sky.fillRect(x+180,589,24,120);
 sky.filter='blur(21px)';
 for(let i=0;i<15;i++){sky.fillStyle=i%4?'#ffedc659':'#ffa07340';sky.beginPath();sky.arc(90+2200*rand(),380+155*rand(),10+rand()*24,0,7);sky.fill()}
 sky.filter='none'
}
scenery();
const program=gl.createProgram();
function shader(kind,code){
 const s=gl.createShader(kind);gl.shaderSource(s,'#version 300 es\n'+code);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)
}
shader(gl.VERTEX_SHADER,`out vec2 uv;
void main(){vec2 p=vec2(gl_VertexID==1 ? 2.:0.,gl_VertexID==2 ? 2.:0.);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}`)
shader(gl.FRAGMENT_SHADER,`precision highp float;
in vec2 uv;out vec4 color;uniform sampler2D film,road;uniform float travel,brake;
uniform vec4 cameraRect;
uniform float opticalScale;
vec3 world(vec2 p){
 vec2 size=vec2(textureSize(film,0));
 float aspect=size.x/size.y;
 vec3 b=texture(road,vec2(p.x*aspect*(740./2400.)+travel,clamp(p.y,.01,.99))).rgb;
 vec2 q=(p-vec2(.235,.623))*vec2(aspect,1.0);q.x=abs(q.x)-.11;
 b+=brake*vec3(.8,.08,.022)*(exp(-dot(q,q)*340.)+.34*exp(-dot(q,q)*66.));return b;
}
void main(){
 vec2 pixel=1./vec2(textureSize(film,0));
 vec2 scene=cameraRect.xy+uv*cameraRect.zw;
 float stride=max(1.,opticalScale*.49);
 vec2 u=vec2(pixel.x*stride,0.),v=vec2(0.,pixel.y*stride);
 float h=texture(film,uv).r;
 float dx=texture(film,uv+u).r-texture(film,uv-u).r;
 float dy=texture(film,uv+v).r-texture(film,uv-v).r;
 vec2 m=vec2(dx,dy)*(7.4*opticalScale/stride);vec3 n=normalize(vec3(m,1.0));
 vec3 col=world(scene);
 if(h>.002){
  vec3 lens=world(scene*.20+vec2(.42,.39)+n.xy*vec2(.58,.75));
  float rim=smoothstep(.49,.95,length(n.xy));
  lens*=1.-.69*rim;
  lens+=.36*pow(max(dot(n,normalize(vec3(.38,-.64,.82))),0.),23.);
  lens+=vec3(.71,.79,.78)*.48*pow(max(-n.y,0.),4.);
  col=mix(col,lens,smoothstep(.0,.035,h)*.98);
 }
 float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.32,78.71)))*43758.);
 color=vec4(col+(.5-grain)*.018,1.);
}`);
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
function bind(i,name,img){
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i?gl.REPEAT:gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.uniform1i(gl.getUniformLocation(program,name),i);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img.canvas)
}
bind(1,'road',sky);bind(0,'film',wet);
const uTravel=gl.getUniformLocation(program,'travel'),uBrake=gl.getUniformLocation(program,'brake');
const uRect=gl.getUniformLocation(program,'cameraRect'),uScale=gl.getUniformLocation(program,'opticalScale');
gl.uniform4f(uRect,0,0,1,1);gl.uniform1f(uScale,1);
const liveStops=[0,.28,.54,.73,.86,.96,1];
const macroStops=Array.from({length:37},(_,i)=>Math.sin(i*Math.PI/72));
let surfaceStops=liveStops;
// Change the optical field of view before rasterizing the height map. The
// rain is rebuilt from its original geometry at the new pixel density.
function setGlassView(camera=null,width=W,height=H,at=Infinity){
 surfaceStops=camera?macroStops:liveStops;
 const {x,y,w,h}=camera||{x:0,y:0,w:W,h:H};
 for(const canvas of [gl.canvas,base.canvas,wet.canvas]){
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
 }
 gl.viewport(0,0,width,height);
 gl.uniform4f(uRect,x/W,y/H,w/W,h/H);gl.uniform1f(uScale,width/w);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const layer of [base,wet])layer.setTransform(width/w,0,0,height/h,-x*width/w,-y*height/h);
 speckle(at)
}
function dome(c,x,y,r,angle=0,stretch=1){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(stretch,1);
 const g=c.createRadialGradient(0,0,0,0,0,r);
 const k=Math.min(242,26+r*15);
 for(let t of surfaceStops)g.addColorStop(t,'rgb('+Math.round(k*(1-t*t)**.65)+',0,0)');
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
// Small droplets are real, removable objects. The static canvas is a cache.
// Positions live on the glass, so a change of viewport can't bring a drop back.
let grains=[],nearby=new Map(),course;
function makeGrains(key){
 const roll=randomStream(key^0x378d495);
 grains=[];nearby.clear();
 const density=.0024;
 for(let i=0;i<2140*1850*density;i++){
  const x=roll()*2140-350,y=roll()*1850-555;
  const g={x,y,r:.6+roll()**5*3.25,angle:roll()*3,stretch:.8+roll()*.55,cleared:false};
  grains.push(g);
  const tile=Math.floor(y/48)*128+Math.floor(x/48);
  if(!nearby.has(tile))nearby.set(tile,[]);
  nearby.get(tile).push(g)
 }
}
function speckle(at=Infinity){
 base.fillStyle='black';base.fillRect(0,0,W,H);
 for(const g of grains){
  if(g.cleared&&g.collectedAt<=at)continue;
  const [x,y]=project(g.x,g.y);
  if(x>-6&&x<W+6&&y>-6&&y<H+6)dome(base,x,y,g.r,g.angle,g.stretch)
 }
}
// The specks join silently. Only the bigger pickup beads affect the meter.
function sweep(p,x,y){
 const r=Math.cbrt(p.volume)*(1+p.pull*.1);
 const dx=(r+6)/scaleX,dy=(r+6)/scaleY;
 for(let j=Math.floor((y-dy)/48);j<=Math.floor((y+dy)/48);j++)
 for(let i=Math.floor((x-dx)/48);i<=Math.floor((x+dx)/48);i++){
  const tile=nearby.get(j*128+i);
  if(!tile)continue;
  for(const g of tile){
   if(g.cleared||((x-g.x)*scaleX)**2+((y-g.y)*scaleY)**2>(r+g.r*Math.max(1,g.stretch))**2)continue;
   const [u,v]=project(g.x,g.y),pad=Math.ceil(g.r*Math.max(1,g.stretch))+1;
   base.fillRect(Math.floor(u)-pad,Math.floor(v)-pad,2*pad+1,2*pad+1);
   g.cleared=true;g.collectedAt=elapsed
  }
 }
}
// Keep the simulation, trail, and collision coordinates in the original course.
// Only the projection changes on rotation, browser resize or native full screen.
let scaleX=1,scaleY=1,offsetX=0,offsetY=0;
function project(x,y){return [offsetX+x*scaleX,offsetY+y*scaleY]}
function fitPane(){
 if(!tv){seal=down()?36:51;speckle();return}
 const {width,height}=$('glass').getBoundingClientRect();
 if(!width||!height)return;
 const density=Math.min(2.4,Math.sqrt(1420000/(width*height)),3584/Math.max(width,height));
 const wide=Math.round(width*density),tall=Math.round(height*density);
 if(W!==wide||H!==tall){
  W=wide;H=tall;
  for(const c of [$('glass'),$('ink'),base.canvas,wet.canvas]){c.width=W;c.height=H}
  gl.viewport(0,0,W,H);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,wet.canvas);
 }
 tag=clamp(Math.min(width/1330,height/690),.74,1.3)*density;
 seal=Math.round(clamp(width*.025,18,46)*density);
 const pad=tv.margins(down());
 const left=down()?pad.side*density:seal,right=pad.side*density;
 const top=pad.top*density,bottom=down()?seal:pad.bottom*density;
 scaleX=(W-left-right)/1344;scaleY=(H-top-bottom)/668;
 offsetX=left-51*scaleX;offsetY=top-(down()?36:35)*scaleY;
 speckle()
}
let priorLeader,settle=0,mode='jam',state,t,elapsed,travel,racers,beads,pressed=new Set(),last=0,bank=0,records={},said=new Set(),braking=0;
const down=()=>mode==='down',clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function point(s,l){return down()?[105+l*5.35,36+s*1.67]:[1395-s*3.36,35+l*3.04]}
function racer(id,l,m){return {id,l,m,s:0,v:0,run:0,previous:null,vx:0,vy:0,pull:0,pin:0,live:true,volume:(7.3+m*1.12)**3,join:null,residue:[],gap:0,next:5,segment:0,until:0,span:0}}
function say(who,txt){$('voice').textContent=who;$('call').textContent=txt}
const lines=window.RaceBank.lines;
let audio=null,loaded=false,round=-1,until=0,lastCall='',numberSpoken=0;
let contactAt=-1,clung=false,ahead=0,firstWater=-1;
let segment=0,heardCleveland=false,currentTake='';
const pools=window.RaceBank.pools,bags=new Map(),previous=new Map();
let choose=randomStream(newSeed());
// Deal each call once before refilling its bag. Never repeat a take across
// the shuffle boundary. Only actual calls use a draw, never a skipped cue.
// Never let a saved bag carry a line for the previous opponent into a new heat.
// Shared calls keep their history across the entire roster.
const introduced=new Set();
function eligible(cue,id=opponent.id){
 return pools[cue].filter(k=>!lines[k].rival||lines[k].rival===id)
}
function pickTake(cue){
 if(cue==='brooklyn')return cue;
 const specific=pools[cue].some(k=>lines[k].rival);
 const key=specific?cue+'-'+opponent.id:cue;
 let bag=bags.get(key);
 if(!bag?.length){
  bag=eligible(cue).filter(id=>id!=='cleveland'||!heardCleveland);
  if(!bag.length)throw Error('No eligible call for '+key);
  for(let i=bag.length-1;i>0;i--){
   const j=Math.floor(choose()*(i+1));
   [bag[i],bag[j]]=[bag[j],bag[i]]
  }
  // On the first opportunity give the announcers room to name the entrant.
  if(!bags.has(key)&&specific){
   const i=bag.findIndex(id=>lines[id].rival===opponent.id);
   if(i!==-1)bag.push(...bag.splice(i,1))
  }
  bags.set(key,bag)
 }
 if(bag.length>1&&bag.at(-1)===previous.get(cue))bag.unshift(bag.pop());
 const take=bag.pop();previous.set(cue,take);
 return take
}
function showSegment(){
 const v=lines[currentTake];
 if(!v?.segments)return;
 const age=elapsed-(until-v.length);
 while(segment+1<v.segments.length&&age>=v.segments[segment+1][0]){
  segment++;say(v.who,v.segments[segment][1])
 }
}
async function initSound(){
 try{
  // Restore mute before the title can make sound. Only the start button
  // needs to wait for the commentary and the race effects.
  audio=new RaceAudio();
  function volume(k,n){
   audio.level(k,n);
   if(k==='master'){
    if(tv){
     $('raceToggle').checked=!!n;
     $('raceControls').disabled=!n;
     tv.sound()
    }else $('sound').textContent=n?'Sound on':'Muted'
   }else{
    const el=$(k);el.value=Math.round(n*100);
    tv?.level(el)
   }
   try{localStorage.setItem('rr-volume',JSON.stringify(audio.levels))}catch{}
  }
  let prefs={};try{prefs=JSON.parse(localStorage.getItem('rr-volume')||'{}')}catch{}
  for(const k of ['booth','cabin','drops','master']){
   if(Number.isFinite(prefs?.[k]))volume(k,clamp(prefs[k],0,1));
   if(k!=='master'){
    $(k).oninput=()=>volume(k,+$(k).value/100);
    $(k).onchange=()=>$(k).blur()
   }
  }
  if(tv){
   $('raceToggle').onchange=()=>volume('master',Number($('raceToggle').checked))
  }else $('sound').onclick=()=>{volume('master',1-audio.levels.master);if(state==='running')audio.unlock()};
  await audio.ready;
 }catch(error){
  audio=null;console.warn('Playing with captions only.',error);
  $('mix').textContent='Sound unavailable on this device. Captions are on.';
  if(tv)$('sound').hidden=true
 }
 loaded=true;$('go').disabled=false;$('go').textContent='Start race'
}
// Zero is a final result or an absorption. Nothing else talks over a call.
// Use the measured clip length and leave room to hear the weather.
function call(id,priority=2){
 if(said.has(id))return false;
 if(priority && elapsed < until + (priority===1 ? .18 : 1.18))return false;
 if(priority===2&&(numberSpoken>=8||Math.max(...racers.map(p=>p.s))>349))return false;
 currentTake=pickTake(id);
 const v=lines[currentTake];
 said.add(id);lastCall=id;numberSpoken++;until=elapsed+.045+v.length;
 segment=0;say(v.who,v.segments?.[0]?.[1]||v.text);audio?.speak(currentTake);
 return true
}
function direct(a,d,w,jam,step){
 showSegment();
 // Only answer the Cleveland anecdote if it actually ran to completion.
 // Wait for the recorded sign-off. Finishes and resets still take priority.
 if(currentTake==='cleveland'){
  if(elapsed>=until+.045){call('brooklyn',0);heardCleveland=true}
  return
 }
 if(currentTake==='brooklyn'&&elapsed<until+1.18)return;
 const delta=a.s-d.s;
 const edge=d.live&&Math.abs(delta)>11?Math.sign(delta):0;
 ahead=edge===0?0:Math.sign(ahead)===edge?ahead+step*edge:step*edge;
 // A catch and its consequences have already been resolved for this tick.
 if(contactAt>=0&&elapsed-contactAt<.3)return;
 if(a.pin&&call('stuck',1))return;
 if(jam){
  const {warning,brake,stop,restart,recovery,fallS,hint}=course;
  if(t>=warning&&t<Math.min(brake,warning+.81)&&call('red',1))return;
  // Announce a pair only when it's still there, below Eight's projected line.
  if(hint&&t>=stop-.52&&t<stop-.19&&Math.abs(a.s-fallS)<6&&
     beads.filter(b=>!b.taken&&b.kind==='fall'&&b.l>a.l&&Math.abs(b.s-fallS)<4.4).length===2&&call('fall',1))return;
  if(w===0&&t<stop+.44&&!said.has('fall')&&call('down',1))return;
  if(w===0&&a.m===6&&t<restart-.38&&!said.has('six')&&!said.has('holdingSix')){
   if(pressed.has('cling'))call('holdingSix',1);
   else if(a.join&&elapsed-a.join.at>.40)call('six',1);
  }
  if(t>=restart&&t<restart+.64&&d.live&&!a.pin&&call('back',1))return;
  if(t>warning-1.10&&t<restart+recovery)return;
 }
 if(!d.live&&contactAt>=0){
  const gap=elapsed-contactAt;
  if(gap<3.8)return;
  if(clung&&gap<6.3&&call('cling'))return;
  if(gap>8&&a.s<295&&(!said.has('cling')||course.hint)&&call('solo'))return
 }
 if(a.run>1.6&&call('streak',1))return;
 if(d.live&&Math.abs(delta)<9&&Math.max(a.s,d.s)>343&&Math.max(a.s,d.s)<364&&call('duel',1))return;
 if(elapsed<4.5||elapsed<until+1.18)return;
 if(elapsed<6.5&&pressed.has('cling')&&a.s<16&&call('hold'))return;
 if(firstWater>0&&elapsed-firstWater<1.75&&a.live&&call('pair'))return;
 if(firstWater<0&&elapsed>5.8&&a.s<100&&call('miss'))return;
 if(!d.live)return;
 if(ahead>.35&&call('lead'))return;
 if(ahead<-.35&&call('rivalLead'))return;
 if(a.m===5&&a.join&&elapsed-a.join.at<1.45&&a.join.from===4&&call('heavy'))return;
 const progress=Math.max(a.s,d.s);
 if(progress>215&&progress<273&&Math.abs(delta)<5&&call('late'))return;
 if(progress>132&&progress<195&&elapsed>until+4.2&&call('quiet'))return
}
function reset(key,fixedRival){
 // A fixed matchup is used by offline exports and regression tests only.
 practice=!!entry(fixedRival);
 opponent=practice?entry(fixedRival):drawRival();
 if(!Number.isInteger(key))key=newSeed();
 audio?.stop();until=0;lastCall=currentTake='';contactAt=-1;clung=false;numberSpoken=0;
 ahead=0;firstWater=-1;
 state='ready';priorLeader=opponent.id;settle=0;t=elapsed=travel=braking=bank=0;said.clear();clearControls();
 course=conditions(key,mode==='jam');
 planRival(course);
 beads=rainLayout(course,mode==='jam');
 racers=[racer('08',course.eight,2),racer(opponent.id,course.lane,opponent.water)];
 makeGrains(key);
 const labels=down()?['←','→','left','right']:['↑','↓','up','down'];
 ['low','high'].forEach((id,i)=>{$(id).textContent=labels[i];$(id).setAttribute('aria-label','Steer '+labels[2+i])});
 if(tv)tv.reset(labels);
 else $('tip').textContent=labels[0]+' / '+labels[1]+' steer   ·   Hold Space to cling. Follow the yellow marker. Collect beads to gain speed.';
 $('try').textContent=mode==='jam'?'Race left. When traffic stops, cling to stay high or drop for water.':down()?'Race down to the bottom seal. Steer left and right to collect water.':'Race left with no traffic stops. At seven, you surge straight ahead. Cling to break out.';
 $('go').textContent=loaded?'Start race':'Loading…';
 $('record').textContent=records[mode]?'Best   '+records[mode].toFixed(2)+' s':'';
 say('Grid',down()?'First to the bottom seal wins.':'First to the left seal wins. Bigger drop eats smaller. Ties go to the leader.');
 fitPane();draw()
}
function go(){
 if(!loaded)return;
 if(state==='done'){reset();if(window.cupBroadcast)return}
 if(state==='running'){state='paused';audio?.pause();clearControls();$('go').textContent='Resume';draw();return}
 if(state==='ready'){
  startMatch();round++;audio?.start(mode,round);
  const named=!introduced.has(opponent.id)||choose()<.66;
  call(named?'intro':down()?'parked':'green',0);
  introduced.add(opponent.id);
 }else audio?.unlock();
 state='running';$('go').textContent='Pause';last=performance.now();tv?.update()
}
function finish(key,won){
 state='done';settle=.21;$('go').textContent='Race again';call(key,0);
 if(['win','winSolo','lose','loseB','tie'].includes(key))audio?.effect('seal',down()?.5:0);
 audio?.end(lines[currentTake].length);
 if(won){records[mode]=Math.min(elapsed,records[mode]||99);$('record').textContent='Best   '+records[mode].toFixed(2)+' s'}
 clearControls()
}
function join(p,b,n){
 window.cupBroadcast?.contact(p,b);
 const r=b.volume?Math.cbrt(b.volume):6.9;
 const [x,y]=point(b.s,b.l);
 p.join={at:elapsed,x,y,r,from:p.m,before:Math.cbrt(p.volume)};
 if(b.volume)audio?.effect('merge',x/1440);
 else if(p===racers[0]){
  audio?.effect('catch',x/1440);
  if(firstWater<0)firstWater=elapsed;
 }
 p.volume+=r**3;
 grow(p,n)
}
function grow(p,n){
 p.m=Math.min(7,p.m+n);
 if(p.m===7&&!p.run){if(p.id==='08'&&pressed.has('cling')){p.m=5;return}p.run=2.2}
}
function pace(){return mode==='jam'?airflow(course,t):1}
// Give each rim a separate sequence of catches, slow pulls and brief releases.
// Each cycle averages close to the course speed so the traffic pickups stay reachable.
function slip(p,step){
 if(p.until<=0){
  p.segment++;
  const k=p.segment*(p.id==='08'?2.71:opponent.rhythm)+(p.id==='08'?course.slipEight:course.slipRival);
  p.span=1.79+.48*Math.sin(k)+.32*Math.cos(3.34*k);
  p.depth=.75+.31*Math.cos(2.66*k);
  p.until+=p.span;
 }
 const phase=(1-p.until/p.span)*2*Math.PI;
 p.until-=step;
 return Math.max(0,1-p.depth*Math.cos(phase)-.125*Math.sin(phase*2));
}
function advance(p,step,dt,w,steer,cl){
  const isUp=p.id==='08'&&steer<0;
  if(p.run>0&&((p.run-=step)<=0||cl)){p.m=5;p.run=0}
  const input=p.run?0:steer;
  const release=slip(p,step);
  const f=1+(release-1)*(p.run?.18:1);
  p.pull+=((p.pin?0:clamp(1-f,0,1))-p.pull)*(1-Math.exp(-step*6));
  const v=[0,19,21,24,26,29,31,42][p.m]*w*(cl?.20:1)*(p.id==='44'&&p.s<course.warmup ? .80 : 1)*f;
  const fall=[0,12,12,18,18,26,26,34][p.m]*(1-w)*(cl?.20:1)*(1+.25*input)*(.62+.38*f);
  const vs=[0,49,49,38,38,25,25,0][p.m]*input*(cl?.75:1);
  p.v+=(vs-p.v)*(1-Math.exp(-step*8));if(p.run)p.v=0;
  if(p.pin){
   if(w>0){if(p.pin===-1)p.pin=isUp?.4:1.2;p.pin-=step;if(p.pin<=0){p.pin=0;p.l=211}}
  }else{
   p.s+=v*dt;p.l=clamp(p.l+dt*(fall+(p.v+(down()?0:.65))*w),3,217);
   if(p.l>=217&&w===0)p.pin=-1;
  }
}
function tick(step){
 raceStep(step);
 window.cupBroadcast?.record()
}
function raceStep(step){
 // The race clock, steering response, scenery and calls keep real time.
 const jam=mode==='jam',a=racers[0],d=racers[1];
 const dt=step*((jam && t>=course.stop && t<course.restart) ? .55 : .4);
 elapsed+=step;t+=dt;const w=pace();
 if(!down())travel+=w*step*.12;
 braking=jam?clamp(Math.min((t-course.warning)*4,(course.restart+.2-t)*4),0,1):0;
 audio?.move(elapsed,down()?0:w);
 const steer=Number(pressed.has('high'))-Number(pressed.has('low'));
 for(const p of racers){
  if(!p.live)continue;
  const me=p===a,cl=me?pressed.has('cling'):p.id==='12'&&w<.45&&p.l>188;
  advance(p,step,dt,w,me?steer:rivalInput(p,a,w),cl);
  const current=point(p.s,p.l);
  sweep(p,...current);
  const prev=p.previous||current,dx=current[0]-prev[0],dy=current[1]-prev[1];
  const dist=Math.hypot(dx,dy),response=1-Math.exp(-step*11);
  p.vx+=(dx/step-p.vx)*response;p.vy+=(dy/step-p.vy)*response;
  p.previous=current;p.gap+=dist;
  // Release small groups of beads on the glass, spaced by distance travelled.
  if(p.gap>=p.next&&dist>0){
   const i=p.residue.length+(me?0:123),sway=1.35*Math.sin(i*9.37+.41*i*i);
   const r=.70+1.58*(.5+.5*Math.cos(2.32*i+.86*i*i))**1.7;
   if(p.volume-r**3>6.6**3){
    p.residue.push([current[0]-dy*sway/dist,current[1]+dx*sway/dist,r]);
    p.volume-=r**3
   }
   p.gap-=p.next;
   p.next=4.2+2.8*(.5+.5*Math.cos(i*2.78))+(Math.sin(i*1.64+.23*i*i)>.64?8:0)
  }
  for(const b of beads)if(!b.taken&&Math.hypot(b.s-p.s,b.l-p.l)<4.4){
   b.taken=true;join(p,b,1)
  }
 }
 if(a.s>=400||d.s>=400){
  if(a.s>=400&&d.s>=400)return finish('tie',false);
  const winner=a.s>=400?(d.live?'win':'winSolo'):'lose';
  return finish(winner,a.s>=400)
 }
 if(d.live&&Math.hypot(a.s-d.s,a.l-d.l)<7.5){
  const even=a.m===d.m;
  const keep=even?(a.s===d.s?priorLeader==='08':a.s>d.s):a.m>d.m;
  if(!keep){
   a.live=false;join(d,a,a.m);
   return finish(even?'evenLoss':'eaten',false)
  }
  d.live=false;clung=pressed.has('cling');contactAt=elapsed;
  // Save the pre-merge facts. After join() the meter can drop back to five.
  const sixFive=d.id==='44'&&jam&&w===0&&clung&&a.m===6&&d.m===5&&d.l<a.l;
  join(a,d,d.m);
  // The long two-person exchange is a single choice in the six-five pool.
  // Retire it once it runs so later meetings call the play differently.
  call(sixFive?'sixMerge':even?'evenWin':'gulp',0)
 }
 if(a.s!==d.s)priorLeader=a.s>d.s?a.id:d.id;
 if(elapsed>=55)return finish('void',false);
 direct(a,d,w,jam,step);
}
// Replays pass recorded frames through the same shader as live racing.
function paintWater({racers,beads,elapsed,travel,braking,state,settle}){
 wet.save();wet.resetTransform();wet.drawImage(base.canvas,0,0);wet.restore();
 wet.globalCompositeOperation='lighter';
 for(let b of beads)if(!b.taken)dome(wet,...project(...point(b.s,b.l)),6.9,Math.sin(b.s),1.10);
 const now=elapsed+(state==='done'?.21-settle:0);
 // Paint every trail below every racer. Once a detached bead is swept
 // up it stays gone, even after the other racer has been absorbed.
 const bodies=racers.filter(p=>p.live).map(p=>{
  const [x,y]=project(...point(p.s,p.l));return {p,x,y,r:Math.cbrt(p.volume)}
 });
 for(const owner of racers)for(const drop of owner.residue){
  if(drop.gone)continue;
  const [rx,ry,rr]=drop,[tx,ty]=project(rx,ry);
  const cover=bodies.find(b=>(b.x-tx)**2+(b.y-ty)**2<(b.r+rr)**2);
  if(cover){
   if(cover.p!==owner||drop.detached)drop.gone=true;
   continue
  }
  drop.detached=true;dome(wet,tx,ty,rr)
 }
 for(const {p,x,y,r} of bodies){
  const angle=Math.atan2(p.vy*scaleY,p.vx*scaleX),speed=Math.hypot(p.vx,p.vy);
  // During a hold stretch only the leading edge. As the head slips, the rear lags.
  const moving=state==='done'?settle/.21:1;
  const lag=r*.17*clamp(speed/66,0,1)*moving,reach=r*.10*p.pull*moving;
  const b=p.join;
  let rest=r;
  if(b&&now-b.at<.16){
   const f=1-(1-(now-b.at)/.16)**3;
   const [bx,by]=project(b.x,b.y);
   const xx=x+(bx-x)*(1-f),yy=y+(by-y)*(1-f);
   rest=b.before+(r-b.before)*f;
   dome(wet,xx,yy,b.r*(1-.87*f));
   dome(wet,(x+xx)/2,(y+yy)/2,Math.min(rest,b.r)*.65*(1-f)+.01);
  }
  // A continuous surface, even if a pickup or a trail is underneath.
  const cx=x+(reach-lag)*Math.cos(angle),cy=y+(reach-lag)*Math.sin(angle);
  wet.save();wet.beginPath();wet.ellipse(cx,cy,rest+reach+lag,rest,angle,0,2*Math.PI);wet.clip();
  wet.globalCompositeOperation='source-over';
  dome(wet,cx,cy,rest,angle,1+(reach+lag)/rest);
  wet.restore();
 }
 wet.globalCompositeOperation='source-over';
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,wet.canvas);
 gl.uniform1f(uTravel,travel);gl.uniform1f(uBrake,braking);gl.drawArrays(gl.TRIANGLES,0,3);
}
function draw(){
 if(window.cupBroadcast?.reviewing){window.cupBroadcast.paint();return}
 const a=racers[0],w=pace(),jam=mode==='jam';
 for(const p of racers)if(p.live)sweep(p,...point(p.s,p.l));
 paintWater({racers,beads,elapsed,travel,braking,state,settle});
 ctx.clearRect(0,0,W,H);
 ctx.save();if(down()){ctx.translate(0,H);ctx.rotate(-Math.PI/2)}
 const end=seal,span=down()?W:H;
 ctx.fillStyle='#0b1720';ctx.fillRect(0,0,end,span);
 ctx.fillStyle='#4c606d';ctx.fillRect(end-6,0,2,span);
 for(let i=0;i<span;i+=22){ctx.fillStyle='#d2dde6';ctx.fillRect(end-2,i,2,10)}
 ctx.translate(tv?(end-4)*.5:end-(down()?23:14),span*.5);
 ctx.rotate(down()?Math.PI/2:-Math.PI/2);ctx.fillStyle='#fff';ctx.textAlign='center';
 ctx.font='bold '+(tv?Math.min(15*tag,seal*.54):17)+'px monospace';
 if(tv)ctx.textBaseline='middle';
 ctx.fillText('F I N I S H',0,0);ctx.restore();
 for(const p of racers)if(p.live){
  let [x,y]=project(...point(p.s,p.l)),me=p===a;
  if(tv&&$('settings').open){
   const panel=$('settings').getBoundingClientRect();
   if((x+65*tag)*innerWidth/W>panel.left&&(y+58*tag)*innerHeight/H>panel.top&&
      (y-58*tag)*innerHeight/H<panel.bottom)continue
  }
  let z=y<80*tag?1:-1;
  // On a short window the tags can collide before the drops do.
  const other=racers[me?1:0];
  const near=tv?Math.abs(p.s-other.s)*3.36*scaleX<52*tag&&Math.abs(p.l-other.l)*3.04*scaleY<78*tag:
   Math.abs(p.s-other.s)<17&&Math.abs(p.l-other.l)<32;
  if(!down()&&other.live&&near){
   z=p.l>other.l?1:-1;
   if(y<66*tag)z=1;if(y>H-64*tag)z=-1;
  }
  if(tv&&!down()&&p.l<27)z=1;
  ctx.save();ctx.translate(x,y);ctx.scale(tag,tag);
  if(me&&pressed.has('cling')){ctx.strokeStyle='white';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.stroke()}
  const side=down()||mode==='jam'&&w<.65&&x<W-85*tag;
  if(side){
   z=me?1:-1;
   if(x<72*tag)z=1;if(x>W-72*tag)z=-1;
   ctx.rotate(-Math.PI/2)
  }
  ctx.fillStyle=me?'#ffcf36':'#151b22';
  ctx.beginPath();ctx.moveTo(-8,29*z);ctx.lineTo(0,20*z);ctx.lineTo(8,29*z);ctx.fill();
  if(side){ctx.rotate(Math.PI/2);ctx.translate(48*z,0);z=0}
  ctx.beginPath();ctx.roundRect(-19,43*z-13,38,26,1);ctx.fill();
  ctx.fillStyle=me?'#0f2532':'#fff';ctx.font='bold 19px "DIN Alternate", Arial, sans-serif';ctx.textAlign='center';ctx.fillText(p.id,0,43*z+7);ctx.restore()
 }
 const action=a.pin?'SILL':a.run?'STREAK':pressed.has('cling')?'CLING':'';
 if(tv)tv.update(action);
 else $('water').textContent='08  '+a.m+'/7   '+action+(racers[1].live?'   ·   '+opponent.id+' '+opponent.name+'  '+racers[1].m+'/7':'');
 $('car').textContent=state==='done'?'Result':state==='paused'?'Paused':down()?'Parked ↓':jam&&t>=course.warning&&t<course.brake?'Brake lights':w===0?'Stopped ↓':w<1?(t<course.stop?'Braking':'Restart'):'Freeway ←';
 $('time').textContent=tv?'00:'+elapsed.toFixed(2).padStart(5,'0'):elapsed.toFixed(2)+' s';
 if(tv)tv.clock($('time').textContent);
 for(let id of ['low','high','cling'])$(id).classList.toggle('active',pressed.has(id))
}
function flow(now){
 if(state==='running'){
  bank+=Math.min(.10,(now-last)*.001);
  while(bank>=1/120&&state==='running'){tick(1/120);bank-=1/120}
  draw()
 }
 if(state==='done'&&settle>0){settle=Math.max(0,settle-(now-last)*.001);draw()}
 last=now;requestAnimationFrame(flow)
}
$('go').onclick=go;$('reset').onclick=reset;
const modes=document.querySelectorAll('[data-mode]');
for(let b of modes)b.onclick=()=>{
 if(tv&&mode===b.dataset.mode)return;
 mode=b.dataset.mode;for(let other of modes)other.setAttribute('aria-pressed',String(other===b));reset()
};
function key(k){if(k===' ')return 'cling';return (down()?{ArrowLeft:'low',ArrowRight:'high',a:'low',d:'high'}:{ArrowUp:'low',ArrowDown:'high',w:'low',s:'high'})[k]}
// A finger, a mouse and a physical key may hold the same action together.
const held=new Map();
function clearControls(){held.clear();pressed.clear()}
function holdControl(source,action){
 held.set(source,{action,start:performance.now()});pressed.add(action)
}
function releaseControl(source,tap=false){
 const input=held.get(source);
 if(!input)return;
 held.delete(source);
 // Give even a click between animation frames a short, visible steering input.
 const remaining=70-(performance.now()-input.start);
 if(tap&&remaining>0){
  const pulse=Symbol();held.set(pulse,input);
  setTimeout(()=>releaseControl(pulse),remaining);
  return
 }
 for(const other of held.values())if(other.action===input.action)return;
 pressed.delete(input.action)
}
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(tv?.key(e))return;
 if(e.target.matches('input[type=range]')&&e.key!==' '&&e.key!=='Escape')return;
 if(e.key==='Escape'&&state==='running'){go();return}
 const focused=(e.key==='Enter'||e.key===' ')?e.target.dataset?.action:null;
 const k=focused||key(e.key);
 if(!k)return;
 e.preventDefault();
 if(state==='running'&&!e.repeat)holdControl(e.code||e.key,k);
 else if(k==='cling'&&!e.repeat)go()
});
addEventListener('keyup',e=>releaseControl(e.code||e.key));
addEventListener('blur',()=>{if(state==='running')go()});
for(const b of document.querySelectorAll('#pads button,[data-action]')){
 const action=b.dataset.action||b.id;
 b.onpointerdown=e=>{
  if(state!=='running'||e.button!==0)return;
  e.preventDefault();b.setPointerCapture(e.pointerId);holdControl(e.pointerId,action)
 };
 b.onpointerup=e=>releaseControl(e.pointerId,true);
 b.onlostpointercapture=b.onpointercancel=e=>releaseControl(e.pointerId);
 b.onclick=e=>{
  if(e.detail!==0||state!=='running')return;
  const source=Symbol();holdControl(source,action);releaseControl(source,true)
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&state==='running')go()
});
if(tv){
 tv.init();
 const viewObserver=new ResizeObserver(()=>{fitPane();draw()});
 viewObserver.observe($('glass'))
}
reset();requestAnimationFrame(flow);
initSound();
