// audio.js — every sound is synthesized with WebAudio: no files, no network.
let ctx=null, muted=false, master=null;
export function initAudio(){
  if(ctx) { if(ctx.state==='suspended') ctx.resume(); return; }
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain(); master.gain.value=0.5; master.connect(ctx.destination);
    startAmbience();
  }catch(e){ ctx=null; }
}
export function toggleMute(){ muted=!muted; if(master) master.gain.value=muted?0:0.5; return muted; }
export function isMuted(){ return muted; }
function tone(freq, dur, type='sine', vol=0.2, slideTo=null, delay=0){
  if(!ctx||muted) return;
  const t=ctx.currentTime+delay;
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05);
}
function noise(dur, vol, filterFreq, delay=0){
  if(!ctx||muted) return;
  const t=ctx.currentTime+delay;
  const len=Math.max(1,Math.floor(ctx.sampleRate*dur));
  const buf=ctx.createBuffer(1,len,ctx.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
  const src=ctx.createBufferSource(); src.buffer=buf;
  const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=filterFreq;
  const g=ctx.createGain(); g.gain.value=vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
function startAmbience(){
  // Gentle looping waves: filtered noise swelling on a slow LFO.
  const len=ctx.sampleRate*3, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
  let last=0;
  for(let i=0;i<len;i++){ const w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[i]=last*3.2; }
  const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
  const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=520;
  const g=ctx.createGain(); g.gain.value=0.05;
  const lfo=ctx.createOscillator(), lg=ctx.createGain();
  lfo.frequency.value=0.09; lg.gain.value=0.028;
  lfo.connect(lg); lg.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
}
export const sfx={
  cast(){ noise(0.35,0.12,2400); tone(700,0.3,'sine',0.03,180); },
  plop(){ tone(320,0.16,'sine',0.22,90); noise(0.12,0.1,900); },
  nibble(){ tone(880,0.07,'triangle',0.08); },
  bite(){ tone(1180,0.1,'triangle',0.2); tone(1560,0.14,'triangle',0.2,null,0.09); noise(0.2,0.14,1400); },
  hook(){ tone(520,0.12,'square',0.08,900); },
  reel(){ tone(1900+Math.random()*500,0.03,'square',0.025); },
  splash(){ noise(0.4,0.2,1100); tone(240,0.25,'sine',0.12,70); },
  jump(){ noise(0.25,0.16,1600); tone(600,0.2,'sine',0.06,1100); },
  snap(){ tone(1400,0.08,'square',0.14,200); noise(0.15,0.12,3000); },
  catchJingle(){ [523,659,784,1047].forEach((f,i)=>tone(f,0.32,'triangle',0.16,null,i*0.1)); },
  rareJingle(){ [659,784,988,1319,1568].forEach((f,i)=>tone(f,0.4,'triangle',0.16,null,i*0.11)); },
  coin(){ tone(1320,0.09,'square',0.07); tone(1760,0.16,'square',0.07,null,0.07); },
  click(){ tone(740,0.05,'triangle',0.08); },
  quest(){ [784,988,1175].forEach((f,i)=>tone(f,0.28,'triangle',0.14,null,i*0.09)); },
  thunder(){ noise(1.1,0.16,220); },
};
