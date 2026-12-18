'use strict';
// Inside the left rear door, looking out. The long upper curve follows
// the roof toward the rear pillar. The front door post is nearly upright.
// Cache the trim on its own layer, in the margins outside the racing area.
let trimKey='',trimInset;
function fitTrim(w,h,pad,finish){
 const canvas=$('trim'),vertical=down();
 const key=[w,h,pad.top,pad.bottom,pad.side,vertical,devicePixelRatio].join('/');
 if(key===trimKey)return;
 trimKey=key;
 const d=Math.min(2,Math.max(1,devicePixelRatio),3584/Math.max(w,h));
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 const c=canvas.getContext('2d');
 c.scale(canvas.width/w,canvas.height/h);
 const u=clamp(Math.min(w/1100,h/700),.56,1.45);
 const left=vertical?11*u:Math.min(5*u,finish*.16);
 const right=w-Math.min(13*u,pad.side*.35);
 const sill=h-(vertical?Math.min(4*u,finish*.15):Math.min(20*u,pad.bottom*.28));
 const rear=Math.min(pad.top*.91,h*.18),front=rear*.54;
 const roof=10*u;
 const corner=Math.min(15*u,(h-sill)*.7);
 // Safe insets for the first shot, in fractions of the glass plane. Allow
 // a couple of pixels for the curved front pillar and texture filtering.
 trimInset={left:(left+3)/w,right:(w-right+3*u+2)/w,top:(rear+2)/h,bottom:(h-sill+2)/h};
 const glass=new Path2D();
 glass.moveTo(left,rear);
 glass.bezierCurveTo(left+3*u,rear*.49,w*.16,roof+12*u,w*.48,roof);
 glass.bezierCurveTo(w*.64,roof-6*u,w*.78,roof-4*u,w*.91,roof+3*u);
 glass.bezierCurveTo(right-24*u,roof+5*u,right-5*u,roof+9*u,right-3*u,front);
 glass.quadraticCurveTo(right,h*.53,right,sill-corner);
 glass.quadraticCurveTo(right,sill,right-corner,sill);
 glass.lineTo(left+corner,sill);
 glass.quadraticCurveTo(left,sill,left,sill-corner);
 glass.closePath();
 const outside=new Path2D(glass);
 outside.rect(-1,-1,w+2,h+2);
 c.clip(outside,'evenodd');
 const gradient=(x0,y0,x1,y1,stops)=>{
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const [at,color] of stops)g.addColorStop(at,color);
  return g
 };
 // Light grey headliner in diffuse daylight. A small recess separates the
 // fabric-covered pillar from the dark rubber that touches the glass.
 c.fillStyle=gradient(0,0,w*.045,rear,[[0,'#afafab'],[.44,'#96999a'],[1,'#777f84']]);
 c.fillRect(0,0,w,h);
 const bands=[
  [22,'#a1a5a5'],[19,'#aaaeae'],[17,'#b5baba'],[15,'#939b9e'],
  [13,'#757c7f'],[11,'#565e61'],[9.5,'#2e3538'],[8,'#444b4e'],
  [6,'#535a5c'],[4.5,'#393f42'],[2,'#242a2c']
 ];
 for(const [thickness,color] of bands){
  c.lineWidth=2*u*thickness;c.strokeStyle=color;c.stroke(glass)
 }
 // A felt wiper runs straight across the top of the door card.
 if(!vertical){
  c.fillStyle=gradient(0,sill,0,h,[[0,'#22282a'],[.10,'#444b4e'],[.17,'#687174'],
    [.26,'#3f4547'],[.34,'#292f30'],[.43,'#737b7d'],[.61,'#8b9192'],[1,'#63686a']]);
  c.fillRect(0,sill,w,h-sill);
 }
 // Uneven bounce along the moulding and fine grain on the soft surfaces.
 c.fillStyle=gradient(0,0,w,h*.15,[[0,'#131c231d'],[.19,'#e1f2ff16'],
  [.55,'#1c272e1e'],[.86,'#cfebfa10'],[1,'#0b11171c']]);
 c.fillRect(0,0,w,h);
 const grain=document.createElement('canvas');
 grain.width=grain.height=128;
 const g=grain.getContext('2d'),tile=g.createImageData(128,128),roll=randomStream(975);
 for(let i=0;i<tile.data.length;i+=4){
  tile.data[i]=tile.data[i+1]=tile.data[i+2]=roll()<.53?0:255;
  tile.data[i+3]=roll()*24
 }
 g.putImageData(tile,0,0);
 c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w,h)
}

// The rubber touches the z=0 plane. Use the camera's projective transform
// on the cached texture so even a tilted shot keeps the seal on the glass.
function projectTrim(view){
 const trim=$('trim');
 // The orbit camera can pass the edge or look back across the pillar.
 // Drop the interior layer as soon as the macro shot takes over.
 if(view.macro>=.08){
  if(!trim.hidden)trim.hidden=true;
  return
 }
 if(trim.hidden)trim.hidden=false;
 if(view.macro||trim.style.opacity)trim.style.opacity=view.macro?1-view.macro/.08:'';
 if(view.zoom===1){
  if(trim.style.transform)trim.style.transform='';
  return
 }
 const {eye:e,right:r,downward:b,forward:f,ox,oy,focal}=view;
 const sx=W/innerWidth,sy=H/innerHeight;
 function column(x,y,z){
  const dot=v=>v[0]*x+v[1]*y+v[2]*z;
  const w=dot(f)/focal;
  return [(dot(r)+ox*w)/sx,(dot(b)+oy*w)/sy,0,w]
 }
 const matrix=[...column(sx,0,0),...column(0,sy,0),0,0,1,0,...column(-e[0],-e[1],-e[2])];
 trim.style.transform='matrix3d('+matrix.join(',')+')'
}
