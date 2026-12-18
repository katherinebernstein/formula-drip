// node tools/rate_rivals.cjs [layouts]. Run identical course keys for every opponent.
// Keep the game's 120 Hz steering, mass, slip, traffic, merges and finish rules.
// Omit the renderer, audio, and cosmetic microbeads/trails (no meter changes).
// The three reference players coast, make occasional corrections or actively
// chase water. These standings are comparative guidance, not human win odds.
const fs=require('node:fs');
const read=file=>fs.readFileSync('tools/'+file+'.js','utf8');
const race=read('race');
const between=(a,b)=>race.slice(race.indexOf(a),race.indexOf(b,race.indexOf(a)));
const model=[read('weather'),read('rivals'),between('let priorLeader','function say('),
'let course,clung,contactAt,firstWater=0,window={},audio=null,result; function call(){} function direct(){} function finish(k){result=k}',
between('function join(','function tick('),between('function raceStep(','// Replays pass').replace(/  const current=point[\s\S]*?(?=  for\(const b of beads\))/,'')].join('\n');
const simulate=function(){
const n=+process.argv[2]||500;
for(mode of ['jam','left','down']){
 const standings=[];
 for(opponent of roster){
  const scores=[];
  for(const skill of [0,1,2]){
   let victories=0;
   for(let i=1;i<=n;i++){
    const jam=mode==='jam';
    course=conditions(i,jam);planRival(course);beads=rainLayout(course,jam);
    racers=[racer('08',course.eight,2),racer(opponent.id,course.lane,opponent.water)];
    priorLeader=opponent.id;result='';t=elapsed=braking=travel=0;pressed.clear();
    const p=racers[0];
    for(let f=0;!result;f++){
     if(skill&&f%(skill===1?48:18)===0){
      let best=Infinity,target=p.l; pressed.clear();
      for(const b of beads){
       const ahead=b.s-p.s,side=Math.abs(p.l-b.l);
       if(b.taken||ahead<0||ahead>(skill===1?31:58)||side>ahead*(skill===1?.65:1)+2)continue;
       let cost=ahead+.86*side;
       if(cost<best){best=cost;target=b.l}
      }
      if(Math.abs(target-p.l)>(skill===1?3.5:1.5))pressed.add(target>p.l?'high':'low')
     }
     raceStep(1/120)
    }
    if(['lose','eaten','evenLoss'].includes(result))victories++;
   }
   scores.push(victories)
  }
  standings.push({opponent:opponent.name,seed:scoutingRank(opponent.id,mode).rank,
   coast:scores[0],casual:scores[1],active:scores[2],wins:scores.reduce((a,b)=>a+b,0)})
 }
 console.log(mode,n,'races per steering style');
 console.table(standings.sort((a,b)=>b.wins-a.wins));
}
}
new Function(model+'\n('+simulate.toString()+')()')()
