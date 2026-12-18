// Offline trailer using the actual WebGL renderer, RRN animations and audio.
// Select one reproducible Big Dave race, then cut a quiet stretch mid-race.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process'),fs=require('fs');
const dir='tmp/cup/frames',fps=30;
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  await p.context().setOffline(true);p.on('pageerror',e=>console.log('page',e.message.slice(0,180)));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL('output/Raindrop Racing.html').href);
  await p.waitForFunction(()=>loaded&&window.cupBroadcast,null,{polling:50,timeout:8000});
  await p.evaluate(async()=>{
   const c=new OfflineAudioContext(2,Math.round(48*44100),44100),m=new RaceAudio(c,()=>elapsed+4.5);
   await m.ready;audio=m;
   function restart(){
    round=-1;reset(1,'44');choose=randomStream(77);bags.clear();previous.clear();introduced.clear();
   }
   restart();
   const levels=m.gain(c.destination,0);
   levels.gain.linearRampToValueAtTime(.78,.24);
   levels.gain.setValueAtTime(.78,4.5);levels.gain.linearRampToValueAtTime(0,4.92);
   m.play('glass',levels,.28,{at:0,offset:1.17,duration:5});
   m.play('tires',levels,.46,{at:0,offset:2.63,duration:5});
   const cues=[];const speak=m.speak.bind(m);
   m.speak=id=>{cues.push([elapsed,id]);speak(id)};
   window.drive=()=>{
    if(t>=course.stop&&t<course.restart)pressed.add('cling');else pressed.clear();
    tick(1/120)
   };
   window.mix=c;window.cues=cues;cupBroadcast.openPose(0)
  });
  let frames=45*fps;
  for(let i=0;i<frames;i++){
   const duration=await p.evaluate(seconds=>{
    if(seconds<4.5){cupBroadcast.openPose(seconds);return}
    const when=seconds-4.5+(seconds>=9?13.75:0);
    if(state==='ready')go();
    while(state==='running'&&elapsed+1/240<when)drive();
    if(state==='running'){draw();return}
    const end=when-elapsed;settle=clamp(.21-end,0,.21);
    const play=cupBroadcast.highlight;
    if(!window.sent){
     audio.clock=()=>elapsed+4.5+play.delay;
     audio.replay(play.key,play.voiceAt,play.length);
     audio=null;window.sent=true
    }
    if(end<play.delay)draw();
    else if(end<play.delay+play.length)cupBroadcast.reviewPose(end-play.delay);
    else {cupBroadcast.closeReview();draw();$('captions').hidden=true}
    return elapsed+4.5-13.75+play.delay+play.length+1.55
   },i/fps);
   if(duration)frames=Math.round(duration*fps);
   await p.screenshot({path:dir+'/'+i+'.jpg',type:'jpeg',quality:96});
   if(i%100===0)console.log('frame',i,'/',frames)
  }
  const track=await p.evaluate(async()=>{
   const c=window.mix;
   const out=await c.startRendering(),l=out.getChannelData(0),r=out.getChannelData(1);
   const raw=new Int16Array(l.length*2);
   for(let i=0;i<l.length;i++){
    raw[2*i]=32765*clamp(l[i],-1,1);raw[2*i+1]=32765*clamp(r[i],-1,1)
   }
   const bytes=new Uint8Array(raw.buffer),parts=[];
   for(let j=0;j<bytes.length;j+=49152)parts.push(btoa(String.fromCharCode(...bytes.subarray(j,j+49152))));
   return {b64:parts.join(''),cues:window.cues,play:cupBroadcast.highlight}
  });
  console.log(track.play,track.cues);
  fs.writeFileSync('tmp/cup/sound.raw',Buffer.from(track.b64,'base64'));
  execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',dir+'/%d.jpg','-f','s16le','-ac','2','-ar','44100','-i','tmp/cup/sound.raw',
    '-filter_complex','[1:a]asplit=2[bed][final];[bed]atrim=end=9.035[a];[final]atrim=start=22.715,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.070[audio]',
    '-map','0:v','-map','[audio]','-frames:v',String(frames),'-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest','output/Rush Hour Cup.mp4']);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1})
