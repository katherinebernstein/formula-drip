'use strict';
// Change the apparent height above the glass independently of the race's
// water count, footprint and collision distances. Use the same scale for
// the incoming bead and the neck it forms during a merge.
const dropHeightScale=.80;

// Resolve intersecting static footprints once per pane size. The biggest bead
// survives. Keep the original random layout so resizing back is deterministic.
function spaceBeads(){
 const grid=new Map(),cell=18;
 for(const g of [...grains].sort((a,b)=>b.r-a.r)){
  const x=g.x*scaleX,y=g.y*scaleY,r=waterUnit()*g.r*Math.max(g.stretch,1);
  const i=Math.floor(x/cell),j=Math.floor(y/cell);
  g.covered=false;
  for(let a=i-1;a<=i+1&&!g.covered;a++)for(let b=j-1;b<=j+1;b++){
   const group=grid.get(a+4096*b);
   if(group&&group.some(s=>(s.x-x)**2+(s.y-y)**2<(s.r+r)**2)){g.covered=true;break}
  }
  if(g.covered)continue;
  const key=i+4096*j;
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push({x,y,r})
 }
}
// Indexed patches in the tangent plane. Each vertex sits on the cap's 3D
// surface. Live racers have a denser lattice so the neck of a merge can move
// independently of the incoming bead and the receding contact line.
function buildWater(gl,program,projection,optics){
 const water=program(projection+`
 layout(location=0)in vec2 grid;
 layout(location=1)in vec4 shape; // footprint centre, radius, orientation
 layout(location=2)in vec4 skin;  // strain, contact height, seed, inertia
 layout(location=3)in vec4 join;  // incoming centre relative to footprint, radius, bridge
 out vec3 position,normal;
 out float height,scale;
 float cap(vec2 p,float h){
  float d=dot(p,p),sphere=(1.+h*h)/(2.*h);
  // Continue the slope below the pane so the contact line clips smoothly.
  float edge=sqrt(max(.01,sphere*sphere-1.));
  return sqrt(max(sphere*sphere-d,edge*edge))-(sphere-h)-max(0.,d-1.)/(2.*edge);
 }
 float surface(vec2 q){
  float s=sin(shape.w),c=cos(shape.w);
  vec2 p=mat2(c,-s,s,c)*q;
  float front=p.x/skin.x;
  p.x=front+.145*skin.w*(front*front-.21);
  p.y*=sqrt(skin.x)*(1.-.185*skin.w*clamp(front,-1.,1.));
  p.y+=skin.w*.06*front*front;
  // Asymmetric pinning along the perimeter, anchored to each droplet.
  float k=skin.z;
  vec2 r=mat2(cos(k),sin(k),-sin(k),cos(k))*p;
  float wobble=.018*sin(r.x*2.7+k)*sin(r.y*3.2)+.009*sin(5.*r.x-r.y+k)+.005*sin(5.*r.y-1.2);
  p*=1.+wobble*min(1.,dot(p,p));
  float h=cap(p,skin.y)/sqrt(skin.x);
  if(join.z>.001){
   float other=cap((q-join.xy)/join.z,.68*${dropHeightScale})*join.z;
   float smoothness=max(.012,join.w*min(1.,join.z))*${dropHeightScale};
   float bridge=max(0.,smoothness-abs(h-other));
   h=max(h,other)+bridge*bridge/(4.*smoothness);
  }
  return h;
 }
 void main(){
  float pad=max(1.0,skin.x)*1.13+.46*skin.w;
  vec2 lo=min(vec2(-pad),join.xy-1.08*join.z);
  vec2 hi=max(vec2(pad),join.xy+1.08*join.z);
  vec2 q=mix(lo,hi,grid);
  float h=surface(q);
  vec2 step=vec2(.009,0.);
  vec2 grad=vec2(surface(q+step)-surface(q-step),surface(q+step.yx)-surface(q-step.yx))/.018;
  normal=normalize(vec3(-grad,1.));
  height=h;scale=shape.z;
  position=vec3(shape.xy+q*scale,max(0.,h)*scale);
  gl_Position=projectPoint(position);
 }`,optics+`
 uniform sampler2D detail;
 uniform float zoom;
 in vec3 position,normal;
 in float height,scale;
 out vec4 color;
 void main(){
  vec3 n=normalize(normal),ray=normalize(position-eye);
  // Air -> laminated glass -> water. The parallel interfaces cancel the
  // intermediate angular deviation. Refract once more at the curved free side.
  vec3 inside=refract(ray,vec3(0.,0.,-1.),1./1.333);
  float c=clamp(dot(inside,n),0.,1.);
  float tir=1.333*1.333*(1.-c*c);
  float footprint=fwidth(height),spread=fwidth(tir);
  if(height<.0002)discard;
  // A pixel can span both sides of the critical angle. Continue along
  // the tangent there instead of sampling the centre of the road texture
  // when refract() returns a zero vector.
  vec3 transmit=1.333*(inside-c*n)+n*sqrt(max(0.,1.-tir));
  vec3 bounce=reflect(inside,n);
  float radius=scale*zoom;
  float small=1.-smoothstep(42.,78.,radius);
  float band=.045+small*clamp(.95*spread,.07,.25);
  float F=.0204+.9796*pow(1.-c,5.);
  float edge=smoothstep(.99-band,.99+band,tir);
  vec3 outer=environment(transmit);
  // The bead acts as a tiny lens. Mix a sharper image of the same traffic
  // into the refracted ray without sharpening the surrounding view.
  vec2 sampleAt=.5+transmit.xy/(vec2(4.4,-2.475)*max(.03,transmit.z));
  vec4 direct=texture(detail,sampleAt);
  float inFrame=1.-smoothstep(.40,.49,max(abs(sampleAt.x-.5),abs(sampleAt.y-.5)));
  vec3 detailColor=direct.rgb/max(.03,direct.a);
  float clarity=mix(.23,.075,small)*inFrame*direct.a*smoothstep(3.,12.,scale);
  outer=mix(outer,min(vec3(1.06),detailColor*detailColor/.09),clarity);
  // In the band of total internal reflection the lens sees the dark cabin,
  // the window trim and a reflection of the overcast sky.
  vec3 inner=mix(vec3(.055,.078,.089),vec3(.19,.235,.253),smoothstep(-.18,.7,-bounce.y));
  float window=smoothstep(.43,.87,bounce.y)*smoothstep(-.63,.38,bounce.z);
  inner+=vec3(.32,.34,.35)*window;
  // In a small image of a bead the dark return from the cabin shares
  // pixels with the lit pane and diffuse sky. Keep the macro detail.
  vec3 sky=environment(vec3(.05,-.61,.82));
  vec3 pane=environment(ray);
  vec3 fill=mix(pane,sky,.36);
  inner=mix(inner,fill,.5*small);
  vec3 col=mix(outer,inner,mix(F,1.,edge));
  col+=vec3(.093,.085,.068)*smoothstep(.0,.75,n.y)*(1.-edge);
  // Broad overcast light in the lower rim, with its colour sampled from
  // the same sky as the road. Approximate the return after internal reflection.
  float day=smoothstep(.0,.69,n.y);
  col=mix(col,sky*.85,day*edge*.84);
  float rim=smoothstep(.005,.14,height);
  col*=.99-(.15-.11*small)*(1.-rim);
  float glint=pow(max(dot(bounce,normalize(vec3(.29,-.59,-.75))),0.),14.);
  col+=vec3(1.,.97,.91)*glint*.233;
  col+=.075*pow(1.-rim,3.);
  // Let the local light through the fine drops without feathering away
  // the whole outline when a trail bead is only a couple of pixels across.
  float fine=small*smoothstep(1.5,7.,radius);
  col=mix(col,pane,.13*fine);
  float a=smoothstep(.0,max(.001,mix(.39,1.15,fine)*footprint),height);
  color=vec4(film(col,ray),a);
 }`);
 const batches=[];
 for(const n of [6,14,34,84]){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const uv=[],idx=[];
  for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
   uv.push(x/n,y/n);
   if(x<n&&y<n){
    const j=x+y*(n+1);idx.push(j,j+1,j+n+1,j+1,j+n+2,j+n+1)
   }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uv),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
  const buf=gl.createBuffer(),values=new Float32Array(12*12000);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,values.byteLength,gl.DYNAMIC_DRAW);
  for(let i=1;i<=3;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,(i-1)*16);gl.vertexAttribDivisor(i,1)
  }
  batches.push({vao,buf,values,indices:idx.length,k:0})
 }
 function add(x,y,r,a,strain,h,key,inertia=0,jx=0,jy=0,jr=0,neck=0){
  const zoom=lens.current.zoom;
  const rad=r*zoom;
  const batch=batches[rad<2.4?0:rad<7.8?1:rad<20&&!jr?2:3];
  const v=batch.values;let i=batch.k;
  v[i++]=x;v[i++]=y;v[i++]=r;v[i++]=a;
  v[i++]=strain;v[i++]=h*dropHeightScale;v[i++]=key;v[i++]=inertia;
  v[i++]=jx;v[i++]=jy;v[i++]=jr;v[i++]=neck;
  batch.k=i
 }
 function draw(frame,view,setView){
  const {racers,elapsed,settle,state,beads}=frame;
  const unit=waterUnit();
  const active=racers.filter(p=>p.live).map(p=>{
   const [x,y]=project(...point(p.s,p.l));return {p,x,y,r:unit*Math.cbrt(p.volume)}
  });
  // Grain footprints are cached in simulation units. Filtering with the
  // recorded collection time makes any instant of a replay reproducible.
  const {right,downward,forward,eye,focal,ox,oy}=view;
  function visible(x,y,r){
   const dx=x-eye[0],dy=y-eye[1],dz=-eye[2];
   const depth=dx*forward[0]+dy*forward[1]+dz*forward[2];
   if(depth<=0)return false;
   const k=focal/depth,m=2*r*k;
   const sx=ox+k*(dx*right[0]+dz*right[2]),sy=oy+k*(dx*downward[0]+dy*downward[1]+dz*downward[2]);
   return sx>=-m && sx<W+m && sy>=-m && sy<H+m
  }
  // Never draw a second outline under a drop. Compare footprints in
  // glass coordinates even when the camera is well off-axis.
  const objects=active.map(({x,y,r})=>({x,y,r}));
  for(const b of beads)if(!b.taken){
   const [x,y]=project(...point(b.s,b.l));
   if(visible(x,y,7*unit))objects.push({x,y,r:6.9*unit})
  }
  function obscured(x,y,r){
   for(const b of objects)if((b.x-x)**2+(b.y-y)**2<(b.r+r)**2)return true;
   return false
  }
  for(const g of grains){
   if(g.covered||(g.cleared&&g.collectedAt<=elapsed))continue;
   const x=offsetX+g.x*scaleX,y=offsetY+g.y*scaleY;
   if(!visible(x,y,g.r*unit)||obscured(x,y,g.r*unit))continue;
   add(x,y,g.r*unit,g.angle,g.stretch,.72+.09*Math.sin(g.angle*5.),g.angle*9)
  }
  for(const b of beads)if(!b.taken){
   const [x,y]=project(...point(b.s,b.l));
   if(!visible(x,y,7))continue;
   add(x,y,6.9*unit,1.57+.42*Math.sin(b.s),1.055+.045*Math.sin(b.s),.67+.048*Math.cos(b.l),b.l)
  }
  for(const owner of racers)for(const drop of owner.residue){
   if(drop.gone)continue;
   const [rx,ry,rr]=drop,[x,y]=project(rx,ry),r=rr*unit;
   const cover=active.find(b=>(b.x-x)**2+(b.y-y)**2<(b.r+r)**2);
   if(cover){
    if(cover.p!==owner||drop.detached)drop.gone=true;
    continue
   }
   drop.detached=true;
   if(visible(x,y,r))add(x,y,r,.6*Math.sin(rx),1.08,.68,ry)
  }
  for(const {x,y,p,r} of active){
   const now=elapsed+(state==='done'?.21-settle:0),age=now-(p.join?.at??-5);
   const speed=Math.hypot(p.vx,p.vy),moving=state==='done'?settle/.21:1;
   const lag=clamp(speed/73,0,1)*moving,reach=p.pull*moving;
   const a=Math.atan2(p.vy*scaleY,p.vx*scaleX);
   const dx=.10*reach-.052*lag;
   const cx=x+Math.cos(a)*r*dx,cy=y+Math.sin(a)*r*dx;
   let rr=r,jx=0,jy=0,jr=0,k=0;
   const ring=Math.sin(age*40)*Math.exp(-age*10);
   if(age>=0&&age<.215){
    const f=1-(1-age/.215)**2;
    const [bx,by]=project(p.join.x,p.join.y);
    rr=p.join.before*unit+(r-p.join.before*unit)*f;
    jx=(bx-cx)*(1-f)/rr;jy=(by-cy)*(1-f)/rr;
    jr=unit*p.join.r*Math.cbrt(1-f)/rr;k=.31+.48*Math.sin(f*Math.PI)
   }
   add(cx,cy,rr,a,1.03+.125*lag+.068*reach+.093*ring,.64-.028*lag-.05*ring,
       p.id==='08'?2.83:4.68,.83*lag,jx,jy,jr,k)
  }
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(water.p);setView(water);gl.uniform1i(water.u.detail,2);
  gl.uniform1f(water.u.zoom,view.zoom);
  for(const q of batches){
   if(!q.k)continue;
   gl.bindVertexArray(q.vao);gl.bindBuffer(gl.ARRAY_BUFFER,q.buf);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,q.values,0,q.k);
   gl.drawElementsInstanced(gl.TRIANGLES,q.indices,gl.UNSIGNED_SHORT,0,q.k/12);
   q.k=0
  }
  gl.disable(gl.BLEND)
 }
 return draw
}
