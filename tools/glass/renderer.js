'use strict';
function createGlassRenderer(){
 function program(vs,fs){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source);
   gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name)
  }
  return {p,u}
 }
 function texture(w,h,depth=false,levels=1){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texStorage2D(gl.TEXTURE_2D,levels,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h);
  for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,depth?gl.NEAREST:gl.LINEAR);
  if(levels>1)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  return t
 }
 const projection=`
 uniform vec3 eye,axisX,axisY,axisZ;
 uniform vec4 lens;
 vec4 projectPoint(vec3 p){
  vec3 rel=p-eye;
  float depth=dot(rel,axisZ);
  vec2 aperture=vec2(dot(rel,axisX),dot(rel,axisY));
  return vec4(aperture*lens.xy+depth*lens.zw,1.0002*depth-2.0002,depth);
 }`;
 const optics=`
 uniform vec3 eye;
 uniform sampler2D highway;
 vec3 environment(vec3 d){
  vec2 slope=d.xy/max(.02,d.z);
  vec2 uv=vec2(.5)+slope/vec2(4.4,-2.475);
  vec3 photo=texture(highway,uv).rgb;
  float crest=smoothstep(-.26,.26,-d.y);
  vec3 horizon=mix(vec3(.19,.225,.24),vec3(.73,.805,.85),crest);
  float edge=smoothstep(.43,.55,max(abs(uv.x-.5),abs(uv.y-.5)));
  return mix(photo,horizon,edge);
 }
 vec3 film(vec3 c,vec3 d){
  vec3 q=fract(gl_FragCoord.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  float grain=fract((q.x+q.y)*q.z)-.5;
  return c*vec3(.976,.993,1.)*(.92+.08*d.z)+grain*.021;
 }`;
 const freeway=buildFreeway(gl,program,texture);
 const water=buildWater(gl,program,projection,optics);
 const pane=program(projection+`
 layout(location=0)in vec3 point;
 out vec3 pos;
 void main(){
  pos=point;
  gl_Position=projectPoint(pos);
 }`,optics+`
 in vec3 pos;
 out vec4 color;
 void main(){
  vec3 ray=normalize(pos-eye);
  vec3 glassRay=refract(ray,vec3(0.,0.,-1.),1./1.51);
  vec3 outside=refract(glassRay,vec3(0.,0.,-1.),1.51);
  float fresnel=.041+.959*pow(1.-abs(ray.z),5.);
  vec3 cabin=mix(vec3(.072,.093,.10),vec3(.24,.285,.30),smoothstep(-.7,.28,ray.y));
  float highlight=smoothstep(.30,.318,ray.y+.14*ray.x)*(1.-smoothstep(.318,.38,ray.y+.14*ray.x));
  cabin+=.31*highlight;
  vec3 c=mix(environment(outside),cabin,fresnel);
  color=vec4(film(c,ray),1.);
 }`);
 const sheet=gl.createVertexArray();gl.bindVertexArray(sheet);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-9500,-9500,0,9500,-9500,0,-9500,9500,0,9500,9500,0]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 function setView({u}){
  const r=lens.current;
  gl.uniform3fv(u.eye,r.eye);gl.uniform3fv(u.axisX,r.right);
  gl.uniform3fv(u.axisY,r.downward);gl.uniform3fv(u.axisZ,r.forward);
  gl.uniform4f(u.lens,2*r.focal/W,-2*r.focal/H,2*r.ox/W-1,1-2*r.oy/H);
  gl.uniform1i(u.highway,0)
 }
 // Macro depth of field. Focus on the crown of the selected drop.
 // Resolve depth from the actual meshed surface or the unoccluded pane.
 const focus=program(`
 out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(uv*2.-1.,0.,1.);
 }`,`
 in vec2 uv;
 uniform sampler2D frame,depth;
 uniform vec3 invPlane;
 uniform vec2 aperture;
 out vec4 color;
 void main(){
  float z=texture(depth,uv).r;
  float invZ=z>=1.?dot(vec3(uv,1.),invPlane):(1.0001-z)/1.0001;
  float blur=min(10.,aperture.y*max(0.,abs(1.-aperture.x*invZ)-.049));
  vec4 c=textureLod(frame,uv,0.);
  if(blur>.26){
   vec2 r=blur/vec2(textureSize(frame,0));
   vec2 a=vec2(.49,.21);
   float lod=max(0.,log2(blur*.49));
   vec4 b=textureLod(frame,uv,lod)*2.;
   for(int i=0;i<12;i++){
    b+=textureLod(frame,uv+r*a,lod);
    a=mat2(-.73737,.67549,-.67549,-.73737)*a*1.062;
   }
   c=mix(c,b/14.,smoothstep(.26,1.,blur));
  }
  color=c;
 }`);
 const full=gl.createVertexArray();
 let shot;
 function prepareShot(w,h){
  if(shot&&shot.w===w&&shot.h===h)return;
  if(shot){
   gl.deleteFramebuffer(shot.f);gl.deleteTexture(shot.color);gl.deleteTexture(shot.z)
  }
  shot={f:gl.createFramebuffer(),w,h,color:texture(w,h,false,Math.min(4,1+Math.floor(Math.log2(Math.max(w,h))))),z:texture(w,h,true)};
  gl.bindFramebuffer(gl.FRAMEBUFFER,shot.f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shot.color,0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shot.z,0);
  shot.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
 }
 function develop({right,downward,forward,eye,focal,zoom,ox,oy}){
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
  gl.useProgram(focus.p);gl.bindVertexArray(full);
  gl.bindTexture(gl.TEXTURE_2D,shot.color);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(focus.u.frame,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shot.z);gl.uniform1i(focus.u.depth,1);
  gl.activeTexture(gl.TEXTURE0);
  const a=right[2]/focal,b=downward[2]/focal,d=-eye[2];
  gl.uniform3f(focus.u.invPlane,W*a/d,-H*b/d,(forward[2]-ox*a+(H-oy)*b)/d);
  const diameter=Math.min(28,shot.h*.017)*Math.min(1,(zoom-1)*.45);
  gl.uniform2f(focus.u.aperture,focal/zoom+3*waterUnit()*dropHeightScale,diameter);
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 function draw(frame,cam){
  const view=cam||lens.live(frame);
  const backdrop=freeway(view,frame);
  if(view.zoom>1.25)prepareShot(gl.canvas.width,gl.canvas.height);
  const macro=view.zoom>1.25&&shot?.ready;
  gl.bindFramebuffer(gl.FRAMEBUFFER,macro?shot.f:null);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,backdrop.detail);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,backdrop.image);
  gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
  gl.depthMask(true);gl.clearColor(.35,.42,.46,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // The transparent sheet does not occlude the wet surface outside.
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
  gl.useProgram(pane.p);setView(pane);gl.bindVertexArray(sheet);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  water(frame,view,setView);
  if(macro)develop(view)
 }
 return {draw}
}
