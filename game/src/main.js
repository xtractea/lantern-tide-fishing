// main.js — Lantern Tide: a fishing day. Cast, read the bobber, fight the fish,
// fill the log, sell the basket, upgrade the gear, chase the Tide King.
// States: title → idle (choose spot/bait, aim the cast) → casting → waiting (nibbles!)
// → fight (tension/stamina/surges/jumps) → caught card → idle … → day-end market.
import { SPECIES, RARITY, RARITY_COLOR, speciesById } from './data-fish.js';
import { SPOTS, TIMES, spotById, timeById, weatherById, phaseForCast, forecastForDay, depthName } from './spots-weather.js';
import { RODS, LINES, BAITS, rodById, lineById, baitById, nextRod, nextLine, xpForLevel } from './gear-shop.js';
import { pickDailyQuests, questProgress, basketValue, daySummary, ACHIEVEMENTS } from './quests-log.js';
import { depthForCast, biteTable, rollSpecies, rollFish, biteDelay, nibblePlan } from './catch-table.js';
import { startFight, updateFight, escapeText } from './fight.js';
import { drawScene, drawRipples, drawSplash, SCENE_W, WATER_Y } from './render-scene.js';
import { drawFish } from './render-fish.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';

const W=1280,H=720,PANEL_X=880;
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const params=new URLSearchParams(location.search);
let seed=Number(params.get('seed')||Date.now()%100000);
function rng(){ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,f)=>a+(b-a)*f;

// ---------- profile (saved) + day state ----------
function freshProfile(){ return { coins:60, level:1, xp:0, rod:'twig', line:'thread',
  baitStock:{crumb:8,worm:6,dough:0,shrimp:0,fly:0,lure:0}, dex:{}, totalCatches:0,
  totalEarned:0, bestWeight:0, achievements:[], day:1 }; }
let P=freshProfile();
try{ const saved=localStorage.getItem('lantern-tide-v1'); if(saved) P={...freshProfile(),...JSON.parse(saved)}; }catch(e){}
function save(){ try{ localStorage.setItem('lantern-tide-v1',JSON.stringify(P)); }catch(e){} }

const S={
  mode:'title', tab:'log', spot:'pond', time:'dawn', weather:'sunny', bait:'worm',
  castInDay:0, basket:[], dayLog:[], quests:[], dayStats:null,
  power:0, powerDir:1, aiming:false, bobber:null, castAnim:0, castFrom:null, castTo:null,
  waitT:0, biteAt:0, nibbles:[], nibbleIdx:0, biteWindow:0, hooked:null, fight:null,
  caught:null, toast:'', toastT:0, banner:'', bannerT:0, particles:[], ambient:[],
  keys:{}, mouse:{x:0,y:0}, buttons:[], help:false, dayResult:null, lean:0, rodBend:0,
  rodTip:{x:300,y:230}, basketCount:0, sellFlash:0, newAchievements:[],
};
function resetDay(){
  S.castInDay=0; S.basket=[]; S.dayLog=[]; S.time='dawn';
  S.weather=forecastForDay(P.day,rng).id;
  S.quests=pickDailyQuests(P.day,rng);
  S.dayStats={catches:0,rare:0,big:0,value:0,species:new Set(),perfect:0,released:0};
  S.dayResult=null;
}
resetDay();
function toast(msg,secs=3.2){ S.toast=msg; S.toastT=secs; }
function banner(msg){ S.banner=msg; S.bannerT=2.4; }
function gear(){ return { rod:rodById(P.rod), line:lineById(P.line) }; }
function spawnAmbient(){
  const pool=SPECIES.filter(s=>s.spot.includes(S.spot));
  S.ambient=Array.from({length:5},(_,i)=>({ sp:pool[Math.floor(rng()*pool.length)],
    x:320+rng()*520, y:WATER_Y+70+rng()*230, len:34+rng()*40, dir:rng()<0.5?-1:1, speed:14+rng()*22 }));
}
spawnAmbient();

// ---------- flow ----------
function startCastAim(){
  if(S.mode!=='idle') return;
  if((P.baitStock[S.bait]||0)<=0){ toast(`No ${baitById(S.bait).name} left — buy bait in the Shop tab.`); S.tab='shop'; return; }
  S.mode='aiming'; S.power=0; S.powerDir=1; S.aiming=true;
}
function releaseCast(){
  if(S.mode!=='aiming') return;
  P.baitStock[S.bait]--; save();
  const rod=gear().rod, weather=weatherById(S.weather);
  const dist01=clamp(S.power*rod.power,0.04,1);
  const drift=(rng()-0.5)*0.16*weather.drift;
  const targetX=clamp(300+ (dist01+drift)*520, 292, 838);
  S.castFrom={x:S.rodTip.x,y:S.rodTip.y};
  S.castTo={x:targetX,y:WATER_Y+6};
  S.castDist=dist01; S.castAnim=0; S.mode='casting'; S.aiming=false;
  sfx.cast();
}
function landBobber(){
  const depth=depthForCast(S.castDist,S.spot);
  S.depth=depth;
  S.bobber={x:S.castTo.x,y:WATER_Y+6,dip:0};
  splash(S.bobber.x,WATER_Y+4,16); sfx.plop();
  const spot=spotById(S.spot);
  if(rng()<spot.snag*(S.depth===2?1.6:1)){
    setTimeout(()=>{},0);
    S.mode='idle'; S.bobber=null;
    toast(escapeText('snag',{})); banner('SNAGGED'); sfx.snap(); advanceClock(); return;
  }
  const perfectCast=S.power>0.86&&S.power<0.97;
  S.perfectCast=perfectCast;
  S.biteAt=biteDelay({weather:S.weather,bait:S.bait,perfectCast},rng);
  S.nibbles=nibblePlan(rng).map(f=>f*S.biteAt);
  S.nibbleIdx=0; S.waitT=0; S.biteWindow=0; S.mode='waiting';
  toast(perfectCast?'Perfect cast! The bait lands like a whisper…':
    `Cast into the ${depthName(depth).toLowerCase()}. Watch the bobber — nibbles lie, the plunge is real.`,4);
}
function strike(){
  if(S.mode==='waiting'){
    if(S.biteWindow>0){
      const perfect=S.biteWindow>0.55; // struck early in the window
      hookFish(perfect);
    }else{
      S.mode='idle'; S.bobber=null; banner('TOO SOON');
      toast(escapeText('early',{})); sfx.splash(); advanceClock();
    }
  }
}
function hookFish(perfect){
  const table=biteTable({spot:S.spot,time:S.time,weather:S.weather,bait:S.bait,depth:S.depth,rodId:P.rod});
  const sp=rollSpecies(table,rng);
  const fish=rollFish(sp,rng,perfect);
  S.fight=startFight(sp,fish,gear(),perfect);
  S.mode='fight'; S.bobber=null;
  if(perfect){ S.dayStats.perfect++; banner('PERFECT STRIKE!'); }
  else banner('HOOKED!');
  toast(`A ${sp.name} takes the bait! Hold SPACE / mouse to reel — release in surges.`,4);
  sfx.hook(); splash(300+S.fight.x*520,WATER_Y+8,26);
  checkQuests();
}
function landFish(){
  const f=S.fight, fish=f.fish, sp=f.sp;
  S.caught={...fish, sp, perfect:f.perfect, released:false};
  S.mode='caught'; S.fight=null;
  splash(292,WATER_Y+10,34); sfx.splash();
  if(sp.rarity>=2) sfx.rareJingle(); else sfx.catchJingle();
  banner(sp.rarity>=3?RARITY[sp.rarity].toUpperCase()+' CATCH!':'LANDED!');
}
function keepFish(release){
  const c=S.caught; if(!c) return;
  const sp=c.sp;
  P.totalCatches++; P.bestWeight=Math.max(P.bestWeight,c.weight);
  const dex=P.dex[sp.id]||{count:0,best:0};
  dex.count++; dex.best=Math.max(dex.best,c.weight); P.dex[sp.id]=dex;
  S.dayStats.catches++; S.dayStats.species.add(sp.id);
  if(sp.rarity>=2) S.dayStats.rare++;
  if(c.weight>2) S.dayStats.big++;
  if(release){ S.dayStats.released++; c.value=0; toast(`Released the ${sp.name}. The water keeps its lantern.`); }
  else{ S.basket.push(c); S.dayStats.value=basketValue(S.basket); }
  S.dayLog.unshift(c);
  gainXp(c.xp+(release?4:0));
  checkAchievements(); checkQuests(); save();
  S.caught=null; S.mode='idle'; S.basketCount=S.basket.length;
  advanceClock();
}
function gainXp(xp){
  P.xp+=xp;
  while(P.xp>=xpForLevel(P.level)){ P.xp-=xpForLevel(P.level); P.level++;
    banner('LEVEL '+P.level+'!');
    const unlocked=SPOTS.filter(s=>s.unlock===P.level).map(s=>s.name).join(', ');
    toast(unlocked?`Level ${P.level}! New spot unlocked: ${unlocked}`:`Level ${P.level}! The fish respect you now.`,4.5);
    sfx.quest();
  }
}
function advanceClock(){
  S.castInDay++;
  const phase=phaseForCast(S.castInDay);
  if(phase.id!==S.time){ S.time=phase.id; toast(`${phase.name} settles over ${spotById(S.spot).name}. Different fish stir now.`,3.6); spawnAmbient(); }
  if(S.castInDay>=16) endDay();
}
function endDay(){
  S.dayResult=daySummary(S);
  S.mode='dayend';
}
function sellBasket(){
  const value=basketValue(S.basket);
  if(value<=0){ toast('Basket is empty — catch something worth selling first.'); return; }
  P.coins+=value; P.totalEarned+=value; S.basket=[]; S.basketCount=0; S.sellFlash=1;
  sfx.coin(); toast(`Sold the basket for ${value} coins. The market applauds politely.`);
  checkAchievements(); save();
}
function nextDay(){
  sellBasketSilent(); P.day++; save(); resetDay(); spawnAmbient();
  S.mode='idle';
  banner('DAY '+P.day);
  toast(`Day ${P.day}: ${weatherById(S.weather).name}. ${weatherById(S.weather).desc}`,4.5);
}
function sellBasketSilent(){ const v=basketValue(S.basket); P.coins+=v; P.totalEarned+=v; S.basket=[]; S.basketCount=0; }
function checkQuests(){
  for(const q of S.quests){
    q.progress=questProgress(q,S.dayStats);
    if(!q.done&&q.progress>=q.goal){ q.done=true; P.coins+=q.reward; sfx.quest();
      toast(`Quest complete: ${q.text} (+${q.reward} coins)`); save(); }
  }
}
function checkAchievements(){
  for(const a of ACHIEVEMENTS){
    if(!P.achievements.includes(a.id)&&a.test(P)){
      P.achievements.push(a.id); S.newAchievements.push(a.name);
      toast(`Achievement: ${a.name} — ${a.text}`); sfx.quest();
    }
  }
}
function splash(x,y,n){
  for(let i=0;i<n;i++) S.particles.push({x,y,vx:(rng()-0.5)*190,vy:-60-rng()*190,r:1.6+rng()*3,life:0.9});
}

// ---------- update ----------
let last=performance.now(), tGlobal=0;
function update(dt){
  tGlobal+=dt;
  S.toastT=Math.max(0,S.toastT-dt); S.bannerT=Math.max(0,S.bannerT-dt);
  S.sellFlash=Math.max(0,S.sellFlash-dt);
  S.particles=S.particles.filter(p=>{ p.life-=dt*1.4; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=520*dt; return p.life>0&&p.y<WATER_Y+26; });
  for(const a of S.ambient){ a.x+=a.dir*a.speed*dt;
    if(a.x<270){a.dir=1;} if(a.x>850){a.dir=-1;} a.y+=Math.sin(tGlobal*1.4+a.len)*7*dt; }
  // rod pose by state
  const baseTip={x:318,y:196};
  if(S.mode==='aiming'){ const pull=S.power;
    S.rodTip={x:baseTip.x-pull*66,y:baseTip.y+pull*44}; S.rodBend=pull*0.9; S.lean=-pull*0.25; }
  else if(S.mode==='casting'){ const f=S.castAnim;
    S.rodTip={x:baseTip.x+Math.sin(Math.min(1,f)*Math.PI)*44,y:baseTip.y-Math.sin(Math.min(1,f)*Math.PI)*36};
    S.rodBend=0.3*(1-f); S.lean=0.2; }
  else if(S.mode==='fight'&&S.fight){ const f=S.fight;
    S.rodTip={x:baseTip.x+f.tension*36,y:baseTip.y+f.tension*54};
    S.rodBend=f.tension*1.25; S.lean=-0.35-f.tension*0.4; }
  else { S.rodTip={x:baseTip.x+Math.sin(tGlobal*1.2)*4,y:baseTip.y+Math.sin(tGlobal*1.7)*5};
    S.rodBend=S.mode==='waiting'?0.14:0.05; S.lean=0; }

  if(S.mode==='aiming'){
    S.power+=S.powerDir*dt*1.15;
    if(S.power>=1){S.power=1;S.powerDir=-1;} if(S.power<=0){S.power=0;S.powerDir=1;}
  }
  if(S.mode==='casting'){
    S.castAnim+=dt*1.5;
    if(S.castAnim>=1) landBobber();
  }
  if(S.mode==='waiting'){
    S.waitT+=dt;
    if(S.bobber) S.bobber.dip=Math.max(0,(S.bobber.dip||0)-dt*3);
    if(S.nibbleIdx<S.nibbles.length&&S.waitT>=S.nibbles[S.nibbleIdx]){
      S.nibbleIdx++; if(S.bobber)S.bobber.dip=0.45; sfx.nibble();
      toast('A nibble… a taste, not a take. Wait for the plunge.',1.8);
    }
    if(S.biteWindow===0&&S.waitT>=S.biteAt){
      S.biteWindow=0.95; if(S.bobber)S.bobber.dip=1.6;
      banner('BITE!'); sfx.bite(); splash(S.bobber.x,WATER_Y+4,20);
    }else if(S.biteWindow>0){
      S.biteWindow-=dt;
      if(S.biteWindow<=0){
        const table=biteTable({spot:S.spot,time:S.time,weather:S.weather,bait:S.bait,depth:S.depth,rodId:P.rod});
        const sp=rollSpecies(table,rng);
        S.mode='idle'; S.bobber=null; banner('MISSED');
        toast(escapeText('late',sp)); advanceClock();
      }
    }
  }
  if(S.mode==='fight'&&S.fight){
    const input={ reel:!!(S.keys[' ']||S.keys['mouse']),
      steer:(S.keys['a']||S.keys['arrowleft'])?-1:(S.keys['d']||S.keys['arrowright'])?1:0 };
    if(input.reel&&Math.random()<0.5) sfx.reel();
    updateFight(S.fight,input,dt);
    const f=S.fight;
    if(f.phase==='jump'&&f.phaseT<dt*1.5){ sfx.jump(); splash(292+f.x*520,WATER_Y+4,30); }
    if(f.escaped){
      banner('IT ESCAPED'); toast(escapeText(f.escaped,f.sp),4.5);
      if(f.escaped==='snap') sfx.snap(); else sfx.splash();
      S.fight=null; S.mode='idle'; advanceClock();
    }else if(f.caught){ landFish(); }
  }
}

// ---------- drawing helpers ----------
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
function panel(x,y,w,h,fill='rgba(13,28,42,0.88)'){
  rr(x,y,w,h,14); ctx.fillStyle=fill; ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.16)'; ctx.lineWidth=1.4; ctx.stroke();
}
function text(str,x,y,size=16,color='#eef6f9',align='left',weight=600){
  ctx.font=`${weight} ${size}px system-ui, sans-serif`; ctx.textAlign=align;
  ctx.fillStyle=color; ctx.fillText(str,x,y);
}
function button(x,y,w,h,label,action,opts={}){
  const hover=S.mouse.x>=x&&S.mouse.x<=x+w&&S.mouse.y>=y&&S.mouse.y<=y+h;
  rr(x,y,w,h,10);
  ctx.fillStyle=opts.disabled?'rgba(90,105,120,0.55)':opts.active?'#e4572e':hover?'#f2a65a':'rgba(49,85,110,0.95)';
  ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.25)'; ctx.stroke();
  text(label,x+w/2,y+h/2+(opts.size||15)*0.36,opts.size||15,opts.disabled?'#b8c4ce':'#ffffff','center',700);
  if(!opts.disabled) S.buttons.push({x,y,w,h,action});
}
function meter(x,y,w,h,frac,color,label){
  rr(x,y,w,h,h/2); ctx.fillStyle='rgba(0,0,0,0.45)'; ctx.fill();
  if(frac>0){ rr(x,y,Math.max(h,w*clamp(frac,0,1)),h,h/2); ctx.fillStyle=color; ctx.fill(); }
  if(label) text(label,x,y-6,12.5,'#cfe0ea','left',700);
}

// ---------- scene overlays ----------
function drawLineAndBobber(t){
  const tip=S._tip||S.rodTip;
  ctx.lineWidth=1.7;
  if(S.mode==='casting'){
    const f=Math.min(1,S.castAnim);
    const x=lerp(S.castFrom.x,S.castTo.x,f);
    const y=lerp(S.castFrom.y,S.castTo.y,f)-Math.sin(f*Math.PI)*210;
    ctx.strokeStyle='rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(tip.x,tip.y);
    ctx.quadraticCurveTo((tip.x+x)/2,Math.min(tip.y,y)-40,x,y); ctx.stroke();
    drawBobber(x,y,0);
  }
  if(S.mode==='waiting'&&S.bobber){
    const dip=(S.bobber.dip||0)*13, bobY=WATER_Y+5+Math.sin(t*2.6)*2.6+dip;
    drawRipples(ctx,S.bobber.x,WATER_Y+8,t,S.biteWindow>0?1.7:0.8);
    ctx.strokeStyle='rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.moveTo(tip.x,tip.y);
    ctx.quadraticCurveTo((tip.x+S.bobber.x)/2,WATER_Y-46,S.bobber.x,bobY-8); ctx.stroke();
    drawBobber(S.bobber.x,bobY,S.bobber.dip||0);
    if(S.biteWindow>0){
      panel(S.bobber.x-150,WATER_Y-96,300,44,'rgba(10,24,38,0.88)');
      text('STRIKE!  SPACE / CLICK',S.bobber.x,WATER_Y-66,25,'#ffd97a','center',900);
      meter(S.bobber.x-80,WATER_Y-46,160,10,S.biteWindow/0.95,'#f2c14e');
    }
  }
  if(S.mode==='fight'&&S.fight){
    const f=S.fight;
    const fx=292+f.x*520, fy=WATER_Y+34+f.y*270;
    const strain=f.tension>0.82;
    ctx.strokeStyle=strain?'rgba(255,90,70,0.95)':'rgba(255,255,255,0.88)';
    ctx.lineWidth=strain?2.6:1.8;
    ctx.beginPath(); ctx.moveTo(tip.x,tip.y);
    const sag=(1-f.tension)*70;
    ctx.quadraticCurveTo((tip.x+fx)/2,Math.max(tip.y,fy)+sag*0.4-24,fx-Math.sign(f.dir||1)*30,fy);
    ctx.stroke();
    if(f.y<0.16) drawRipples(ctx,fx,WATER_Y+8,t,1.5);
    const len=clamp(64+f.fish.weight*7,64,190);
    drawFish(ctx,f.sp,fx,fy,len,f.dir<0?-1:1,t,{angle:f.phase==='jump'?-0.5*f.dir:0.08*f.dir});
    if(f.phase==='surge'||f.phase==='dive')
      text(f.phase==='dive'?'▼ DIVING — EASE OFF':'⚠ SURGE — RELEASE!',fx,Math.max(96,fy-74),21,'#ff9a7a','center',900);
    if(f.phase==='jump')
      text('IT LEAPS — LET GO!',fx,Math.max(96,fy-74),21,'#ffd97a','center',900);
    if(f.phase==='tired')
      text('TIRED — REEL! HOLD SPACE',fx,Math.max(96,fy-74),20,'#a7e8a0','center',900);
  }
  if(S.mode==='caught'&&S.caught){
    const c=S.caught, bobY=WATER_Y-58+Math.sin(t*3)*7;
    ctx.strokeStyle='rgba(255,255,255,0.85)'; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(tip.x,tip.y); ctx.lineTo(356,bobY); ctx.stroke();
    drawFish(ctx,c.sp,356,bobY+16,clamp(90+c.weight*9,90,215),1,t,{angle:-0.35});
    drawRipples(ctx,356,WATER_Y+10,t,1.4);
  }
}
function drawBobber(x,y,dip){
  ctx.fillStyle='#e4572e'; ctx.beginPath(); ctx.arc(x,y,8,Math.PI,0); ctx.fill();
  ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(x,y,8,0,Math.PI); ctx.fill();
  ctx.strokeStyle='#31556e'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x,y-8); ctx.lineTo(x,y-19-(dip>1?4:0)); ctx.stroke();
  ctx.fillStyle='#f2c14e'; ctx.beginPath(); ctx.arc(x,y-21-(dip>1?4:0),3.4,0,7); ctx.fill();
}
function drawTopBar(){
  panel(14,12,852,54);
  const w=weatherById(S.weather), spot=spotById(S.spot);
  text('🏮 LANTERN TIDE',28,46,21,'#ffd97a','left',900);
  text(`Day ${P.day} · ${timeById(S.time).name} · ${w.icon} ${w.name}`,238,46,16.5,'#eef6f9','left',700);
  text(`${spot.name}`,560,46,16.5,'#a8d3e6','left',700);
  text(`Cast ${Math.min(16,S.castInDay+ (S.mode==='idle'?1:0))}/16`,842,46,15,'#cfe0ea','right',700);
  // daylight progress
  meter(238,54,300,5,S.castInDay/16,'#f2a65a');
}
function drawAimUI(){
  panel(238,556,404,128);
  text('CAST POWER — release SPACE / mouse to throw',440,584,16,'#ffd97a','center',800);
  const x=268,y=600,w=344;
  const grad=ctx.createLinearGradient(x,0,x+w,0);
  grad.addColorStop(0,'#7fb069'); grad.addColorStop(0.72,'#f2c14e');
  grad.addColorStop(0.9,'#a7e8a0'); grad.addColorStop(1,'#e4572e');
  rr(x,y,w,22,11); ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fill();
  rr(x,y,Math.max(22,w*S.power),22,11); ctx.fillStyle=grad; ctx.fill();
  ctx.strokeStyle='#fff'; ctx.lineWidth=2.4;
  ctx.strokeRect(x+w*0.86,y-4,w*0.11,30);
  text('SWEET SPOT',x+w*0.915,y+44,12,'#a7e8a0','center',800);
  const dist=clamp(S.power*gear().rod.power,0,1);
  text(`Landing: ${depthName(depthForCast(dist,S.spot))} · wind drift ${weatherById(S.weather).drift>0.6?'strong':'light'}`,
    440,668,14.5,'#cfe0ea','center',600);
}
function drawFightUI(){
  const f=S.fight; if(!f) return;
  panel(196,566,488,132);
  text(`${f.sp.name} · ${f.fish.weight} kg — ${f.sp.pattern.toUpperCase()}`,440,592,17,'#ffd97a','center',850);
  const tcol=f.tension>0.82?'#ff5a46':f.tension>0.6?'#f2c14e':'#7fb069';
  meter(226,616,428,16,Math.min(1,f.tension),tcol,'LINE TENSION — red = snapping');
  meter(226,656,200,12,1-f.distance,'#4a9eda','DISTANCE TO DOCK');
  meter(454,656,200,12,f.stamina,'#b07fe8','FISH STAMINA');
  if(f.msgT>0) text(f.message,440,548,17,'#ffffff','center',800);
}
function drawCaughtCard(){
  const c=S.caught; if(!c) return;
  panel(452,120,404,330,'rgba(13,28,42,0.94)');
  text(c.trophy?'★ TROPHY CATCH ★':'CAUGHT!',654,158,25,'#ffd97a','center',900);
  drawFish(ctx,c.sp,654,226,clamp(120+c.weight*8,120,230),1,tGlobal);
  text(c.name,654,292,26,RARITY_COLOR[c.rarity],'center',900);
  text(`${RARITY[c.rarity]} · ${c.weight} kg · ${c.length} cm`,654,320,17,'#eef6f9','center',700);
  text(`Worth ${c.value} coins · +${c.xp} XP${c.perfect?' · Perfect strike!':''}`,654,346,16,'#a7e8a0','center',700);
  text(c.sp.blurb,654,374,13.5,'#b8cdd9','center',500);
  const isNew=!P.dex[c.speciesId];
  if(isNew) text('NEW SPECIES for the log!',654,398,15,'#ffd97a','center',850);
  button(486,408,172,40,'KEEP  (K)',()=>keepFish(false),{size:16});
  button(670,408,172,40,'RELEASE  (R)',()=>keepFish(true),{size:16});
}
function drawIdleUI(){
  panel(14,592,852,114);
  text('SPOT',28,620,13,'#8fb6c9','left',800);
  SPOTS.forEach((sp,i)=>{
    const locked=P.level<sp.unlock;
    button(28+i*138,628,130,36,locked?`🔒 Lv${sp.unlock}`:sp.name,()=>{
      S.spot=sp.id; spawnAmbient(); sfx.click();
      toast(`${sp.name}: ${sp.desc}`,3.4);
    },{active:S.spot===sp.id,disabled:locked,size:13.5});
  });
  text('BAIT',596,620,13,'#8fb6c9','left',800);
  BAITS.forEach((b,i)=>{
    const n=P.baitStock[b.id]||0;
    button(596+(i%3)*88,624+Math.floor(i/3)*34,82,30,`${b.name.split(' ')[1]||b.name} ×${n}`,()=>{
      S.bait=b.id; sfx.click(); toast(`${b.name}: ${b.desc}`,2.8);
    },{active:S.bait===b.id,size:12.5});
  });
  button(28,672,262,28,'🎣 HOLD SPACE / MOUSE TO CAST',()=>{},{disabled:true,size:14});
  text(`Rod: ${gear().rod.name} · Line: ${gear().line.name}`,
    310,690,13.5,'#b8cdd9','left',600);
}

// ---------- right panel: log / shop / dex / quests ----------
function drawPanel(){
  ctx.fillStyle='#0d1c2a'; ctx.fillRect(PANEL_X,0,W-PANEL_X,H);
  ctx.fillStyle='rgba(242,166,90,0.9)'; ctx.fillRect(PANEL_X,0,3,H);
  text(`🪙 ${P.coins}`,PANEL_X+20,40,22,S.sellFlash>0?'#a7e8a0':'#ffd97a','left',900);
  text(`Lv ${P.level}`,PANEL_X+150,40,19,'#eef6f9','left',850);
  meter(PANEL_X+216,28,150,11,P.xp/xpForLevel(P.level),'#b07fe8');
  text('XP',PANEL_X+374,40,13,'#b8cdd9','right',700);
  const tabs=[['log','📒 Log'],['shop','🛒 Shop'],['dex','🐟 Dex'],['quests','🎯 Quests']];
  tabs.forEach(([id,label],i)=>{
    button(PANEL_X+16+i*94,56,88,34,label,()=>{S.tab=id;sfx.click();},{active:S.tab===id,size:14.5});
  });
  if(S.tab==='log') drawLogTab();
  else if(S.tab==='shop') drawShopTab();
  else if(S.tab==='dex') drawDexTab();
  else drawQuestsTab();
  button(PANEL_X+16,H-46,110,34,isMuted()?'🔇 Sound':'🔊 Sound',()=>{initAudio();toggleMute();},{size:14});
  button(PANEL_X+136,H-46,110,34,'? Help (H)',()=>{S.help=!S.help;},{size:14});
  button(PANEL_X+256,H-46,128,34,'End day →',()=>{ if(S.mode==='idle') endDay(); },{size:14,disabled:S.mode!=='idle'});
}
function drawLogTab(){
  const x=PANEL_X+20; let y=126;
  text(`TODAY'S BASKET — ${S.basket.length} fish · ${basketValue(S.basket)} coins`,x,y,16.5,'#ffd97a','left',850); y+=14;
  button(x,y,170,36,`Sell basket (${basketValue(S.basket)})`,sellBasket,{size:14.5,disabled:S.basket.length===0});
  text(`Dex ${Object.keys(P.dex).length}/24 species`,x+356,y+23,14,'#a8d3e6','right',700);
  y+=56;
  if(S.dayLog.length===0){
    text('Nothing caught yet today.',x,y+16,15,'#8fb6c9');
    text('Cast at dawn for koi, rain for rares,',x,y+42,14,'#8fb6c9');
    text('night in the cove for the Tide King.',x,y+64,14,'#8fb6c9');
  }
  for(const f of S.dayLog.slice(0,9)){
    const sp=speciesById(f.speciesId);
    rr(x,y,360,44,9); ctx.fillStyle='rgba(255,255,255,0.06)'; ctx.fill();
    drawFish(ctx,sp,x+50,y+22,58,1,tGlobal);
    text(f.name,x+88,y+20,15.5,RARITY_COLOR[f.rarity],'left',800);
    text(`${f.weight} kg · ${f.length} cm${f.trophy?' · ★ trophy':''}`,x+88,y+38,13,'#b8cdd9');
    text(f.value?`${f.value} 🪙`:'released',x+352,y+28,14.5,f.value?'#ffd97a':'#8fb6c9','right',800);
    y+=50;
  }
  const sum=daySummary(S);
  text(`Day so far: ${sum.count} kept · ${sum.species} species · ${sum.perfect} perfect · ${sum.released} released`,
    x,H-66,13,'#8fb6c9','left',600);
}
function drawShopTab(){
  const x=PANEL_X+20; let y=122;
  text('MARKET & TACKLE',x,y,17,'#ffd97a','left',850); y+=12;
  button(x,y,220,34,`Sell basket (${basketValue(S.basket)} coins)`,sellBasket,{size:14.5,disabled:S.basket.length===0});
  y+=48;
  const nr=nextRod(P.rod), nl=nextLine(P.line);
  text('GEAR UPGRADES',x,y,14,'#8fb6c9','left',800); y+=10;
  if(nr){ text(`🎣 ${nr.name} — ${nr.price} 🪙`,x,y+20,15.5,'#eef6f9','left',750);
    text(nr.desc,x,y+40,12.5,'#8fb6c9');
    button(x+262,y+2,98,34,'Buy rod',()=>buyGear('rod'),{size:14,disabled:P.coins<nr.price}); y+=56;
  }else text('🎣 Best rod owned: '+gear().rod.name,x,y+20,15,'#a7e8a0','left',750),y+=34;
  if(nl){ text(`🧵 ${nl.name} — ${nl.price} 🪙`,x,y+20,15.5,'#eef6f9','left',750);
    text(nl.desc,x,y+40,12.5,'#8fb6c9');
    button(x+262,y+2,98,34,'Buy line',()=>buyGear('line'),{size:14,disabled:P.coins<nl.price}); y+=56;
  }else text('🧵 Best line owned: '+gear().line.name,x,y+20,15,'#a7e8a0','left',750),y+=34;
  text('BAIT (×5 packs)',x,y+8,14,'#8fb6c9','left',800); y+=20;
  for(const b of BAITS){
    text(`${b.name} ×${P.baitStock[b.id]||0}`,x,y+20,15,'#eef6f9','left',700);
    text(`${b.price*5} 🪙`,x+252,y+20,14,'#ffd97a','right',750);
    button(x+262,y,98,30,'Buy ×5',()=>buyBait(b),{size:13.5,disabled:P.coins<b.price*5});
    y+=38;
  }
  text('Tip: brass lures + storm + deep water = kings.',x,y+16,13,'#8fb6c9');
}
function buyGear(kind){
  const item=kind==='rod'?nextRod(P.rod):nextLine(P.line);
  if(!item||P.coins<item.price) return;
  P.coins-=item.price; if(kind==='rod')P.rod=item.id; else P.line=item.id;
  sfx.coin(); toast(`Bought the ${item.name}. ${item.desc}`); save();
}
function buyBait(b){
  if(P.coins<b.price*5) return;
  P.coins-=b.price*5; P.baitStock[b.id]=(P.baitStock[b.id]||0)+5;
  sfx.coin(); toast(`+5 ${b.name}.`); save();
}
function drawDexTab(){
  const x=PANEL_X+16; let y=118;
  text(`SPECIES LOG — ${Object.keys(P.dex).length}/24`,x+4,y,16.5,'#ffd97a','left',850); y+=12;
  SPECIES.forEach((sp,i)=>{
    const col=i%2, row=Math.floor(i/2);
    const cx=x+col*186, cy=y+row*44;
    const known=P.dex[sp.id];
    rr(cx,cy,180,40,8); ctx.fillStyle=known?'rgba(255,255,255,0.07)':'rgba(255,255,255,0.03)'; ctx.fill();
    if(known){ drawFish(ctx,sp,cx+36,cy+20,46,1,tGlobal);
      text(sp.name,cx+64,cy+18,11.5,RARITY_COLOR[sp.rarity],'left',750);
      text(`×${known.count} · best ${known.best}kg`,cx+64,cy+34,10.5,'#8fb6c9');
    }else{ drawFish(ctx,sp,cx+36,cy+20,46,1,tGlobal,{silhouette:true});
      text('???',cx+64,cy+18,12.5,'#5f7688','left',750);
      text(`${RARITY[sp.rarity]} · ${spotById(sp.spot[0]).name}`,cx+64,cy+34,10.5,'#5f7688');
    }
  });
}
function drawQuestsTab(){
  const x=PANEL_X+20; let y=126;
  text("TODAY'S QUESTS",x,y,17,'#ffd97a','left',850); y+=18;
  for(const q of S.quests){
    rr(x,y,360,58,10); ctx.fillStyle=q.done?'rgba(127,176,105,0.22)':'rgba(255,255,255,0.06)'; ctx.fill();
    text(`${q.done?'✓':'○'} ${q.text}`,x+14,y+24,15.5,q.done?'#a7e8a0':'#eef6f9','left',750);
    text(`+${q.reward} coins`,x+346,y+24,14,'#ffd97a','right',800);
    meter(x+14,y+38,288,9,clamp(q.progress/q.goal,0,1),q.done?'#7fb069':'#f2a65a');
    text(`${Math.min(q.progress,q.goal)}/${q.goal}`,x+346,y+52,11.5,'#8fb6c9','right',700);
    y+=68;
  }
  y+=8; text('ACHIEVEMENTS',x,y,15,'#ffd97a','left',850); y+=14;
  for(const a of ACHIEVEMENTS){
    const got=P.achievements.includes(a.id);
    text(`${got?'★':'☆'} ${a.name}`,x,y+18,14.5,got?'#ffd97a':'#7d95a8','left',750);
    text(a.text,x+170,y+18,12.5,'#8fb6c9');
    y+=26;
  }
  text(`Lifetime: ${P.totalCatches} fish · ${P.totalEarned} coins earned · best ${P.bestWeight} kg`,
    x,H-66,13,'#8fb6c9','left',600);
}

// ---------- overlays ----------
function drawTitle(){
  ctx.fillStyle='rgba(8,18,30,0.45)'; ctx.fillRect(0,0,SCENE_W,H);
  panel(150,120,580,430,'rgba(10,24,38,0.92)');
  text('🏮',440,196,54,'#ffd97a','center',900);
  text('LANTERN TIDE',440,256,52,'#ffd97a','center',900);
  text('a fishing day',440,292,21,'#a8d3e6','center',600);
  const lines=[
    '24 species · 4 spots · dawn to night · weather that matters',
    'Hold SPACE to aim the cast, release in the sweet spot.',
    'Nibbles lie — strike only when the bobber plunges.',
    'Reel in the tired moments, release in surges and jumps,',
    'steer A/D against darters. Fill the log, sell the basket,',
    'upgrade rod, line and bait — and one night, meet the Tide King.',
  ];
  lines.forEach((l,i)=>text(l,440,336+i*27,16.5,i===0?'#f2c49b':'#dbe9f2','center',i===0?750:550));
  button(320,512,240,48,'🎣  START FISHING',()=>{ initAudio(); S.mode='idle';
    toast(`Day ${P.day}: ${weatherById(S.weather).name} at ${spotById(S.spot).name}. Hold SPACE to cast.`,4.5);
  },{size:18});
}
function drawDayEnd(){
  const r=S.dayResult||daySummary(S);
  ctx.fillStyle='rgba(8,14,26,0.55)'; ctx.fillRect(0,0,SCENE_W,H);
  panel(190,110,500,470,'rgba(10,24,38,0.95)');
  text(`🌙 DAY ${P.day} — MARKET CLOSE`,440,162,29,'#ffd97a','center',900);
  if(r.best) drawFish(ctx,r.best.sp||speciesById(r.best.speciesId),440,232,170,1,tGlobal);
  const rows=[
    ['Fish kept',`${r.count}`],['Species today',`${r.species}`],
    ['Best fish',r.best?`${r.best.name} · ${r.best.weight} kg`:'—'],
    ['Perfect strikes',`${r.perfect}`],['Released',`${r.released}`],
    ['Basket value',`${r.value} coins`],
  ];
  rows.forEach(([k,v],i)=>{
    text(k,262,306+i*34,16.5,'#8fb6c9','left',650);
    text(v,618,306+i*34,16.5,'#eef6f9','right',800);
  });
  button(262,516,170,44,'Sell basket',sellBasket,{size:16,disabled:S.basket.length===0});
  button(448,516,170,44,`Day ${P.day+1} →`,nextDay,{size:16});
}
function drawHelp(){
  panel(120,86,640,548,'rgba(10,24,38,0.96)');
  text('HOW TO FISH',440,132,28,'#ffd97a','center',900);
  const lines=[
    ['CAST','Hold SPACE / mouse: power sweeps. Release in the green sweet spot'],
    ['','for a Perfect cast. Rod power sets reach; wind drifts the landing.'],
    ['BITE','Small dips are nibbles — striking then scares the fish. When the'],
    ['','bobber PLUNGES and BITE! shows, strike fast. Early = Perfect hook.'],
    ['FIGHT','Hold SPACE / mouse to reel. Tension in the red snaps the line.'],
    ['','Release during SURGE, DIVE and JUMP. Reel hard when it is TIRED.'],
    ['STEER','A / D (or ←/→) against a darter or runner calms it; with it, worse.'],
    ['WHERE','Spot × time × weather × bait × depth decide who bites. Rain and'],
    ['','storms wake rare fish. Night cove + brass lure tempts the Tide King.'],
    ['DAY','16 casts from dawn to night. Sell the basket, buy gear and bait,'],
    ['','finish 3 daily quests, complete the 24-species log.'],
    ['KEYS','1-4 spots · Q/W bait · K keep · R release · H help · M mute'],
  ];
  lines.forEach(([k,v],i)=>{
    if(k) text(k,168,176+i*34,15,'#f2a65a','left',850);
    text(v,262,176+i*34,15,'#dbe9f2','left',550);
  });
  button(350,584,180,38,'Close (H)',()=>{S.help=false;},{size:15});
}
function drawToastAndBanner(){
  if(S.bannerT>0){
    const a=clamp(S.bannerT,0,1);
    ctx.globalAlpha=a;
    text(S.banner,440,164,42,'#ffd97a','center',900);
    ctx.globalAlpha=1;
  }
  if(S.toastT>0&&S.toast){
    panel(90,86,700,40,'rgba(10,24,38,0.9)');
    text(S.toast,440,112,15.5,'#eef6f9','center',650);
  }
}

// ---------- render ----------
function render(){
  S.buttons=[];
  S.basketCount=S.basket.length;
  drawScene(ctx,S,tGlobal);
  drawLineAndBobber(tGlobal);
  drawSplash(ctx,S.particles);
  drawTopBar();
  if(S.mode==='aiming') drawAimUI();
  if(S.mode==='fight') drawFightUI();
  if(S.mode==='idle') drawIdleUI();
  if(S.mode==='caught') drawCaughtCard();
  drawPanel();
  if(S.mode==='title') drawTitle();
  if(S.mode==='dayend') drawDayEnd();
  if(S.help) drawHelp();
  drawToastAndBanner();
}
function frame(now){
  const dt=clamp((now-last)/1000,0,0.05); last=now;
  update(dt); render();
  requestAnimationFrame(frame);
}

// ---------- input ----------
function canvasPos(e){
  const r=canvas.getBoundingClientRect();
  return { x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height };
}
canvas.addEventListener('pointermove',e=>{ S.mouse=canvasPos(e); });
canvas.addEventListener('pointerdown',e=>{
  initAudio(); S.mouse=canvasPos(e);
  const b=S.buttons.find(b=>S.mouse.x>=b.x&&S.mouse.x<=b.x+b.w&&S.mouse.y>=b.y&&S.mouse.y<=b.y+b.h);
  if(b){ b.action(); return; }
  if(S.mouse.x<PANEL_X){
    S.keys['mouse']=true;
    if(S.mode==='idle') startCastAim();
    else if(S.mode==='waiting') strike();
  }
});
window.addEventListener('pointerup',()=>{
  if(S.keys['mouse']&&S.mode==='aiming') releaseCast();
  S.keys['mouse']=false;
});
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if([' ','arrowleft','arrowright'].includes(k)) e.preventDefault();
  if(e.repeat) return;
  initAudio(); S.keys[k]=true;
  if(k===' '){
    if(S.mode==='idle') startCastAim();
    else if(S.mode==='waiting') strike();
    else if(S.mode==='title'){ S.mode='idle'; }
  }
  if(k==='h') S.help=!S.help;
  if(k==='m'){ initAudio(); toggleMute(); }
  if(k==='k'&&S.mode==='caught') keepFish(false);
  if(k==='r'&&S.mode==='caught') keepFish(true);
  if(['1','2','3','4'].includes(k)&&S.mode==='idle'){
    const sp=SPOTS[Number(k)-1];
    if(P.level>=sp.unlock){ S.spot=sp.id; spawnAmbient(); toast(sp.name+': '+sp.desc,3.2); }
    else toast(`${sp.name} unlocks at level ${sp.unlock}.`);
  }
  if((k==='q'||k==='w')&&S.mode==='idle'){
    const i=BAITS.findIndex(b=>b.id===S.bait);
    S.bait=BAITS[(i+(k==='w'?1:BAITS.length-1))%BAITS.length].id;
    toast('Bait: '+baitById(S.bait).name,1.8);
  }
});
window.addEventListener('keyup',e=>{
  const k=e.key.toLowerCase(); S.keys[k]=false;
  if(k===' '&&S.mode==='aiming') releaseCast();
});

// ---------- screenshot staging (?shot=cover|cast|catch|dex) ----------
function stageShot(name){
  // A rich, honest mid-game state: real systems, seeded, no fake UI.
  P={...freshProfile(),coins:486,level:6,xp:210,rod:'carbon',line:'braid',
    baitStock:{crumb:6,worm:9,dough:5,shrimp:7,fly:4,lure:5},day:4,totalCatches:37,totalEarned:1840,bestWeight:6.4,
    dex:{minnow:{count:5,best:0.28},perch:{count:6,best:1.02},bluegill:{count:4,best:0.55},
      catfish:{count:2,best:3.9},koi:{count:1,best:2.6},trout:{count:3,best:2.1},pike:{count:2,best:4.8},
      bass:{count:3,best:3.4},mackerel:{count:4,best:0.9},seabream:{count:2,best:1.9},
      moonfish:{count:1,best:1.4},salmon:{count:1,best:5.2}}};
  resetDay(); S.weather='rain'; S.time='dusk'; S.castInDay=9; S.spot='cove'; S.bait='lure';
  const mk=(id,kg)=>{ const sp=speciesById(id);
    return {speciesId:id,name:sp.name,weight:kg,length:Math.round(20+kg*14),rarity:sp.rarity,
      value:Math.round(sp.price*kg*1.2),trophy:false,xp:20,sp,perfect:false}; };
  S.basket=[mk('salmon',4.6),mk('seabream',1.8),mk('moonfish',1.35),mk('perch',0.94)];
  S.dayLog=[...S.basket].reverse();
  S.dayStats={catches:4,rare:2,big:1,value:basketValue(S.basket),species:new Set(S.basket.map(f=>f.speciesId)),perfect:1,released:1};
  S.quests.forEach((q,i)=>{ q.progress=questProgress(q,S.dayStats); q.done=q.progress>=q.goal; });
  spawnAmbient();
  if(name==='cover'||name==='play'){
    S.mode='fight'; S.tab='log';
    const sp=speciesById('koiKing');
    const fish={speciesId:sp.id,name:sp.name,weight:8.4,length:96,rarity:4,value:3225,trophy:true,xp:60};
    S.fight=startFight(sp,fish,gear(),true);
    Object.assign(S.fight,{distance:0.52,x:0.52,y:-0.05,phase:'jump',phaseT:0.42,tension:0.74,stamina:0.46,dir:1,msgT:0});
    banner('PERFECT STRIKE!');
    toast('The Tide King leaps — release the reel, then take line when it tires!',5);
  }else if(name==='cast'||name==='start'){
    S.mode='waiting'; S.spot='pond'; S.time='dawn'; S.weather='cloud'; S.bait='dough'; S.tab='quests';
    spawnAmbient();
    S.bobber={x:612,y:WATER_Y+6,dip:1.6}; S.depth=1; S.biteWindow=0.72; S.biteAt=3; S.waitT=3;
    banner('BITE!');
    toast('The bobber plunges — this is the real take. Strike now!',5);
  }else if(name==='catch'||name==='end'){
    S.mode='caught'; S.tab='shop'; S.spot='harbor'; S.time='day'; S.weather='sunny'; S.bait='shrimp';
    spawnAmbient();
    const sp=speciesById('tuna');
    S.caught={speciesId:'tuna',name:sp.name,weight:12.6,length:118,rarity:3,value:1663,trophy:true,xp:52,sp,perfect:true,released:false};
    banner('EPIC CATCH!');
    toast('A trophy bluefin off the pier — keep it for the market, or release it?',5);
  }else if(name==='dex'){
    S.mode='idle'; S.tab='dex'; S.spot='marsh'; S.time='day'; S.weather='sunny'; S.bait='fly';
    spawnAmbient();
    toast('Reed Marsh by day: pike in the reeds, frogfish pretending to be leaves.',5);
  }
  S.toastT=99; S.bannerT=name==='dex'?0:99;
}
const shot=params.get('shot');
if(shot) stageShot(shot);
requestAnimationFrame(frame);
