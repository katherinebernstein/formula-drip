// Run with Node and Playwright after building the standalone file.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const game=pathToFileURL(resolve(__dirname,'../output/Formula Drip.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:800},reducedMotion:'no-preference'});
  page.on('pageerror',e=>errors.push(e.message.slice(0,300)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,150))});
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Remote request')});
  page.setDefaultTimeout(14000);await page.context().setOffline(true);
  await page.goto(game);await page.waitForFunction(()=>window.cupBroadcast&&loaded);
  const healthy=async()=>assert.deepEqual(await page.evaluate(()=>[gl.getError(),gl.isContextLost(),!!gl.getContextAttributes().depth]),[0,false,true]);
  await healthy();
  await page.evaluate(()=>{reset(1,'44');choose=randomStream(77)});
  // Test the actual canvas transform against projected glass coordinates.
  // At the tight starting angle all four corners should sample clear glass.
  const opening=await page.evaluate(()=>{
   const trim=$('trim'),m=new DOMMatrix(trim.style.transform);
   const inverse=m.inverse(),ctx=trim.getContext('2d');
   const w=innerWidth,h=innerHeight;
   let clear=true;
   for(const x of [0,w-1])for(const y of [0,h-1]){
    const p=inverse.transformPoint({x,y});
    const u=Math.floor(p.x/p.w*trim.width/w),v=Math.floor(p.y/p.w*trim.height/h);
    if(u<0||v<0||u>=trim.width||v>=trim.height||ctx.getImageData(u,v,1,1).data[3])clear=false
   }
   const p=m.transformPoint({x:w*.85,y:h*.25});
   const [x,y]=lens.screen(.85*W,.25*H);
   return {clear,error:Math.hypot(p.x/p.w-x*w/W,p.y/p.w-y*h/H),zoom:lens.current.zoom}
  });
  assert.ok(opening.clear&&opening.error<.1&&opening.zoom>1.4,JSON.stringify(opening));
  await page.click('#go');
  await page.waitForFunction(()=>state==='running'&&elapsed>.95&&lens.current.zoom===1);
  assert.ok(await page.evaluate(()=>$('trim').style.transform===''&&!$('trim').hidden));
  const track=()=>page.evaluate(()=>new Promise(resolve=>{
   const samples=[];const start=performance.now();
   function next(t){
    const [x,y]=lens.onDrop(racers[0]);
    samples.push({x:x/W,y:y/H,zoom:lens.current.zoom});
    if(t-start>=1100)resolve(samples);else requestAnimationFrame(next);
   }
   requestAnimationFrame(next)
  }));
  const wide=await track();
  await page.keyboard.press('c');
  const close=await track();
  assert.ok(wide.at(-1).zoom===1&&close.at(-1).zoom>3);
  assert.ok(close.every(s=>s.x>0&&s.x<1&&s.y>0&&s.y<1));
  console.log('Wide and macro frame samples over 1.1 s',wide.length,close.length);
  const prior=await page.evaluate(()=>lens.current.yaw);
  await page.mouse.move(750,371);await page.mouse.down();
  await page.mouse.move(300,354,{steps:9});await page.mouse.up();
  assert.ok(await page.evaluate(()=>lens.current.yaw)<prior-.25);
  await page.click('#lens');await page.waitForFunction(()=>lens.current.zoom===1);
  await healthy();
  const kind=await page.evaluate(()=>{
   while(state==='running'){
    if(t>=course.stop&&t<course.restart)pressed.add('cling');else pressed.clear();
    tick(1/120)
   }
   draw();return cupBroadcast.highlight.kind
  });
  assert.equal(kind,'merge');
  const [start,freeze,after]=await page.evaluate(()=>{
   const positions=[0,4,cupBroadcast.highlight.release+2].map(t=>{
    cupBroadcast.reviewPose(t);return lens.current.yaw
   });
   cupBroadcast.closeReview();return positions
  });
  assert.ok(start<freeze&&freeze<after);
  for(const mode of ['left','down']){
   await page.click('#options');await page.click('[data-mode="'+mode+'"]');
   if(mode==='down')await page.setViewportSize({width:390,height:844});
   await page.click('#go');await page.waitForFunction(()=>state==='running'&&elapsed>.12);
   await page.click('#lens');await page.waitForFunction(()=>lens.current.zoom>2.5);
   await healthy();
   await page.evaluate(()=>{
    while(state==='running')tick(1/120);
    draw();cupBroadcast.reviewPose(4.4);cupBroadcast.closeReview()
   });
   await healthy()
  }
  assert.deepEqual(errors,[]);
  console.log('Verified offline cameras, orbit, in-frame tracking, merge replay and all three courses.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1});
