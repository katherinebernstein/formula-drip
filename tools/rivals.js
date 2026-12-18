// One opponent per heat. A number always belongs to the same entry.
const roster=[
 {id:'44',name:'Big Dave',water:4,scout:'Starts heavy. Rarely changes course.',rhythm:1.83},
 {id:'01',name:'Old Faithful',water:3,scout:'Always returns to the high line.',rhythm:2.29},
 {id:'03',name:'Lil’ Drizzle',water:1,scout:'Cuts across the glass for loose beads.',rhythm:3.13},
 {id:'11',name:'Upper',water:2,scout:'Cuts in from above to take your line.',rhythm:1.57},
 {id:'12',name:'Lower',water:2,scout:'Hugs the sill and makes a late move.',rhythm:2.04}
];
const entry=id=>roster.find(r=>r.id===id);
// RRN course seeds, strongest first. Based on wins across the same 500
// layouts and three steering styles per entry (tools/rate_rivals.cjs).
// These describe the matchup. They never change pace, water or the draw.
function scoutingRank(id,mode){
 const order=mode==='jam'?['03','01','11','12','44']:['03','11','01','12','44'];
 const rank=order.indexOf(id)+1;
 return {rank,difficulty:['Toughest','Tough','Moderate','Easier','Easiest'][rank-1]}
}
const rotationKey='rr-opponents-v1';
function loadRotation(){
 try{
  const saved=JSON.parse(localStorage.getItem(rotationKey));
  if(saved&&entry(saved.last)&&Array.isArray(saved.queue)&&saved.queue.length<roster.length&&
     new Set(saved.queue).size===saved.queue.length&&saved.queue.every(id=>entry(id)&&id!==saved.last))return saved
 }catch{}
 return {last:null,queue:[]}
}
const rotation=loadRotation();
let opponent,practice=false;
// The grid previews the next draw. Only the green flag uses it up. A pause,
// settings change or page refresh can't skip or double-count a started heat.
function drawRival(){
 if(!rotation.queue.length){
  const roll=randomStream(newSeed()),queue=roster.map(r=>r.id);
  for(let i=queue.length-1;i>0;i--){
   const j=Math.floor(roll()*(i+1));
   [queue[i],queue[j]]=[queue[j],queue[i]]
  }
  if(queue[0]===rotation.last){
   const j=1+Math.floor(roll()*(queue.length-1));
   [queue[0],queue[j]]=[queue[j],queue[0]]
  }
  rotation.queue=queue
 }
 return entry(rotation.queue[0])
}
function startMatch(){
 if(practice)return;
 rotation.last=rotation.queue.shift();
 try{localStorage.setItem(rotationKey,JSON.stringify(rotation))}catch{}
}
function planRival(c){
 const roll=randomStream(c.key^0x227749);
 switch(opponent.id){
  case '01':c.lane=38+roll()*7;break;
  case '03':c.lane=c.eight-40-roll()*15;break;
  case '11':c.lane=c.eight-39-roll()*12;break;
  case '12':c.lane=c.eight+40+roll()*14;break
 }
 c.shift=roll()*Math.PI*2
}
// These beads are laid down before the start and can be stolen by Eight.
// The twins race separately, attacking the same line from opposite sides.
function rivalWater(c,add){
 const roll=randomStream(c.key^0x214f91);
 let route;
 switch(opponent.id){
  case '44':return;
  case '01':route=[46,139,246,345].map(s=>[s,c.lane]);break;
  case '03':route=[21,52,93,148,206,279,352].map((s,i)=>[s,c.lane+(i%2?1:-1)*(6+roll()*8)]);break;
  case '11':route=[[41,-38],[95,-23],[162,-16],[249,-17],[335,-11]].map(([s,y])=>[s,c.eight+y]);break;
  case '12':route=[[38,45],[84,44],[139,38],[216,30],[295,22]].map(([s,y])=>[s,c.eight+y]);break
 }
 for(const [s,l] of route)add(s+roll()*8-4,l+roll()*4-2,'rival',8)
}
function rivalInput(p,a,w){
 if(p.id==='44')return 0;
 if(p.id==='01')return clamp((course.lane-p.l)*.22,-1,1);
 const drizzle=p.id==='03',upper=p.id==='11';
 if(drizzle&&a.m>=p.m&&Math.abs(a.s-p.s)<15&&Math.abs(a.l-p.l)<14)return p.l<a.l?-1:1;
 let target=course.lane;
 if(drizzle)target+=14*Math.sin(p.s*.117+course.shift);
 else if(p.s>(upper?136:244)){
  const margin=p.m>a.m?0:10;
  target=clamp(a.l+(upper?-margin:margin),13,204)
 }
 // With no airflow the driver has no lateral control. A drop reaching
 // the restart gets its grip back gradually, just like the player's.
 if(w===0)return 0;
 const preference=target;
 let best=Infinity;
 for(const b of beads){
  const ahead=b.s-p.s,side=Math.abs(b.l-p.l);
  if(b.taken||ahead<0||ahead>(drizzle?42:49)||side>ahead*(drizzle?1.14:.9)+4)continue;
  if(!drizzle&&b.kind!=='rival'&&(upper?p.s<132:p.s<230))continue;
  const cost=ahead+side*.53+Math.abs(b.l-preference)*(drizzle?.15:.55)-(b.kind==='rival'?12:0);
  if(cost<best){best=cost;target=b.l}
 }
 return clamp((target-p.l)*(drizzle?.18:.12),-1,1)
}
