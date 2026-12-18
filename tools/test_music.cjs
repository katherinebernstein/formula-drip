// Test only local assets. Measure actual decoded music separately from commentary.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
async function checkShortcut(){
 if(process.platform!=='darwin')return;
 const args=require('node:child_process').execFileSync('./output/Play in Chrome.command',['--print-args'],{encoding:'utf8'}).trimEnd().split('\n');
 const url=pathToFileURL('tools/broadcast.html').href;
 assert.ok(args.includes('--app='+url));
 // Substitute a fresh temporary profile so testing cannot touch saved settings.
 assert.equal(args.shift(),'--user-data-dir='+process.env.HOME+'/Library/Application Support/Raindrop Racing/Chrome');
 const context=await chromium.launchPersistentContext('',{channel:'chrome',offline:true,
  ignoreDefaultArgs:['about:blank'],args:[...args,'--enable-unsafe-swiftshader']});
 try{
  const page=context.pages()[0];
  await page.waitForURL(url);
  await page.waitForSelector('#sound[data-playing="The Comeback"]',{timeout:8000});
  assert.equal(await page.locator('#sound').getAttribute('data-playing'),'The Comeback');
  assert.ok(await page.evaluate(async()=>{
   const meter=audio.ctx.createAnalyser(),samples=new Float32Array(meter.fftSize);
   audio.musicBus.connect(meter);
   await new Promise(r=>setTimeout(r,250));
   meter.getFloatTimeDomainData(samples);
   return state==='ready'&&Math.max(...samples.map(Math.abs))>.01
  }));
  console.log('Offline shortcut opens broadcast.html with music before input');
 }finally{await context.close()}
}
async function check(allow){
 const browser=await chromium.launch({channel:'chrome',args:[
  '--enable-unsafe-swiftshader','--autoplay-policy='+(allow?'no-user-gesture-required':'document-user-activation-required')
 ]});
 try{
  const p=await browser.newPage({viewport:{width:1344,height:800}});
  await p.context().setOffline(true);
  p.setDefaultTimeout(12000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  p.on('console',m=>{if(m.text().includes('Music unavailable'))errors.push(m.text().slice(0,120))});
  const ready=async()=>p.waitForFunction(()=>loaded&&window.cupBroadcast&&!$('musicGroup').hidden);
  const meter=()=>p.evaluate(()=>{
   const analyser=audio.ctx.createAnalyser();
   audio.musicBus.connect(analyser);
   const values=new Float32Array(analyser.fftSize);
   window.musicPeak=()=>{analyser.getFloatTimeDomainData(values);return Math.max(...values.map(Math.abs))}
  });
  const heard=()=>p.waitForFunction(()=>musicPeak()>.01);
  const quiet=async()=>{await p.waitForTimeout(325);assert.ok(await p.evaluate(()=>musicPeak()<.0001))};
  const playing=()=>p.waitForSelector('#sound[data-playing="The Comeback"]');
  await p.goto(pathToFileURL(allow?'output/Raindrop Racing.html':'tools/broadcast.html').href);
  await ready();
  if(!allow){
   await p.waitForTimeout(450);
   const status=await p.evaluate(()=>audio.ctx.state);
   console.log('Before interaction with autoplay restricted',status);
   assert.equal(status,'suspended');
   assert.ok(await p.locator('#sound.waiting').isVisible());
   await p.mouse.click(536,230);
   await playing();await meter();await heard();
   assert.equal(await p.locator('#sound').getAttribute('data-playing'),'The Comeback');
   assert.equal(await p.locator('#sound.waiting').count(),0);
   await p.reload();await ready();await p.waitForSelector('#sound.waiting');
   await meter();await p.click('#go');await quiet();
   assert.ok(await p.evaluate(()=>state==='running'&&audio.ctx.state==='running'));
   assert.deepEqual(errors,[]);
   console.log('First interaction unlocks music, starting the race cancels the queued title');
   return
  }
  await playing();await meter();await heard();
  assert.equal(await p.locator('#theme').inputValue(),'1');
  assert.ok(await p.locator('#musicToggle').isHidden());
  console.log('Default title music audible without input');
  await p.click('#sound');await p.uncheck('#musicToggle');await quiet();
  assert.ok(await p.locator('#raceToggle').isChecked());
  await p.reload();await ready();
  assert.ok(await p.evaluate(()=>!audio.musicBus&&!$('musicToggle').checked&&!!audio.levels.master));
  await p.click('#sound');await p.check('#musicToggle');await playing();await meter();await heard();
  await p.uncheck('#raceToggle');await heard();
  assert.ok(await p.locator('#booth').isDisabled());
  await p.click('#close');await p.keyboard.press('m');await quiet();
  await p.keyboard.press('m');await heard();
  assert.equal(await p.evaluate(()=>audio.levels.master),0);
  await p.keyboard.press('1');await p.waitForFunction(()=>$('sound').dataset.playing==='Championship Sunday');await heard();
  await p.keyboard.press('4');await p.waitForFunction(()=>$('sound').dataset.playing==='Under the Lights');await heard();
  await p.click('#sound');await p.selectOption('#theme','2');
  await p.waitForFunction(()=>$('sound').dataset.playing==='Sunday Matinee');await heard();
  await p.locator('#music').fill('0');await quiet();
  await p.locator('#music').fill('45');await heard();await p.click('#close');
  await p.reload();await ready();await meter();await heard();
  assert.ok(await p.evaluate(()=>$('music').value==='45'&&$('musicToggle').checked&&!audio.levels.master&&$('theme').value==='2'));
  await p.click('#sound');await p.check('#raceToggle');await p.click('#close');
  await p.keyboard.press('2');await playing();await heard();
  await p.keyboard.press('m');await quiet();await p.reload();await ready();
  assert.ok(await p.evaluate(()=>!audio.musicBus&&!$('musicToggle').checked&&!audio.levels.master));
  await p.keyboard.press('m');await playing();await meter();await heard();
  console.log('All four themes, saved independent mute choices, volume and M passed');
  const ranks=await p.evaluate(()=>{
   const out={};
   for(mode of ['down','left','jam']){
    out[mode]=[];
    for(const r of roster){
     reset(1,r.id);cupBroadcast.openPose(3);
     if($('rivalName').dataset.seed!==document.querySelector('.ranking .seed').textContent)throw Error('stale rank');
     out[mode][scoutingRank(r.id,mode).rank-1]=r.name
    }
   }
   reset(1,'44');return out
  });
  assert.deepEqual(ranks.jam,['Lil’ Drizzle','Old Faithful','Upper','Lower','Big Dave']);
  assert.deepEqual(ranks.left,['Lil’ Drizzle','Upper','Old Faithful','Lower','Big Dave']);
  assert.deepEqual(ranks.down,ranks.left);
  await p.click('#go');await quiet();
  await p.evaluate(()=>{
   while(state==='running'){
    if(t>=course.stop&&t<course.restart)pressed.add('cling');else pressed.clear();
    tick(1/120)
   }
   draw()
  });
  await quiet();await p.waitForFunction(()=>cupBroadcast.reviewing);await quiet();
  await p.waitForFunction(()=>!cupBroadcast.reviewing);await heard();
  console.log('Title fades out for live play, silent through replay, sign-off audible over results');
  await p.click('#sound');await p.uncheck('#musicToggle');await quiet();
  await p.check('#musicToggle');await heard();await p.click('#close');
  await p.click('#watch');await quiet();
  await p.click('#skipFilm');await heard();
  await p.click('#go');await playing();await heard();await p.click('#go');await quiet();
  await p.evaluate(()=>{while(state==='running')tick(1/120);draw()});
  await p.click('#toResult');
  await heard();
  await p.waitForTimeout(12100);
  await quiet();
  assert.deepEqual(errors,[]);
  console.log('Manual replay, skip, next matchup and one-shot outro passed')
 }finally{await browser.close()}
}
(async()=>{await checkShortcut();await check(false);await check(true)})().catch(e=>{console.error(e.stack.slice(0,560));process.exitCode=1});
