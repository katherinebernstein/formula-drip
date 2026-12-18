'use strict';
// The pointer stays under the number. Only the attached status flag opens.
const quietTags=matchMedia('(prefers-reduced-motion: reduce)');
let clingSince=null;
function drawNumberTag(p,x,y,z,side,radius){
 const me=p===racers[0],clinging=me&&pressed.has('cling');
 const gap=Math.max(0,radius-11);
 ctx.save();ctx.translate(x,y);ctx.scale(tag,tag);
 let width=0,progress=0,dx=Infinity,dy=Infinity;
 if(me&&!clinging)clingSince=null;
 if(clinging){
  clingSince??=elapsed;
  progress=quietTags.matches?1:1-Math.pow(1-clamp((elapsed-clingSince+.016)/.10,0,1),3);
  ctx.font='800 '+Math.max(11.5,10*W/(innerWidth*tag))+'px "Helvetica Neue", Arial, sans-serif';
  if('letterSpacing' in ctx)ctx.letterSpacing='.45px';
  width=Math.ceil(ctx.measureText('CLINGING').width)+20;
  if(racers[1].live){
   const [ox,oy]=lens.onDrop(racers[1]);
   dx=(ox-x)/tag;dy=(oy-y)/tag
  }
 }
 // Side-mounted tags extend away from the drop. Leave room for the entire
 // flag before choosing a side, including when the macro camera is active.
 const left=x/tag,right=(W-x)/tag;
 if(side){
  z=me?1:-1;
  const need=72+gap+width;
  if(left<need)z=1;
  if(right<need)z=-1;
  // If the drops are level, leave the other number and both drops clear.
  if(clinging&&(Math.max(left,right)<need||(Math.abs(dy)<36&&Math.abs(dx)<need+72))){
   side=false;z=dy>=0?-1:1
  }
 }
 if(!side){
  if(y<(60+gap)*tag)z=1;
  if(H-y<(60+gap)*tag)z=-1
 }
 const yellow='#ffcf36';
 if(side)ctx.rotate(-Math.PI/2);
 ctx.translate(0,z*gap);
 ctx.fillStyle=me?yellow:'#151b22';
 ctx.beginPath();ctx.moveTo(-8,29*z);ctx.lineTo(0,20*z);ctx.lineTo(8,29*z);ctx.fill();
 if(side)ctx.rotate(Math.PI/2);
 ctx.translate(side?48*z:0,side?0:43*z);
 ctx.textAlign='center';
 if(clinging){
  let dir=side?z:1;
  if(!side){
   if(Math.abs(dy-z*(43+gap))<28&&dx>0&&dx<width+44)dir=-1;
   if(left<width+24)dir=1;
   if(right<width+24)dir=-1
  }
  ctx.save();
  ctx.translate(dir*18,0);
  ctx.beginPath();ctx.rect(0,-13,dir*width*progress,26);ctx.clip();
  ctx.fillStyle='#101820';
  ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(dir*width,-13);
  ctx.lineTo(dir*(width-5),13);ctx.lineTo(0,13);ctx.fill();
  ctx.fillStyle=yellow;ctx.fillText('CLINGING',dir*(width/2-1),4);
  ctx.restore()
 }
 ctx.beginPath();ctx.roundRect(-19,-13,38,26,1);ctx.fill();
 ctx.fillStyle=me?'#0f2532':'#fff';ctx.font='bold 19px "DIN Alternate", Arial, sans-serif';
 if('letterSpacing' in ctx)ctx.letterSpacing='0px';
 ctx.fillText(p.id,0,7);ctx.restore()
}
