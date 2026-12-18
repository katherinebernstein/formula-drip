// Test the main export, including real-time playback, score isolation and a
// high-density replay. No timing or rendering logic is stubbed.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:640},deviceScaleFactor:2,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(16000);
  await page.context().setOffline(true);
  // Opening the former overlay path must start the same offline game.
  await page.goto(pathToFileURL('tools/broadcast.html').href);
  await page.waitForFunction(()=>window.cupBroadcast && document.querySelector('#go:not(:disabled)'));
  assert.ok(await page.locator('#marquee .cup').isVisible());
  await page.click('#go');
  await page.waitForFunction(()=>state==='running' && elapsed>.15);
  await page.goto(pathToFileURL('output/Raindrop Racing.html').href);
  await page.waitForFunction(()=>loaded&&window.cupBroadcast);
  await page.waitForFunction(()=>document.querySelector('#marquee .head').style.clipPath==='none');
  assert.ok(await page.locator('#marquee .cup').isVisible());
  assert.ok(!await page.locator('#headline').isVisible());
  await page.click('#openAgain');await page.waitForFunction(()=>+document.querySelector('#marquee .head').style.opacity===0);
  await page.evaluate(()=>{reset(1,'44');choose=randomStream(77)});
  await page.click('#go');
  const play=await page.evaluate(()=>{
   while(state==='running'){
    if(t>=course.stop&&t<course.restart)pressed.add('cling');else pressed.clear();
    tick(1/120)
   }
   draw();
   window.checkResult=()=>JSON.stringify([records,elapsed,round,beads,racers,currentTake,numberSpoken,rotation]);
   return {...cupBroadcast.highlight,result:checkResult()}
  });
  assert.equal(play.key,'replay_merge_4');assert.deepEqual(play.counts,[4,5]);
  assert.ok(play.length>=9&&play.length<=11);
  await page.waitForFunction(()=>cupBroadcast.reviewing&&$('filmRate').textContent.includes('0.25'));
  const sample=()=>page.evaluate(()=>[performance.now(),parseFloat($('filmTime').textContent.slice(3))]);
  const [t0,s0]=await sample();await page.waitForTimeout(950);const [t1,s1]=await sample();
  const rate=(s1-s0)*1000/(t1-t0);
  assert.ok(Math.abs(rate-.25)<.045,rate);
  await page.waitForFunction(()=>$('filmRate').textContent.includes('FREEZE')&&!$('captions').hidden&&$('voice').textContent==='Len');
  const still=await page.evaluate(()=>{
   window.micMeter=audio.ctx.createAnalyser();audio.bus.booth.connect(micMeter);
   window.audible=()=>{const v=new Float32Array(micMeter.fftSize);micMeter.getFloatTimeDomainData(v);return v.some(x=>Math.abs(x)>.004)};
   return [$('filmTime').textContent,$('call').textContent,gl.canvas.width,gl.canvas.height,$('reviewFrame').width,gl.getError()]
  });
  assert.ok(still[1].includes('Five to four'));assert.deepEqual(still.slice(2),[2048,1280,2048,0]);
  await page.waitForFunction(()=>audible());
  await page.waitForTimeout(1250);assert.equal((await page.locator('#filmTime').textContent()),still[0]);
  await page.waitForFunction(()=>!cupBroadcast.reviewing);
  assert.equal(await page.evaluate(()=>checkResult()),play.result);
  await page.click('#watch');await page.waitForFunction(()=>cupBroadcast.reviewing);
  await page.setViewportSize({width:416,height:855});
  await page.waitForFunction(()=>gl.canvas.width===832);
  await page.click('#skipFilm');
  assert.equal(await page.evaluate(()=>checkResult()),play.result);
  assert.ok(await page.evaluate(()=>!audio.reviewNodes&&gl.canvas.width===W&&gl.canvas.height===H));
  await page.click('#go');await page.waitForFunction(()=>state==='ready'&&$('marquee').offsetWidth>0);
  assert.deepEqual(errors,[]);
  console.log('Verified opening, matchup, playback rate',rate.toFixed(3),'freeze, audible replay, native 2x pixels, resize, skip, next race and unmodified result');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,430));process.exitCode=1});
