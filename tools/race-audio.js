'use strict';
// The exported preview and the game use the same mixer. In a browser the audio
// clock stops when paused. For an offline render, the simulation supplies time.
class RaceAudio {
 constructor(ctx=null,clock=null){
  this.ctx=ctx;this.clock=clock||(()=>this.ctx.currentTime);
  this.levels={master:1,booth:.92,cabin:.76,drops:.74};
  this.buffers={};this.nodes=new Set();
  this.ready=this.decode();
 }
 async decode(){
  // Give the opening theme the first decode slot. The game scripts finish
  // parsing before the much larger commentary bank takes the main thread.
  if(!this.ctx&&document.readyState==='loading'){
   await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}))
  }
  const decoder=this.ctx||new OfflineAudioContext(2,1,44100);
  const bank=window.RaceBank;
  // Pages serves the MP3s in one binary request while the opener plays.
  // On file:// the same clips are embedded for offline playback.
  let pack;
  if(bank.url){
   const response=await fetch(bank.url);
   if(!response.ok)throw Error('Race audio HTTP '+response.status);
   pack=await response.arrayBuffer();
   if(pack.byteLength!==bank.size)throw Error('Incomplete race audio');
  }
  await Promise.all(Object.entries(bank.data).map(async ([key,entry])=>{
   let buffer;
   if(pack){
    buffer=pack.slice(entry[0],entry[1]);
   }else{
    const raw=atob(entry),data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    buffer=data.buffer
   }
   this.buffers[key]=await decoder.decodeAudioData(buffer);
  }));
 }
 unlock(){
  if(!this.ctx)this.ctx=new AudioContext({latencyHint:'interactive'});
  if(this.ctx.state==='suspended'&&!this.ctx.startRendering)this.ctx.resume().catch(()=>{});
 }
 pause(){if(this.ctx?.state==='running')this.ctx.suspend().catch(()=>{})}
 level(key,n){
  this.levels[key]=n;
  if(this.bus){
   this.bus[key].gain.setTargetAtTime(n,this.clock(),.016);
   if(key==='booth'&&this.voice&&this.clock()<this.voice.until-.1){
    this.duck.gain.setTargetAtTime(n>.02 ? .675 : 1,this.clock(),.05)
   }
  }
 }
 gain(dest,level=1){
  const g=this.ctx.createGain();g.gain.value=level;g.connect(dest);return g
 }
 play(key,dest,level,opt={}){
  const s=this.ctx.createBufferSource();s.buffer=this.buffers[key];
  const g=this.gain(dest,level);
  if(opt.pan){
   const pan=this.ctx.createStereoPanner();pan.pan.value=opt.pan;
   s.connect(pan).connect(g);
  }else s.connect(g);
  s.loop=!!opt.loop;s.playbackRate.value=opt.rate||1;
  this.nodes.add(s);s.onended=()=>this.nodes.delete(s);
  s.start(opt.at??this.clock(),opt.offset||0,opt.duration);
  return {node:s,volume:g.gain}
 }
 start(mode,round){
  this.stop();this.unlock();
  const c=this.ctx,at=this.clock(),mix=this.levels;
  const master=this.gain(c.destination,mix.master);
  const limiter=c.createDynamicsCompressor();
  limiter.threshold.value=-5;limiter.knee.value=4;limiter.ratio.value=12;
  limiter.attack.value=.002;limiter.release.value=.12;
  limiter.connect(master);
  this.bus={master};
  for(const k of ['booth','cabin','drops'])this.bus[k]=this.gain(limiter,mix[k]);
  const mic=c.createBiquadFilter();
  mic.type='highpass';mic.frequency.value=80;
  const comp=c.createDynamicsCompressor();
  comp.threshold.value=-15;comp.knee.value=8;comp.ratio.value=3.5;
  comp.attack.value=.006;comp.release.value=.13;mic.connect(comp).connect(this.bus.booth);
  this.mic=mic;this.voice=null;
  this.bed=this.gain(this.bus.cabin,0);
  this.bed.gain.setTargetAtTime(1,at,.135);
  this.duck=this.gain(this.bed);
  this.road=this.gain(this.duck);
  this.parked=mode==='down';this.speed=-1;this.signalled=false;this.pass=0;
  this.sprayAt=2.2+(round%3)*.6;this.merges=0;
  this.rain=this.play('glass',this.duck,.32,{loop:true,offset:(round*5.67)%21});
  if(!this.parked){
   this.play('tires',this.road,.46,{loop:true,offset:(round*7.13)%19});
   const motor=c.createOscillator();
   const wave=c.createPeriodicWave(new Float32Array(6),new Float32Array([0,.52,1,.58,.17,.08]));
   motor.setPeriodicWave(wave);this.engine=this.gain(this.duck,.018);
   motor.connect(this.engine);this.nodes.add(motor);
   this.motor=motor;motor.frequency.value=57;motor.start(at)
  }
  this.move(0,this.parked?0:1);
 }
 move(time,speed){
  if(!this.bus||this.parked)return;
  const at=this.clock();
  if(speed!==this.speed){
   this.road.gain.setTargetAtTime(speed**1.28,at,.07);
   this.rain.volume.setTargetAtTime(.333-.058*speed,at,.13);
   this.motor.frequency.setTargetAtTime(27+30*speed+(speed>this.speed&&speed<1?7:0),at,.155);
   this.engine.gain.setTargetAtTime(.015+.008*speed,at,.12);
   this.speed=speed
  }
  if(speed===0&&!this.signalled){
   this.play('signal',this.duck,.61,{at:at+.3});this.signalled=true
  }
  if(time>=this.sprayAt&&speed>.95){
   this.play('spray',this.road,.48,{rate:1-.08*this.pass});
   this.sprayAt+=23.9;this.pass++
  }
 }
 effect(key,x=.5){
  if(!this.bus)return;
  const levels={catch:.36,merge:.78,seal:.32};
  this.play(key,this.bus.drops,levels[key],{pan:(x-.5)*.55,rate:key==='catch'?1+.07*Math.sin(++this.merges*4.21):1})
 }
 speak(key){
  if(!this.bus)return;
  const at=this.clock(),v=window.RaceBank.lines[key];
  // Rulings can supersede a live call. A short fade prevents an audible click.
  if(this.voice&&at<this.voice.until){
   this.voice.volume.setTargetAtTime(0,at,.009);
   this.voice.node.stop(at+.04)
  }
  const begin=at+.045;
  const clip=this.play(v.source||key,this.mic,v.gain,{at:begin,offset:v.start,duration:v.length});
  this.voice={...clip,until:begin+v.length};
  this.duck.gain.cancelScheduledValues(at);
  this.duck.gain.setTargetAtTime(this.levels.booth>.02 ? .675 : 1,at,.05);
  this.duck.gain.setTargetAtTime(1,begin+v.length-.08,.19);
 }
 end(length){
  if(!this.bus)return;
  const at=this.clock()+length;
  this.bed.gain.setTargetAtTime(0,at+.25,.44);
  for(const node of this.nodes)node.stop(at+2.6)
 }
 replay(key,delay,length){
  if(!this.bus)return;
  this.stopReplay();
  const at=this.clock(),line=window.RaceBank.lines[key];
  const start=Math.max(at+delay,(this.voice?.until||0)+.16);
  const room=this.play('glass',this.bus.cabin,0,{at,offset:3.5,duration:length});
  room.volume.linearRampToValueAtTime(.14,at+.5);
  room.volume.setTargetAtTime(0,at+length-.44,.095);
  const voice=this.play(line.source||key,this.mic,line.gain,
    {at:start,offset:line.start,duration:line.length});
  this.reviewNodes=[room,voice]
 }
 stopReplay(){
  if(!this.reviewNodes)return;
  const at=this.clock();
  for(const {node,volume} of this.reviewNodes){
   volume.cancelScheduledValues(at);volume.setTargetAtTime(0,at,.008);node.stop(at+.04)
  }
  this.reviewNodes=null
 }
 stop(){
  if(!this.bus)return;
  this.stopReplay();
  const t=this.clock();
  this.bus.master.gain.setTargetAtTime(0,t,.008);
  for(const s of this.nodes)s.stop(t+.05);
  this.nodes.clear();this.bus=null
 }
}
