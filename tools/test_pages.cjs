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
  assert.equal(await page.title(),'Formula Drip · Rush Hour Cup');
  assert.match(await page.locator('#marquee').getAttribute('aria-label'),/Formula Drip/);
  assert.equal(await page.locator('#engraved path').count(),'FORMULADRIP'.length);
  assert.equal(await page.locator('#score .network').textContent(),'FDN');
  assert.equal(await page.locator('#crowd').count(),0);
  assert.ok(await page.evaluate(()=>!('murmur' in RaceBank.data)&&!('stands' in RaceBank.data)));
  assert.ok(await page.locator('#lens').isVisible());
  const trimOpacity=()=>page.locator('#trim').evaluate(c=>Number(getComputedStyle(c).opacity));
  assert.equal(await trimOpacity(),1);
  assert.ok(await page.evaluate(()=>audio&&Object.keys(audio.buffers).length===Object.keys(RaceBank.data).length&&!gl.isContextLost()));
  await page.mouse.click(690,240);
  await page.waitForSelector('#sound[data-playing="The Comeback"]');
  assert.equal(await page.locator('#themes').count(),0);
  assert.ok(await page.locator('#musicToggle').isHidden());
  await page.click('#sound');
  assert.ok(await page.locator('#musicToggle').isChecked()&&await page.locator('#raceToggle').isChecked());
  assert.equal(await page.locator('#theme option').count(),4);
  await page.keyboard.press('Escape');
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
  await page.waitForFunction(()=>state==='running'&&elapsed>.95&&audio.voice&&peak()<.0001);
  await page.keyboard.press('c');
  await page.waitForFunction(()=>lens.current.zoom>2.5);
  assert.ok(await page.locator('#trim').isHidden());
  await page.click('#lens');
  await page.waitForFunction(()=>lens.current.zoom===1);
  assert.equal(await trimOpacity(),1);
  assert.ok(await hint.isVisible());
  assert.deepEqual(await keys.allTextContents(),['↑','↓','Space']);
  for(const [key,id] of [['ArrowUp','upKey'],['ArrowDown','downKey'],['Space','clingKey']]){
   const normal=await page.locator('#'+id).evaluate(el=>getComputedStyle(el).color);
   await page.keyboard.down(key);
   await page.waitForFunction(([id,normal])=>getComputedStyle($(id)).color!==normal,[id,normal]);
   if(key==='Space')await page.waitForFunction(()=>$('status').textContent==='CLINGING'&&clingSince!==null);
   await page.keyboard.up(key);
   await page.waitForFunction(([id,normal])=>getComputedStyle($(id)).color===normal,[id,normal]);
  }
  // Mouse presses share the steering state with physical keys. Capture
  // must release when the pointer leaves the toolbar before mouse-up.
  for(const action of ['low','high','cling']){
   const b=await hint.locator('[data-action="'+action+'"]').boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
   await page.waitForFunction(id=>pressed.has(id)&&$(id).classList.contains('active'),action);
   await page.mouse.move(570,350);
   if(action==='low')await page.keyboard.down('ArrowUp');
   await page.mouse.up();
   if(action==='low'){
    await page.waitForTimeout(120);
    assert.ok(await page.evaluate(()=>pressed.has('low')));
    await page.keyboard.up('ArrowUp')
   }
   await page.waitForFunction(()=>!pressed.size);
  }
  console.log('Independent audio controls, keyboard, pointer capture and overlapping holds passed');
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
  assert.equal(await trimOpacity(),0);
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
