"""Build the local race sound bank from the selected takes and three CC0 recordings.
Run from project root with Python, NumPy, ffmpeg. Rebuilding never invokes TTS.
"""
from pathlib import Path
import base64, json, subprocess, urllib.request, sys
import numpy as np
root=Path('output/audio')
cabin=root/'cabin'
cabin.mkdir(exist_ok=True)
src=Path('tmp/mix/sources')
src.mkdir(exist_ok=True,parents=True)
R=44100
rng=np.random.default_rng(1008)
urls={448126:'448/448126_2573247',143120:'143/143120_707115',860718:'860/860718_9079786'}
def read(file,filters,offset=0,length=90,channels=2):
 data=subprocess.check_output(['ffmpeg','-v','error','-ss',str(offset),'-i',str(file),'-t',str(length),'-af',filters,'-ar',str(R),'-ac',str(channels),'-f','f32le','-'])
 return np.frombuffer(data,dtype='<f4').reshape(-1,channels).astype('float64')
def clip(key,filters,start,length):
 f=src/(str(key)+'.mp3')
 if not f.exists():urllib.request.urlretrieve('https://cdn.freesound.org/previews/'+urls[key]+'-hq.mp3',f)
 x=read(f,filters,start,length)
 return x/np.std(x)
def write(key,x):
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac',str(x.shape[1]),'-i','-','-c:a','libmp3lame','-b:a','192k',str(cabin/(key+'.mp3'))],input=x.astype('<f4').tobytes(),check=True)
def loop(x,secs):
 n=int(R*secs)
 a=np.linspace(0,np.pi/2,n)[:,None]
 blend=x[-n:]*np.cos(a)+x[:n]*np.sin(a)
 return np.concatenate([x[n:-n],blend])
def bed(t,bands):
 x=rng.normal(size=(len(t),2))
 x=x*.78+x[:,:1]*.44
 f=np.fft.rfftfreq(len(t),1/R)
 mag=sum(h*np.exp(-((f-mu)/width)**2) for mu,width,h in bands)
 mag[:int(.0009*len(t))]=0
 y=np.fft.irfft(np.fft.rfft(x,axis=0)*mag[:,None],n=len(t),axis=0)
 return y/np.std(y)
def ambience():
 # Offset the two loops independently. The car motion never retimes the roof.
 roof=clip(143120,'highpass=f=355,lowpass=f=9750',2,26)
 road=clip(448126,'highpass=f=45,equalizer=f=155:t=q:w=1:g=-3,lowpass=f=5800',5,23)
 t=np.arange(len(road))/R
 road=.73*road+.39*bed(t,[(163,97,1),(420,200,.31),(1190,480,.055)])+.32*bed(t,[(880,520,1),(2750,1850,.48),(5600,1900,.13)])
 write('glass',.8*np.tanh(loop(roof,1.7)*.15))
 write('tires',.8*np.tanh(loop(road,1.3)*.14))
 t=np.arange(5*R)/R
 def pulse(c,w):return np.exp(-((t-c)/w)**2)
 spray=bed(t,[(132,78,1),(390,150,.62),(1400,540,.34),(3200,2200,.15)])
 pan=np.tanh((t-2.6)*1.5)
 spray*=np.stack([1+.29*pan,1-.29*pan],axis=1)
 write('spray',.8*np.tanh(spray*(.13*pulse(2.4,1.07)+.058*pulse(2.59,.29))[:,None]))
 signal=clip(860718,'highpass=f=630,lowpass=f=5500',1.04,4.8)
 signal*=np.clip(np.minimum(np.arange(len(signal)),np.arange(len(signal))[::-1])[:,None]/(.1*R),0,1)
 write('signal',.79*np.tanh(signal*.06)*[.94,.76])
 # Sparse, very short contacts with a little pitch curvature and glass resonance.
 for k,f in [('catch',795),('merge',471),('seal',342)]:
  t=np.arange(int(.24*R))/R
  hit=np.clip(t/.0018,0,1)
  p=2*np.pi*f*(t+.0012*(1-np.exp(-119*t)))
  sound=(np.sin(p)+.34*np.sin(1.66*p)+.21*np.sin(2.4*p))*np.exp(-t*(89 if k=='catch' else 59))
  sound+=rng.normal(size=len(t))*.19*np.exp(-t*230)
  if k=='merge':
   u=np.maximum(0,t-.033)
   sound+=.35*np.sin(2*np.pi*693*u)*np.exp(-81*u)
  write(k,(sound*hit*.47)[:,None])
def pack():
 manifest=json.loads((root/'booth.json').read_text())
 data={};lines={};sources={};pools={}
 for k,v in manifest['clips'].items():
  file=root/v['file']
  cue=v.get('cue',k)
  if cue!='brooklyn':pools.setdefault(cue,[]).append(k)
  # Measure active speech after filtering. Preserve short breaths, trim unused tail.
  x=read(file,'highpass=f=82,lowpass=f=15500',channels=1).ravel()
  # The audition has a setup and a payoff. Treat the cut as a distinct cue,
  # sharing one audio buffer so a call never predicts the result of a collision.
  lo,hi=v.get('region',[0,len(x)/R])
  x=x[round(lo*R):round(hi*R)]
  frames=x[:len(x)//441*441].reshape(-1,441)
  rms=(frames**2).mean(axis=1)**.5
  idx=np.flatnonzero(rms>rms.max()*.014)
  volume=np.mean(rms[rms>rms.max()*.108]**2)**.5
  start=max(0,idx[0]*.01-.047)
  stop=min(len(x)/R,idx[-1]*.01+.098)
  # Light compression below the peaks is applied by the speech bus in the browser.
  key=sources.setdefault(file,k)
  lines[k]=dict(who=v['who'],text=v['caption'],gain=round(.141/volume,4),start=round(lo+start,4),length=round(stop-start,4),source=key)
  if v.get('rival'):lines[k]['rival']=v['rival']
  if 'segments' in v:
   lines[k]['segments']=[[round(max(0,at-lo-start),3),txt] for at,txt in v['segments']]
  if key not in data:data[key]=base64.b64encode(file.read_bytes()).decode()
 for f in sorted(cabin.glob('*.mp3')):data[f.stem]=base64.b64encode(f.read_bytes()).decode()
 for opponent in manifest['rivals']:
  for cue,selection in pools.items():
   if cue=='sixMerge' and opponent!='44':continue
   scripts={lines[k]['text'] for k in selection if lines[k].get('rival',opponent)==opponent}
   assert len(scripts)>=3,(opponent,cue,scripts)
 # Script transport allows a local file:// race to work without fetch or a server.
 out=root/'race-bank.js'
 out.write_text('// Generated by tools/build_race_audio.py\nwindow.RaceBank='+json.dumps(dict(lines=lines,pools=pools,data=data),separators=(',',':'))+';\n')
 print('Wrote',len(data),'clips,',out.stat().st_size,'bytes')
 print(' '.join(k+' '+str(v['length']) for k,v in lines.items()))

def player():
 # Every audio rebuild includes the championship opening, matchup and replay.
 from build_broadcast import build_game, import_mixes
 import_mixes()
 build_game()

if __name__=='__main__':
 if '--player' not in sys.argv:
  if '--pack' not in sys.argv:ambience()
  pack()
 player()
