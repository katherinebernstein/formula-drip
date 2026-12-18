// Run against the local static server or the public GitHub Pages deployment.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8057/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
  page.on('console',m=>{if(/Music unavailable|captions only/i.test(m.text()))errors.push(m.text().slice(0,128))});
  page.setDefaultTimeout(30000);
  const response=await page.goto(url);
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>window.cupBroadcast&&loaded);
  assert.deepEqual(errors,[]);
  assert.ok(await page.evaluate(()=>audio&&Object.keys(audio.buffers).length===Object.keys(RaceBank.data).length&&!gl.isContextLost()));
  await page.mouse.click(690,240);
  await page.waitForSelector('#musicToggle.playing');
  assert.equal(await page.locator('#musicToggle').textContent(),'The Comeback');
  await page.evaluate(()=>{
   const meter=audio.ctx.createAnalyser(),signal=new Float32Array(meter.fftSize);
   audio.musicBus.connect(meter);
   window.peak=()=>{meter.getFloatTimeDomainData(signal);return Math.max(...signal.map(Math.abs))}
  });
  await page.waitForFunction(()=>peak()>.01);
  console.log('WebGL, title music and race audio loaded at',page.url());
  const hint=page.locator('#raceKeys');
  const keys=hint.locator('kbd');
  assert.ok(await hint.isHidden());
  await page.evaluate(()=>{reset(1,'44');choose=randomStream(77)});
  await page.click('#go');
  await page.waitForFunction(()=>state==='running'&&elapsed>.5&&audio.voice&&peak()<.0001);
  assert.ok(await hint.isVisible());
  assert.deepEqual(await keys.allTextContents(),['↑','↓','Space']);
  for(const [key,id] of [['ArrowUp','upKey'],['ArrowDown','downKey'],['Space','clingKey']]){
   const normal=await page.locator('#'+id).evaluate(el=>getComputedStyle(el).color);
   await page.keyboard.down(key);
   await page.waitForFunction(([id,normal])=>getComputedStyle($(id)).color!==normal,[id,normal]);
   await page.keyboard.up(key);
   await page.waitForFunction(([id,normal])=>getComputedStyle($(id)).color===normal,[id,normal]);
  }
  await page.evaluate(()=>{
   while(state==='running'){
    if(t>=course.stop&&t<course.restart)pressed.add('cling');else pressed.clear();
    tick(1/120)
   }
   draw()
  });
  await page.waitForFunction(()=>cupBroadcast.reviewing&&audio.reviewNodes&&peak()<.0001);
  assert.ok(await hint.isHidden());
  await page.waitForFunction(()=>$('filmRate').textContent.includes('FREEZE')&&!$('captions').hidden);
  console.log('Replay',await page.evaluate(()=>[cupBroadcast.highlight.kind,$('voice').textContent]));
  await page.waitForFunction(()=>!cupBroadcast.reviewing&&state==='done'&&peak()>.01);
  assert.ok(await hint.isHidden());
  await page.click('#go');
  await page.waitForFunction(()=>state==='ready'&&peak()>.01);
  assert.equal(await page.locator('#lower .keys').count(),2);
  await page.click('#options');await page.click('[data-mode="down"]');
  await page.setViewportSize({width:390,height:844});
  await page.click('#go');await page.waitForFunction(()=>state==='running'&&elapsed>.25);
  assert.deepEqual(await keys.allTextContents(),['←','→','Space']);
  await page.click('#options');await page.check('#touch');await page.click('#close');
  await page.waitForSelector('#pads');
  assert.ok(await hint.isHidden());
  assert.deepEqual(errors,[]);
  console.log('Finish, slow motion, analysis, outro and a new mobile-sized heat passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,620));process.exitCode=1});
