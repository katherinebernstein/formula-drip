// Fresh, reproducible water and traffic for each start. Resizing and the booth
// never consume the course's random stream.
function randomStream(initial){
 let n=initial|0;
 return ()=>{
  n=n+0x6D2B79F5|0;
  let t=Math.imul(n^n>>>15,n|1);
  t^=t+Math.imul(t^t>>>7,t|61);
  return ((t^t>>>14)>>>0)/4294967296
 }
}
function newSeed(){return crypto.getRandomValues(new Uint32Array(1))[0]}
function conditions(key,jam){
 const random=randomStream(key);
 const range=(a,b)=>a+random()*(b-a);
 const stop=jam?range(4.9,9.85):Infinity;
 const brake=stop-range(.68,1.14);
 const eight=range(103,132);
 return {key,stop,brake,warning:brake-range(1.43,2.16),restart:stop+range(2.12,3.72),
  recovery:range(.78,1.27),eight,lane:eight-range(31,51),warmup:range(60,90),
  pattern:random(),slipEight:range(-.85,.85),slipRival:range(-.9,.9),hint:random()<.65}
}
function airflow(c,t){
 return t<c.stop?clamp((c.stop-t)/(c.stop-c.brake),0,1):clamp((t-c.restart)/c.recovery,0,1)
}
// Plan from the same acceleration and slip model used in the actual race.
// This is only a forecast. The water stays where it was laid down even if
// the player steers away, clings, or beats the projected time to a fork.
function forecast(id,l,m,drops){
 const p=racer(id,l,m),step=1/120,dt=step*.4;
 let i=0;
 for(let f=1;f*dt<=course.stop;f++){
  advance(p,step,dt,airflow(course,f*dt),0,false);
  if(i<drops.length&&Math.hypot(drops[i].s-p.s,drops[i].l-p.l)<4.4){p.m++;i++}
 }
 return p
}
function rainLayout(c,jam){
 const random=randomStream(c.key^0x56270d51);
 const range=(a,b)=>a+random()*(b-a);
 const drops=[];
 function add(s,l,kind='field',gap=10){
  if(s<14||s>391||l<9||l>211||drops.some(b=>(s-b.s)**2+(l-b.l)**2<gap*gap))return null;
  const b={s,l,kind};drops.push(b);return b
 }
 const early=s=>add(s,c.eight+(down()?0:s*.027)+range(-2,2),'opening');
 const first=early(range(24,40)),second=early(range(60,85));
 const rival=opponent.id==='44'?add(range(47,82),c.lane+(down()?0:1.9)+range(-2,2),'rival'):null;
 let exit=94;
 if(jam){
  const a=forecast('08',c.eight,2,[first,second]);
  // Sometimes the drops will meet in the jam. Sometimes Dave will go
  // through first. His run-up ends at a fixed spot, with no catch-up boost.
  if(opponent.id==='44'&&c.pattern<.60){
   const d=forecast('44',c.lane,4,[rival]);
   c.warmup=clamp(c.warmup+3.6*(d.s-a.s+range(-3,3)),37,141)
  }
  c.fallS=a.s;c.fallL=a.l;
  const offset=c.pattern>.8?range(7.5,13)*(random()<.5?1:-1):0;
  const l1=a.l+range(11,21),l2=l1+range(14,24);
  add(a.s+offset+range(-1.8,1.8),l1,'fall');
  add(a.s+offset+range(-1.8,1.8),l2,'fall');
  if(random()<.5)add(a.s+range(-4,5),l2+range(13,26),'spill');
  exit=a.s+range(16,28);
  const level=clamp(l2+range(-9,19),130,205);
  add(exit,level,'exit');add(exit+range(19,40),level+range(-7,7),'exit');
  if(c.pattern>.6)add(a.s-range(26,45),c.eight+range(11,20),'fork')
 }else{
  // Two possible lines after the opener. A small correction to either
  // side gives a shot at a streak. Dave has a straight, slower route.
  for(const dir of [-1,1]){
   const lane=c.eight+dir*range(11,25);
   for(const s of [range(99,126),range(143,176),range(194,223),range(265,296),range(330,378)])
    add(s,lane+range(-3,3)+(down()?0:s*.023),'lane')
  }
  if(opponent.id==='44'&&random()<.68)add(range(192,248),c.lane+(down()?0:5)+range(-2,2),'rival')
 }
 rivalWater(c,add);
 // Scatter isolated drops and some short, steerable chains. Keep the
 // opening lanes clear of accidental pickups that would spoil the forecast.
 const target=Math.floor(range(35,49));
 for(let trial=0;trial<500&&drops.length<target;trial++){
  const s=range(19,386),l=range(16,207);
  if(s<exit&&(Math.abs(l-c.eight- (down()?0:s*.027))<7||Math.abs(l-c.lane-(down()?0:s*.026))<7))continue;
  if(jam&&Math.abs(s-c.fallS)<12)continue;
  if(s>exit&&s<340&&random()<.21){
   const dir=range(-11,11);
   add(s+range(14,31),l+dir,'chain',12)
  }
  add(s,l,'field',14)
 }
 return drops
}
