// FDN music shares the race's playback clock. Its fader stays independent
// of the cabin and booth buses, which shut down after the finish call.
(()=>{
 'use strict';
 const cues=/* FDN_MUSIC */[];
 const mixer=audio;
 if(!mixer||!cues.length)return;
 const body=document.body,select=$('theme');
 const toggle=$('musicToggle'),slider=$('music'),key='rr-volume-music';
 let prefs;
 try{prefs=JSON.parse(localStorage.getItem(key))}catch{}
 // A number saved by the old audition can now point to a different song.
 // Keep user-selected songs by name and use the release theme on upgrade.
 const saved=cues.findIndex(c=>c.loop&&c.title===prefs?.song);
 let theme=saved>=0?saved:Math.max(0,cues.findIndex(c=>c.default));
 // Migrate an old global mute once. Music and race sound are independent from here on.
 toggle.checked=prefs?.enabled??!!mixer.levels.master;
 if(Number.isFinite(prefs?.volume))slider.value=clamp(prefs.volume,0,100);
 function save(){
  try{localStorage.setItem(key,JSON.stringify({song:cues[theme].title,volume:+slider.value,enabled:toggle.checked}))}catch{}
 }
 const buffers=new Map(),outro=cues.length-1;
 let bus,active=null,requested=null,closed=false;
 async function readCue(cue){
  if(cue.url){
   const response=await fetch(cue.url);
   if(!response.ok)throw Error('Music HTTP '+response.status);
   return mixer.ctx.decodeAudioData(await response.arrayBuffer())
  }
  const raw=atob(cue.data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return mixer.ctx.decodeAudioData(bytes.buffer)
 }
 function decode(id){
  if(!buffers.has(id)){
   buffers.set(id,readCue(cues[id]).catch(error=>{buffers.delete(id);throw error}))
  }
  return buffers.get(id)
 }
 function display(){
  const playing=active&&mixer.ctx?.state==='running'&&toggle.checked&&+slider.value>0&&!closed&&!document.hidden;
  $('sound').dataset.playing=playing?cues[active.id].title:'';
  $('sound').classList.toggle('waiting',toggle.checked&&+slider.value>0&&state==='ready'&&mixer.ctx?.state==='suspended')
 }
 function fadeOut(){
  if(!active)return;
  const {source,level}=active,now=mixer.ctx.currentTime;
  active=null;
  level.cancelScheduledValues(now);
  // A queued opener must stay silent if Start Race was the first click.
  if(mixer.ctx.state!=='running'||now===0){
   level.setValueAtTime(0,now);source.stop(now);return
  }
  level.setTargetAtTime(0,now,.032);
  source.stop(now+.18)
 }
 function start(id,buffer){
  const ctx=mixer.ctx,cue=cues[id];
  const source=ctx.createBufferSource(),gain=mixer.gain(bus,0),level=gain.gain;
  source.buffer=buffer;source.loop=cue.loop;
  // Decoders that leave the MP3 encoder delay need explicit loop bounds.
  const padding=buffer.duration-cue.duration;
  const offset=padding>.01?Math.min(1105/48000,padding):0;
  if(cue.loop){source.loopStart=offset;source.loopEnd=Math.min(buffer.duration,offset+cue.duration)}
  source.connect(gain);
  // If the replay was skipped or reduced motion is on, leave room for
  // the live finish call before fading up the music on the result.
  const at=cue.loop?ctx.currentTime:Math.max(ctx.currentTime,(mixer.voice?.until||0)+.07);
  level.setValueAtTime(0,at);
  level.linearRampToValueAtTime(cue.loop?.82:.92,at+(cue.loop?.07:.62));
  active={id,source,level};
  source.onended=()=>{
   source.disconnect();gain.disconnect();
   if(active?.source===source){active=null;display()}
  };
  source.start(at,offset);
  display()
 }
 function sync(){
  const grid=state==='ready';
  const final=state==='done'&&!body.hasAttribute('data-review-due')&&!body.hasAttribute('data-replay');
  const id=!toggle.checked?null:grid?theme:final?outro:null;
  const volume=(document.hidden||closed||!toggle.checked)?0:slider.value/100;
  if(id!==requested?.id){
   requested=null;fadeOut()
  }
  if(bus)bus.gain.setTargetAtTime(volume,mixer.ctx.currentTime,.014);
  display();
  // Download the result cue during the race, but keep it silent through replay.
  if(state==='running'&&volume&&mixer.ctx&&cues[outro].url&&!buffers.has(outro)){
   decode(outro).catch(()=>{}); // A failed preload gets another try at the finish.
  }
  if(id===null||!volume||audio!==mixer)return;
  if(!bus){
   mixer.unlock();
   bus=mixer.musicBus=mixer.gain(mixer.ctx.destination,volume);
   mixer.ctx.addEventListener('statechange',()=>{
    if(mixer.ctx.state==='running')sync();
    else display()
   })
  }
  if(mixer.ctx.state==='suspended'){
   display();
   if(navigator.userActivation?.hasBeenActive)mixer.unlock();
  }
  // Schedule the source even on a suspended clock. It will start at the
  // first permitted audio frame without waiting on another load or click.
  if(requested)return;
  // The same theme can be selected again before an earlier decode finishes.
  const request=requested={id};
  decode(id).then(buffer=>{
   if(requested===request&&audio===mixer)start(id,buffer)
  }).catch(error=>{
   if(requested===request)requested=null;
   console.warn('Music unavailable',cues[id].title,error)
  })
 }
 function chooseTheme(id){
  theme=id;select.selectedIndex=theme;save();sync()
 }
 function init(){
  if(audio!==mixer)return;
  $('musicGroup').hidden=false;
  cues.slice(0,outro).forEach((cue,i)=>select.add(new Option(cue.title,String(i))));
  select.selectedIndex=theme;
  select.onchange=()=>chooseTheme(select.selectedIndex);
  tv.level(slider);
  slider.oninput=()=>{tv.level(slider);save();sync()};
  slider.onchange=()=>slider.blur();
  toggle.onchange=()=>{
   $('musicControls').disabled=!toggle.checked;
   tv.sound();save();sync()
  };
  toggle.onchange();
  addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||$('settings').open||state!=='ready'||!toggle.checked)return;
   if(/^[1-9]$/.test(e.key)&&Number(e.key)<=outro)chooseTheme(Number(e.key)-1)
  },true);
  const observer=new MutationObserver(sync);
  observer.observe(body,{attributes:true,attributeFilter:['data-state','data-review-due','data-replay']});
  document.addEventListener('visibilitychange',sync);
  addEventListener('focus',sync);
  addEventListener('pagehide',()=>{closed=true;sync()});
  addEventListener('pageshow',()=>{closed=false;sync()})
 }
 // Let an ordinary first interaction start the theme if autoplay was blocked.
 function unlock(e){
  if(state!=='ready'||!toggle.checked||!+slider.value||audio!==mixer)return;
  if(e.type!=='click'&&e.target.closest?.('button,input,select'))return;
  if(!mixer.ctx||mixer.ctx.state==='suspended')mixer.unlock()
 }
 for(const event of ['pointerdown','touchend','click','keydown'])addEventListener(event,unlock);
 init();
 mixer.ready.catch(()=>{toggle.checked=false;fadeOut()});
})();
