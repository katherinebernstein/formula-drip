// Exercise the playable export with the browser offline. Requires Playwright and Chrome.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),a=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  let p=await browser.newPage({viewport:{width:1280,height:765}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('GPU'))console.log(m.text().slice(0,150))});
  const url=pathToFileURL('output/Formula Drip.html').href;
  await p.context().setOffline(true); await p.goto(url);await p.waitForFunction(()=>loaded);
  console.log('ready',await p.evaluate(()=>[Object.keys(audio.buffers).length,$('glass').getBoundingClientRect().height]));
  const fits=()=>p.evaluate(()=>['glass','ink','trim'].every(id=>{
   const c=$(id),r=c.getBoundingClientRect();
   const fills=id==='trim'&&lens.current.zoom>1
    ?r.left<=0&&r.top<=0&&r.right>=innerWidth&&r.bottom>=innerHeight
    :r.x===0&&r.y===0&&r.width===innerWidth&&r.height===innerHeight;
   return fills&&Math.abs(c.width/c.height-innerWidth/innerHeight)<.005
  })&&$('score').getBoundingClientRect().right<=innerWidth&&document.body.scrollHeight===innerHeight);
  // Check the whole course, including its first and last pixels at the seal.
  const clearPane=()=>p.evaluate(()=>{
   const c=$('trim'),trim=c.getContext('2d');
   const rect=trim.getImageData(0,0,c.width,c.height).data;
   const [x,y]=project(51,down()?36:35);
   const x0=Math.floor(x*c.width/W),x1=Math.ceil((x+1344*scaleX)*c.width/W);
   const y0=Math.floor(y*c.height/H),y1=Math.ceil((y+668*scaleY)*c.height/H);
   if(!rect[3]||x0>=x1||y0>=y1)return false;
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    if(rect[(j*c.width+i)*4+3])return false
   }
   return true
  });
  a.ok(await fits());
  await p.keyboard.press('f');await p.waitForFunction(()=>document.fullscreenElement===document.documentElement);
  await p.click('#fullscreen');await p.waitForFunction(()=>!document.fullscreenElement);
  console.log('browser full screen entered and exited');
  await p.click('#go');
  await p.waitForFunction(()=>audio.ctx.state==='running'&&elapsed>.25);
  console.log(await p.evaluate(()=>{
   window.an=audio.ctx.createAnalyser();audio.bus.master.connect(an);window.level=()=>{const buf=new Float32Array(an.fftSize);an.getFloatTimeDomainData(buf);return Math.max(...buf.map(Math.abs))};
   return [elapsed,audio.ctx.state,lastCall]
  }));
  await p.waitForFunction(()=>level()>.025);
  await p.keyboard.press('Escape'); await p.waitForFunction(()=>audio.ctx.state==='suspended');
  const paused=await p.evaluate(()=>[elapsed,audio.ctx.currentTime]);
  const frozen=await p.evaluate(()=>JSON.stringify(racers));
  for(const [width,height] of [[1920,1080],[1024,768],[390,844],[844,390],[1280,765]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(()=>Math.abs(W/H-innerWidth/innerHeight)<.005);
   a.ok(await fits());a.ok(await clearPane());a.equal(await p.evaluate(()=>JSON.stringify(racers)),frozen)
  }
  console.log('full glass at five sizes, race positions and trails preserved');
  await p.waitForTimeout(300); a.deepEqual(await p.evaluate(()=>[elapsed,audio.ctx.currentTime]),paused);
  await p.click('#go');await p.waitForFunction(()=>level()>.01&&state==='running');
  await p.click('#sound');await p.uncheck('#raceToggle');await p.click('#close');await p.waitForTimeout(400);console.log('muted',await p.evaluate(()=>[level(),audio.levels.master]));a.ok(await p.evaluate(()=>level()<.0001));
  await p.click('#sound');await p.check('#raceToggle');await p.click('#close');await p.waitForFunction(()=>level()>.02);
  await p.click('#sound');await p.waitForFunction(()=>state==='paused');
  await p.locator('#booth').fill('0');await p.locator('#cabin').fill('62');
  await p.click('#close');await p.waitForFunction(()=>state==='running');
  await p.click('#options');
  console.log('changes',await p.evaluate(()=>audio.levels));await p.click('[data-mode="down"]');
  await p.click('#go');await p.waitForFunction(()=>elapsed>.3);a.ok(await p.evaluate(()=>audio.parked&&['intro','parked'].includes(lastCall)));
  a.ok(await clearPane());
  await p.click('#pause');await p.click('#reset');await p.click('#options');await p.click('[data-mode="left"]');await p.click('#go');await p.waitForFunction(()=>elapsed>.2);a.equal(await p.evaluate(()=>audio.ctx.state),'running');
  await p.click('#pause');await p.click('#reset');await p.reload();await p.waitForFunction(()=>loaded);a.equal(await p.evaluate(()=>audio.levels.cabin),.62);
  console.log('saved volume, reset, replay, route switch, mute, pause checks passed');
  const check=await p.evaluate(()=>{
   const speakers=[...new Set(Object.values(lines).map(v=>v.who))].sort();
   const decoded=Object.values(lines).every(v=>audio.buffers[v.source]&&v.start+v.length<audio.buffers[v.source].duration+.01);
   // Exercise race decisions without waiting for wall time. Timed captions must
   // still work on a muted device or when Web Audio cannot be opened.
   audio=null;
   // Every cue has at least three different scripts. A shuffled cycle must
   // cover the pool exactly once and have no adjacent repeats across cycles.
   bags.clear();previous.clear();choose=randomStream(328);
   const cycles=[],draws=[];
   for(const rival of roster){
    reset(42,rival.id);
    for(const cue of Object.keys(pools)){
     if(cue==='sixMerge'&&rival.id!=='44')continue;
     bags.clear();previous.clear();
     const pool=eligible(cue),count=pool.length;
     const picks=Array.from({length:count*2},()=>pickTake(cue));
     if(picks.some(k=>!pool.includes(k)))throw Error('Miscast line: '+cue);
     cycles.push({cue,count,scripts:new Set(pool.map(k=>lines[k].text)).size,
      unique:new Set(picks.slice(0,count)).size,adjacent:picks.some((v,i)=>v===picks[i-1])})
    }
   }
   // Start two complete rotations, with different modes, pause and resume.
   localStorage.removeItem(rotationKey);rotation.last=null;rotation.queue=[];
   bags.clear();previous.clear();introduced.clear();
   for(let i=0;i<10;i++){
    mode=['jam','left','down'][i%3];reset();
    const id=opponent.id;
    if($('rivalName').textContent!==opponent.name||$('rivalNumber').textContent!==id||
       $('rivalWater').textContent!==String(opponent.water))throw Error('Score mismatch for '+id);
    go();draws.push(id);
    if(i<5&&lines[currentTake].rival!==id)throw Error('Missing named debut: '+id);
    const queue=JSON.stringify(rotation);go();go();
    if(id!==opponent.id||JSON.stringify(rotation)!==queue)throw Error('Pause changed opponent');
    while(state==='running'&&elapsed<56){
     tick(1/120);
     if(lines[currentTake].rival&&lines[currentTake].rival!==id)throw Error('Wrong call '+currentTake);
     if(id!=='44'&&/Dave|Cleveland/.test(lines[currentTake].text))throw Error('Dave leakage')
    }
    draw();
    if(['eaten','evenLoss','lose'].includes(lastCall)&&$('headline').textContent!==opponent.name+' wins')
      throw Error('Result mismatch')
   }
   // Keep the classic six-against-five encounter as a fixed regression race.
   bags.clear();previous.clear();introduced.clear();heardCleveland=false;
   const cases=[];
   for(const kind of ['early','coast','six','six','six']){
    mode='jam';reset(1,'44');go();let picked=0;
    const captions=[],takes=[currentTake];let score;
    while(state==='running'&&elapsed<56){
     if(t>=course.stop&&t<course.restart){
      if(!picked&&racers[0].m===6){
       picked=elapsed;draw();
       score=[$('eight').textContent,$('rivalWater').textContent]
      }
      if(kind==='early'||(kind==='six'&&picked&&elapsed-picked>.235))pressed.add('cling');
     }else pressed.clear();
     tick(1/120);
     if(takes.at(-1)!==currentTake)takes.push(currentTake);
     const msg=$('voice').textContent+' '+$('call').textContent;
     if(captions.at(-1)!==msg)captions.push(msg)
    }
    draw();
    cases.push({calls:[...said],lastCall,captions,score,takes,result:$('headline').textContent})
   }
   const layouts=new Set(),weather=new Set(),drizzle=new Set();
   for(let i=0;i<10;i++){
    reset();layouts.add(JSON.stringify(beads));weather.add(course.stop);drizzle.add(grains[0].x);
    if(!(course.warning<course.brake&&course.brake<course.stop&&course.stop<course.restart))throw Error('traffic order');
   }
   reset(42,'44');
   const field=JSON.stringify(beads),spot=grains[37].x;
   go();for(let i=0;i<8*120;i++)tick(1/120);
   for(let i=0;i<20;i++)lens.animate(performance.now()+i*80);
   fitPane();draw();
   // Isolate the swept grains on the same 3D pane. They should only
   // change the rendered image when restored to their pre-race state.
   const original=grains,swept=grains.filter(g=>g.cleared);
   const capture=items=>{
    grains=items;
    glass3D.draw({racers:[],beads:[],elapsed,travel,braking,state,settle},lens.current);
    const pixels=new Uint8Array(W*H*4);
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels
   };
   const bare=capture([]),collected=capture(swept),before=capture(swept.map(g=>({...g,cleared:false})));
   grains=original;
   const clean=bare.every((v,i)=>v===collected[i])&&bare.some((v,i)=>v!==before[i]);
   reset(42,'44');
   const stable=JSON.stringify(beads)===field&&grains[37].x===spot;
   return {speakers,decoded,cases,cycles,draws,stable,clean,cleared:swept.length,
    variations:[layouts.size,weather.size,drizzle.size]}
  });
  a.deepEqual(check.speakers,['Frank','Len']);a.ok(check.decoded);
  a.deepEqual(check.variations,[10,10,10]);a.ok(check.stable&&check.clean&&check.cleared>0);
  for(const c of check.cycles)a.ok(c.scripts>=3&&c.count===c.unique&&!c.adjacent,JSON.stringify(c));
  const [early,coast,...wins]=check.cases;
  a.equal(early.lastCall,'eaten');a.equal(coast.lastCall,'lose');
  a.equal(early.result,'Big Dave wins');
  a.ok(new Set(check.cases.map(c=>c.takes[0])).size>=3);
  for(let i=0;i<10;i+=5)a.equal(new Set(check.draws.slice(i,i+5)).size,5);
  a.ok(check.draws.every((id,i)=>id!==check.draws[i-1]));
  console.log('Draws:',check.draws.join(', '));
  for(const run of wins){
   a.equal(run.lastCall,'winSolo');a.equal(run.result,'You win');
   a.deepEqual(run.score,['6','5']);a.ok(run.calls.includes('sixMerge'))
  }
  a.ok(wins.some(c=>c.calls.includes('holdingSix')));
  const story=wins.filter(c=>c.takes.includes('cleveland'));
  a.equal(story.length,1);
  a.deepEqual(story[0].captions.filter(x=>x.includes('Cleveland')).map(x=>x.split(' ')[0]),['Frank','Len']);
  a.ok(story[0].captions.some(x=>x.includes('kid’s got six')));
  for(const run of check.cases)if(run!==story[0])a.ok(!run.takes.includes('brooklyn'));
  a.deepEqual(errors,[]);
  console.log(check.cycles.length,'shuffled cue pools, all takes decoded, matching captions, both merge results passed');
  console.log('Fresh layouts, variable traffic and',check.cleared,'specks cleared after refitting');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
