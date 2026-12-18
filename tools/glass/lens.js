'use strict';
// World coordinates on the outside of the passenger window. X is right,
// Y is down, Z goes out of the vehicle. The cabin is at negative Z.
function setGlassView(w=W,h=H){
 if(gl.canvas.width!==w)gl.canvas.width=w;
 if(gl.canvas.height!==h)gl.canvas.height=h;
}
// Scale the bead footprints along with the render target, independently of device DPI.
function waterUnit(){return Math.max(1,Math.min(1.42,Math.sqrt(W*H/1420000)))}
function createLens(){
 const btn=$('lens'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const ease=t=>t*t*(3-2*t),mix=(a,b,k)=>a+(b-a)*k;
 let macro=false,blend=0,drag=null,tilt=0,turn=0,intro=0,idle=0;
 let lastFrame=0,rig,manual=false;
 function sync(){
  btn.setAttribute('aria-pressed',String(macro));
  btn.querySelector('span').textContent=macro?'Wide':'Macro';
  btn.title=macro?'Return to wide view (C)':'Macro camera (C) · Drag the glass to orbit';
  btn.setAttribute('aria-label',btn.title);
  document.body.toggleAttribute('data-macro',macro);
 }
 function toggle(){
  if($('settings').open||window.cupBroadcast?.reviewing)return;
  macro=!macro;manual=false;turn=tilt=0;sync()
 }
 function bind(){
  btn.onclick=toggle;
  addEventListener('keydown',e=>{
   if(!e.metaKey&&!e.altKey&&!e.ctrlKey&&!e.repeat&&e.key.toLowerCase()==='c')toggle()
  });
  const stage=document.querySelector('main');
  stage.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag||e.target!==stage||$('settings').open||window.cupBroadcast?.reviewing)return;
   if(!macro) return;
   stage.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:rig.yaw,b:rig.pitch};
   manual=true;turn=rig.yaw;tilt=rig.pitch;document.body.dataset.orbit='';
  });
  stage.addEventListener('pointermove',e=>{
   if(drag?.id!==e.pointerId)return;
   turn=clamp(drag.a+(e.clientX-drag.x)*2.4/innerWidth,-.97,.97);
   tilt=clamp(drag.b+(e.clientY-drag.y)*1.25/innerHeight,-.48,.48);
   if(state!=='running')draw()
  });
  stage.addEventListener('lostpointercapture',()=>{drag=null;delete document.body.dataset.orbit});
 }
 function reset(){
  macro=false;blend=0;manual=false;turn=tilt=0;intro=reduce.matches?0:1;idle=0;sync()
 }
 function animate(now){
  const dt=Math.min(.08,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
  const prev=blend+intro;
  blend=reduce.matches?+macro:clamp(blend+(macro?dt:-dt)*1.6,0,1);
  if(state==='ready')idle+=dt;
  else intro=Math.max(0,intro-dt*1.05);
  return prev!==blend+intro||(!reduce.matches&&state==='ready'&&!manual&&idle<9);
 }
 function view(x,y,zoom,yaw,pitch,ox=.5,oy=.5){
  const focal=Math.max(W*.96,H*1.22),d=focal/zoom;
  const s=Math.sin(yaw),c=Math.cos(yaw),u=Math.sin(pitch),v=Math.cos(pitch);
  const right=[c,0,-s],downward=[-s*u,v,-c*u],forward=[s*v,u,c*v];
  const eye=[x-d*forward[0],y-d*forward[1],-d*forward[2]];
  return rig={eye,right,downward,forward,focal,zoom,yaw,pitch,ox:ox*W,oy:oy*H};
 }
 function screen(x,y,z=0){
  const {eye:e,right:r,downward:b,forward:f,focal,ox,oy}=rig;
  x-=e[0];y-=e[1];z-=e[2];
  const clipZ=x*f[0]+y*f[1]+z*f[2];
  if(clipZ<=1)return [-1,-1];
  const k=focal/clipZ;
  return [ox+k*(x*r[0]+z*r[2]),oy+k*(x*b[0]+y*b[1]+z*b[2])]
 }
 function onDrop(p){return screen(...project(...point(p.s,p.l)),Math.cbrt(p.volume)*waterUnit()*.38*dropHeightScale)}
 // The starting drops sit beside a pillar. Intersect the four corner rays
 // with the pane and limit the opening pan so we never look past the door.
 // Release the inset continuously as the camera pulls back to the wide shot.
 function frameOpening(amount){
  const {eye:e,right:r,downward:b,forward:f,focal,ox,oy}=rig;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const u of [-ox/focal,(W-ox)/focal])for(const v of [-oy/focal,(H-oy)/focal]){
   const d=-e[2]/(f[2]+u*r[2]+v*b[2]);
   const x=e[0]+d*(f[0]+u*r[0]+v*b[0]),y=e[1]+d*(f[1]+u*r[1]+v*b[1]);
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);
   minY=Math.min(minY,y);maxY=Math.max(maxY,y)
  }
  // The parked grid starts just under the roof. Frame it between the
  // curved corners so the central, shallower section is the limiting edge.
  const {left,right,top,bottom}=trimInset,parked=down();
  e[0]+=clamp(0,W*(parked?.16:left)*amount-minX,W*(1-(parked?.10:right)*amount)-maxX);
  const roof=parked?.4:1-.45*amount;
  e[1]+=clamp(0,H*top*roof*amount-minY,H*(1-bottom*amount)-maxY)
 }
 function live(frame){
  const {racers,elapsed:t}=frame;
  const a=racers[0].live?racers[0]:racers[1];
  const [x,y]=project(...point(a.s,a.l)),[xx,yy]=project(...point(racers[1].s,racers[1].l));
  const desktop=innerWidth>700&&W/H>1.05;
  const opening=ease(intro)**1.5;
  const close=ease(blend);
  const drift=reduce.matches?0:Math.sin(.39*t);
  // A small lateral dolly keeps both ends of the course on screen.
  const ox=.5+.022*drift,oy=.5+(reduce.matches?0:.01*Math.sin(.64*t));
  const approach=ease(Math.min(1,idle/8));
  const fit=Math.max(1,Math.min(H*.345/(Math.abs(y-yy)+12),W*.26/(Math.abs(x-xx)+12),4.2));
  const startZoom=desktop?Math.max(1.6,fit)*(1.18-.18*approach):1.6;
  const baseZoom=mix(1,startZoom,opening);
  // Interpolate projected focus, so a dolly toward a racer at the
  // starting grid never overshoots it and loses the subject.
  const pan=1-(1-opening)/baseZoom;
  let cx=mix(ox*W,(x+xx)*.5,pan),cy=mix(oy*H,(y+yy)*.5,pan);
  const yaw=(-.21+.33*approach)*opening*(desktop&&!down()?1:.4),pitch=-.026*opening;
  const gridY=W>H?.5:innerWidth>560?.39:yy>y?.29:.37;
  const ax=mix(ox,desktop?.77:.5,opening),ay=mix(oy,gridY,opening);
  if(opening){
   view(cx,cy,baseZoom,yaw,pitch,ax,ay);
   frameOpening(opening);
   if(!close)return rig;
   cx=rig.eye[0]+rig.forward[0]*rig.focal/baseZoom;
   cy=rig.eye[1]+rig.forward[1]*rig.focal/baseZoom
  }
  const macroZoom=clamp(Math.min(W,H)/(134*waterUnit()),3.0,10);
  const zoom=mix(baseZoom,macroZoom,close),track=macroZoom*close/zoom;
  view(mix(cx,x,track),mix(cy,y,track),zoom,
   mix(yaw,manual?turn:.32+.13*drift,close),mix(pitch,manual?tilt:-.07+.06*drift,close),
   mix(ax,frame.state==='ready'&&desktop?.74:down()?.5:.58,close),
   mix(ay,frame.state==='ready'&&!desktop?.28:down()?.43:.48,close));
  rig.macro=close;
  return rig
 }
 function replay(clip,age,holdAt,reduced){
  const pp=clip.still.racers.map(p=>project(...point(p.s,p.l)));
  const first=pp[clip.winner],both=clip.merge||clip.kind==='pass'||clip.tie;
  const second=both?pp[1-clip.winner]:clip.drop?project(...point(...clip.drop)):first;
  const x=(first[0]+second[0])/2,y=(first[1]+second[1])/2;
  const gapX=Math.abs(first[0]-second[0]),gapY=Math.abs(first[1]-second[1]);
  const zoom=Math.max(1,Math.min(W*.58/(gapX+41),H*.42/(gapY+42),Math.min(W,H)/(137*waterUnit()),9.5));
  const before=reduced?0:1-ease(clamp(age/holdAt,0,1));
  const after=reduced?0:ease(clamp((age-clip.release)/4.1,0,1));
  const wide=both&&gapY>H*.22;
  return view(x,y,zoom*(1-.32*before-.15*after),(.22-.55*before+.33*after)*(wide?.4:1),
      -.085+.13*before+.12*after,clip.kind==='finish'&&!down()?.32:.51,
      clip.kind==='finish'&&down()?.65:.47)
 }
 function sealTransform(c){
  // The finish stripe shares the same projected edge as the glass.
  // Intersect camera rays with the plane in homogeneous coordinates.
  // This remains stable when one end of the seal is behind the viewer.
  const {eye:e,right:r,downward:b,forward:f,ox,oy,focal}=rig;
  const axis=down()?1:0,edge=down()?H-seal:seal,sign=down()?-1:1;
  const distance=d=>sign*((e[axis]-edge)*d[2]-e[2]*d[axis]);
  const x=distance(r),y=distance(b),l=Math.max(1e-6,Math.hypot(x,y));
  const nx=x/l,ny=y/l;
  const t=(x*(W/2-ox)+y*(H/2-oy)+distance(f)*focal)/l;
  const span=down()?W:H;
  c.translate(W*.5-t*nx,H*.5-t*ny);
  c.transform(nx,ny,-ny,nx,0,0);
  c.translate(-seal,-span*.5)
 }
 return {reset,bind,animate,live,replay,screen,onDrop,sealTransform,
  radius:p=>Math.cbrt(p.volume)*waterUnit()*rig.zoom,get close(){return rig.zoom>1.2},get current(){return rig}};
}
