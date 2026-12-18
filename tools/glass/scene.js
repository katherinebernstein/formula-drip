'use strict';
// A moving freeway in metres. Render the view from the lens into an oversized
// perspective frustum. Water can refract details outside the main view.
function buildFreeway(gl,program,texture) {
 const roll=randomStream(2817),data=[];
 const WIDE=768,TALL=432;
 let motion=0,material=0;
 function face(a,b,c,d,color,shade=1){
  const col=color.map(v=>v*shade);
  for(const v of [a,b,c,a,c,d])data.push(...v,...col,motion,material)
 }
 function box(x,y,z,w,h,l,color,top=w,shift=0){
  const corners=(y,w,s)=>[[x+s-w/2,y,z-l/2],[x+s+w/2,y,z-l/2],[x+s+w/2,y,z+l/2],[x+s-w/2,y,z+l/2]];
  const [a,b,c,d]=corners(y+h/2,w,0),[e,f,g,j]=corners(y-h/2,top,shift);
  face(a,b,f,e,color,.86);face(b,c,g,f,color,.68);face(a,d,j,e,color,.78);
  face(e,f,g,j,color,1.18);face(a,b,c,d,color,.63)
 }
 // Three-dimensional, irregular overlapping tree crowns catch the overcast sky.
 function crown(x,y,z,r,shade){
  let prev;
  for(let j=0;j<=4;j++){
   const ring=[],angle=j*Math.PI/4;
   for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7+j*.22,l=r*(.83+.35*roll())*Math.sin(angle);
    ring.push([x+Math.cos(a)*l,y-r*Math.cos(angle)*(1.05+.23*roll()),z+Math.sin(a)*l])
   }
   if(prev)for(let i=0;i<7;i++){
    const k=(i+1)%7;
    face(prev[i],prev[k],ring[k],ring[i],[.135,.212,.196],shade*(1.22-j*.09)*(.78+.42*roll()))
   }
   prev=ring
  }
 }
 // World objects repeat well outside the visible frustum, at different depths.
 const steel=[.38,.43,.46],wet=[.22,.265,.30],pole=[.20,.265,.28];
 material=1;box(0,1.53,9,500,.07,20,wet);material=0;
 for(let i=-33;i<33;i++){
  const x=i*6.4;
  box(x,1.482,2.15,2.8,.01,.12,[.68,.69,.66]);
  box(x,.92,7,.11,1,.22,steel);
  box(x,.75,6.87,.15,.10,.035,[.88,.75,.52]);
  if(i%4===0){
   box(x+.41,-2.4,10.8,.155,8,.155,pole,.105);
   box(x+.41,-6.40,9.6,.105,.1,2.5,pole);
   box(x+.41,-6.36,8.16,.25,.13,.94,steel);
   material=2;box(x+.41,-6.25,8.16,.24,.06,.73,[1,.84,.54]);material=0
  }
 }
 box(0,1.475,5.91,500,.015,.11,[.63,.63,.58]);
 box(0,1.37,7,500,.46,.62,[.32,.35,.35]);
 box(0,.83,6.82,500,.27,.18,[.36,.412,.442]);
 box(0,.69,6.8,500,.052,.25,[.62,.68,.70]);
 box(0,.94,6.8,500,.044,.25,[.21,.27,.31]);
 for(let i=0;i<48;i++){
  const h=3+roll()*16;
  box(i*8-183,1-h/2,78+roll()*25,7+roll()*7,h,7,[.38,.43,.46])
 }
 for(let i=0;i<102;i++){
  const x=i*3.65-186,z=25+roll()*25,h=1.06+roll()*3.6+1.38*Math.cos(.19*x);
  box(x,.2-h*.29,z,.34,h*.9,.4,[.17,.20,.2]);
  for(let j=0;j<4;j++)crown(x+roll()*5-2.5,-h+roll()*2,z+roll()*2,1.22+roll()*2.1,.62+roll()*.63);
 }
 // Separate traffic lanes, emissive tail lamps and a strip of light on the wet road.
 function car(x,z,paint){
  const dark=[.078,.103,.117],glass=[.19,.245,.28],tire=[.048,.058,.063];
  box(x,1.31,z,4.36,.15,1.82,dark);
  box(x,.97,z,4.7,.57,1.89,paint,4.42,.015);
  box(x-.15,.41,z,3.52,.58,1.71,glass,2.14,-.25);
  box(x-.4,.113,z,2.18,.07,1.67,paint,1.86);
  box(x-.38,.413,z-.86,.095,.59,.025,dark);
  box(x+.97,.64,z-.98,.21,.13,.16,paint);
  box(x,.72,z-.951,4.21,.028,.022,steel);
  for(let s of [-1,1]){
   for(let j=0;j<16;j++){
    const x0=x+s*1.48,u=j*Math.PI/8,v=u+Math.PI/8;
    for(const [r,c] of [[.339,tire],[.21,steel],[.16,dark]]){
     const l=z-.992+r*.05,m=[x0,1.16,l];
     face(m,[x0+Math.cos(u)*r,1.16+Math.sin(u)*r,l],[x0+Math.cos(v)*r,1.16+Math.sin(v)*r,l],m,c)
    }
   }
  }
  material=2;box(x+2.155,.826,z-.933,.39,.123,.095,[1,.94,.78]);
  material=3;box(x-2.155,.805,z-.94,.36,.172,.09,[1,.045,.009]);
  box(x-2.08,.72,z-.948,.47,.055,.11,[1,.081,.02]);
  material=4;box(x-2.18,1.47,z-1.3,.26,.013,1.08,[1,.21,.086]);material=0;
 }
 motion=1;car(3.72,4.55,[.36,.405,.44]);
 motion=2;car(-8.8,4.3,[.58,.61,.61]);
 motion=3;car(-3.95,10.6,[.22,.28,.31]);
 motion=4;car(9,12.4,[.62,.65,.65]);
 const scene=program(`
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 pigment;
 layout(location=2)in vec2 attributes;
 uniform vec3 pupil;
 uniform float distanceAlong,stopLight;
 out vec3 rgb;
 out float kind;
 out vec3 coord;
 void main(){
  vec3 p=pos;float car=attributes.x;kind=attributes.y;
  float dx=distanceAlong;
  if(car==1.)dx=1.21*sin(distanceAlong*.077+.4)+distanceAlong*.045;
  if(car==2.)dx=distanceAlong*.027;
  if(car==3.)dx=3.8*sin(distanceAlong*.102);
  if(car==4.)dx=distanceAlong*.32;
  p.x-=dx;
  if(car==1.)p.x-=(.19+sin(distanceAlong*.077+.4)*.16)*stopLight;
  if(car==4.)p.x+=floor((dx+4.)/47.)*47.;
  coord=p;vec3 q=p-pupil;
  gl_Position=vec4(q.x/2.2,-q.y/1.2375,1.001601*q.z-.40032,q.z);
  float fog=1.-exp(-length(q)*.0105);
  rgb=mix(pigment,vec3(.72,.79,.82),fog);
  if(kind==2.)rgb=pigment*1.48;
  if(kind==3.)rgb=pigment*(0.66+stopLight*5.1);
  if(kind==4.)rgb=mix(vec3(.29,.31,.32),pigment*vec3(1.1,.63,.53),.16+stopLight*.62);
 }`,`
 in vec3 rgb,coord;in float kind;
 out vec4 color;
 void main(){
  vec3 c=rgb;
  if(kind==1.)c+=.055*sin(coord.z*6.)+.04*sin(1.7*coord.x+2.*sin(coord.z*3.4));
  // Encode bright sources so that highlights survive the lens blur.
  color=vec4(sqrt(max(c,0.)*.09),1.);
 }`);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(let j=0;j<3;j++){
  gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j===2?2:3,gl.FLOAT,false,32,j*12)
 }
 const count=data.length/8;data.length=0;
 const full=gl.createVertexArray();
 const blur=program(`
 out vec2 uv;
 void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);}`,`
 in vec2 uv;uniform sampler2D image,depth;
 out vec4 color;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.21,96.3)))*5431.35);}
 float soft(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
  float dist=.20016/max(.0008,1.0008-texture(depth,uv).r);
  float rad=clamp(1.-.58/dist,.72,1.)*7.8;
  vec2 p=(uv-.5)*vec2(11.,6.18);
  float cloud=soft(p*2.)*.55+soft(p*4.)*.25+soft(p*9.)*.14+soft(p*16.)*.06;
  vec3 sky=mix(vec3(.89,.91,.91),vec3(.46,.591,.684),clamp(p.y*.66+.46*cloud-.17,0.,1.));
  sky+=.085*(cloud-.5);
  vec3 sum=vec3(0);
  vec2 dir=vec2(1.,0.);
  for(int i=0;i<48;i++){
   float t=(float(i)+.5)/48.;
   vec2 duv=dir*(sqrt(t)*rad)/vec2(768.,432.);
   vec4 a=texture(image,uv+duv);
   sum+=a.a>.5?a.rgb*a.rgb/.09:sky;
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  color=vec4(sum/48.,1.);
 }`);
 function target(withDepth){
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  const image=texture(WIDE,TALL);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);
  const depth=withDepth?texture(WIDE,TALL,true):null;
  if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot allocate road buffer');
  return {f,image,depth}
 }
 // Resolve the bokeh with a short tent filter. This removes sampling
 // bands on thin poles while retaining the shape of the tail lights.
 const resolve=program(`
 out vec2 uv;
 void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);}`,`
 in vec2 uv;uniform sampler2D image;
 out vec4 color;
 void main(){
  vec2 r=vec2(1.34/768.,1.34/432.);
  vec3 c=texture(image,uv).rgb*4.;
  c+=2.*(texture(image,uv+r.xy*vec2(1,0)).rgb+texture(image,uv-r.xy*vec2(1,0)).rgb+
         texture(image,uv+r.xy*vec2(0,1)).rgb+texture(image,uv-r.xy*vec2(0,1)).rgb);
  c+=texture(image,uv+r).rgb+texture(image,uv-r).rgb+texture(image,uv+vec2(-r.x,r.y)).rgb+texture(image,uv+vec2(r.x,-r.y)).rgb;
  color=vec4(c/16.,1.);
 }`);
 const raw=target(true),bokeh=target(false),finished=target(false);
 finished.detail=raw.image;
 let previous='';
 return (rig,frame)=>{
  const key=[...rig.eye.map(a=>Math.round(a/4)),frame.travel,frame.braking,W,H].join('/');
  if(previous===key)return finished;
  previous=key;
  gl.bindFramebuffer(gl.FRAMEBUFFER,raw.f);gl.viewport(0,0,WIDE,TALL);
  gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(scene.p);gl.bindVertexArray(vao);
  const [x,y,z]=rig.eye,scale=.64/Math.max(W,H);
  gl.uniform3f(scene.u.pupil,(x-W/2)*scale,(y-H/2)*scale,z*scale);
  gl.uniform1f(scene.u.distanceAlong,frame.travel*32);gl.uniform1f(scene.u.stopLight,frame.braking);
  gl.drawArrays(gl.TRIANGLES,0,count);
  gl.bindFramebuffer(gl.FRAMEBUFFER,bokeh.f);gl.disable(gl.DEPTH_TEST);
  gl.useProgram(blur.p);gl.bindVertexArray(full);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,raw.depth);gl.uniform1i(blur.u.depth,1);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,raw.image);gl.uniform1i(blur.u.image,0);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,finished.f);
  gl.useProgram(resolve.p);
  gl.bindTexture(gl.TEXTURE_2D,bokeh.image);gl.uniform1i(resolve.u.image,0);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return finished
 }
}
