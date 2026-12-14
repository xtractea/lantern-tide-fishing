// render-scene.js — sky, water, dock, angler and weather for each spot and hour.
// The scene is 880x720; the right 400px belongs to the log/shop panel (main.js).
import { spotById, timeById } from './spots-weather.js';
import { drawFish } from './render-fish.js';
export const SCENE_W=880, H=720, WATER_Y=368;
function lerpColor(a,b,f){
  const pa=[1,3,5].map(i=>parseInt(a.substr(i,2),16)), pb=[1,3,5].map(i=>parseInt(b.substr(i,2),16));
  return 'rgb('+pa.map((v,i)=>Math.round(v+(pb[i]-v)*f)).join(',')+')';
}
export function drawScene(ctx, st, t){
  const spot=spotById(st.spot), time=timeById(st.time), night=st.time==='night'||st.spot==='cove';
  // sky
  const sky=ctx.createLinearGradient(0,0,0,WATER_Y);
  sky.addColorStop(0,lerpColor(spot.sky[0],time.sky[0],0.55));
  sky.addColorStop(1,lerpColor(spot.sky[1],time.sky[1],0.55));
  if(st.weather==='storm'||st.weather==='rain'){ sky.addColorStop(0,'#5a6a7a'); }
  ctx.fillStyle=sky; ctx.fillRect(0,0,SCENE_W,WATER_Y);
  if(night){ // stars
    ctx.fillStyle='rgba(255,255,255,0.85)';
    for(let i=0;i<90;i++){ const sx=(i*137.5)%SCENE_W, sy=(i*61.3)%300;
      ctx.globalAlpha=0.35+0.65*Math.abs(Math.sin(t*1.3+i)); ctx.fillRect(sx,sy,2,2); }
    ctx.globalAlpha=1;
    // moon + halo
    const mx=700,my=92;
    const halo=ctx.createRadialGradient(mx,my,10,mx,my,110);
    halo.addColorStop(0,'rgba(230,240,255,0.5)'); halo.addColorStop(1,'rgba(230,240,255,0)');
    ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(mx,my,110,0,7); ctx.fill();
    ctx.fillStyle='#f4f1de'; ctx.beginPath(); ctx.arc(mx,my,34,0,7); ctx.fill();
    ctx.fillStyle='rgba(180,190,205,0.5)';
    [[-10,-6,7],[12,10,5],[4,-16,4]].forEach(([dx,dy,r])=>{ ctx.beginPath(); ctx.arc(mx+dx,my+dy,r,0,7); ctx.fill(); });
  }else{
    const sx=680, sy=300-time.sun*230;
    const halo=ctx.createRadialGradient(sx,sy,8,sx,sy,150);
    halo.addColorStop(0,'rgba(255,236,170,0.75)'); halo.addColorStop(1,'rgba(255,236,170,0)');
    ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(sx,sy,150,0,7); ctx.fill();
    ctx.fillStyle='#fff3c4'; ctx.beginPath(); ctx.arc(sx,sy,36,0,7); ctx.fill();
    ctx.fillStyle='#ffd97a'; ctx.beginPath(); ctx.arc(sx,sy,29,0,7); ctx.fill();
    // birds
    ctx.strokeStyle='rgba(40,60,80,0.65)'; ctx.lineWidth=2;
    for(let i=0;i<5;i++){ const bx=((t*22+i*190)%980)-50, by=70+i*26+Math.sin(t*2+i)*6, f=Math.sin(t*7+i*2)*5;
      ctx.beginPath(); ctx.moveTo(bx-11,by+f); ctx.quadraticCurveTo(bx,by-4,bx+11,by+f); ctx.stroke(); }
  }
  // clouds
  const grey=(st.weather==='rain'||st.weather==='storm'||st.weather==='cloud');
  for(let i=0;i<6;i++){
    const cx=((i*230+t*(st.weather==='wind'||st.weather==='storm'?26:7))%1040)-80, cy=52+i*30;
    ctx.fillStyle=grey?'rgba(105,118,132,0.88)':'rgba(255,255,255,0.88)';
    [[0,0,52],[42,8,38],[-44,10,36],[8,-16,36]].forEach(([dx,dy,r])=>{
      ctx.beginPath(); ctx.ellipse(cx+dx,cy+dy,r,r*0.42,0,0,7); ctx.fill(); });
  }
  // far hills + treeline
  ctx.fillStyle=spot.hill; ctx.globalAlpha=0.55;
  ctx.beginPath(); ctx.moveTo(0,WATER_Y);
  for(let x=0;x<=SCENE_W;x+=40) ctx.lineTo(x,WATER_Y-58-Math.sin(x*0.008+2)*34-Math.sin(x*0.021)*12);
  ctx.lineTo(SCENE_W,WATER_Y); ctx.closePath(); ctx.fill(); ctx.globalAlpha=1;
  ctx.fillStyle=night?'#1c2b33':spot.hill;
  for(let i=0;i<26;i++){ const tx=18+i*35, th=34+((i*53)%38);
    ctx.beginPath(); ctx.moveTo(tx,WATER_Y-6); ctx.lineTo(tx+11,WATER_Y-6-th); ctx.lineTo(tx+22,WATER_Y-6); ctx.closePath(); ctx.fill(); }
  drawSpotProps(ctx,st,t,night);
  // water
  const wat=ctx.createLinearGradient(0,WATER_Y,0,H);
  wat.addColorStop(0,spot.water[0]); wat.addColorStop(1,spot.water[1]);
  ctx.fillStyle=wat; ctx.fillRect(0,WATER_Y,SCENE_W,H-WATER_Y);
  // sun/moon glitter path
  const gx=night?700:680;
  for(let i=0;i<46;i++){ const gy=WATER_Y+8+i*7.4, spread=14+i*1.7;
    const gx2=gx+Math.sin(t*2.2+i*1.7)*spread;
    ctx.fillStyle=night?'rgba(220,235,255,0.35)':'rgba(255,240,190,0.4)';
    ctx.fillRect(gx2-(10+i*0.5),gy,20+i,2.4); }
  // wave lines
  ctx.lineWidth=2;
  for(let r=0;r<9;r++){ const wy=WATER_Y+18+r*38;
    ctx.strokeStyle=`rgba(255,255,255,${0.20-r*0.016})`;
    ctx.beginPath();
    for(let x=0;x<=SCENE_W;x+=26){ const yy=wy+Math.sin(x*0.02+t*(1.6+r*0.14)+r*2)*3.2;
      x===0?ctx.moveTo(x,yy):ctx.lineTo(x,yy); }
    ctx.stroke(); }
  // depth zone markers (shallows / mid / deep)
  ctx.font='600 13px system-ui'; ctx.textAlign='center';
  [['SHALLOWS',360],['MID-WATER',560],['DEEP',770]].forEach(([label,x])=>{
    ctx.fillStyle='rgba(255,255,255,0.55)'; ctx.fillText(label,x,H-14);
    ctx.strokeStyle='rgba(255,255,255,0.16)'; ctx.setLineDash([4,7]);
    ctx.beginPath(); ctx.moveTo(x-92,WATER_Y+8); ctx.lineTo(x-92,H-30); ctx.stroke(); ctx.setLineDash([]);
  });
  // ambient fish silhouettes cruising under the surface
  (st.ambient||[]).forEach((a,i)=>{
    drawFish(ctx,a.sp,a.x,a.y,a.len,a.dir,t,{silhouette:true,phase:i*1.7});
  });
  drawDockAndAngler(ctx,st,t,night);
  if(st.weather==='rain'||st.weather==='storm') drawRain(ctx,t,st.weather==='storm');
  if(st.weather==='wind'||st.weather==='storm') drawWindStreaks(ctx,t);
}
function drawSpotProps(ctx,st,t,night){
  if(st.spot==='pond'){ // willow, left
    ctx.strokeStyle='#4c5b3a'; ctx.lineWidth=13; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(52,WATER_Y); ctx.quadraticCurveTo(66,240,120,168); ctx.stroke();
    ctx.strokeStyle=night?'#2e4a38':'#6a9a52'; ctx.lineWidth=3;
    for(let i=0;i<34;i++){ const bx=58+i*4.6, sway=Math.sin(t*1.4+i)*7;
      ctx.beginPath(); ctx.moveTo(bx,150+Math.sin(i)*16);
      ctx.quadraticCurveTo(bx+sway,240,bx+sway*1.6,318+((i*29)%40)); ctx.stroke(); }
    ctx.fillStyle=night?'#33523e':'#7fae5f';
    ctx.beginPath(); ctx.ellipse(128,146,104,46,0,0,7); ctx.fill();
    // lily pads + lotus
    for(let i=0;i<7;i++){ const lx=300+i*76+Math.sin(t+i*2)*4, ly=WATER_Y+26+((i*47)%70);
      ctx.fillStyle='#4f8a4c'; ctx.beginPath(); ctx.ellipse(lx,ly,26,8,0,0.4,6.6); ctx.fill();
      if(i%3===0){ ctx.fillStyle='#f2a7c3'; ctx.beginPath(); ctx.ellipse(lx,ly-7,7,10,0,0,7); ctx.fill(); } }
  }
  if(st.spot==='marsh'){ // reed beds
    for(let bed=0;bed<3;bed++){ const bx=270+bed*240;
      for(let i=0;i<22;i++){ const rx=bx+i*6, rh=70+((i*37+bed*13)%66), sway=Math.sin(t*1.8+i+bed)*6;
        ctx.strokeStyle=i%4?'#5c7a3d':'#7a9a4a'; ctx.lineWidth=3.4;
        ctx.beginPath(); ctx.moveTo(rx,WATER_Y+16);
        ctx.quadraticCurveTo(rx+sway,WATER_Y-rh*0.6,rx+sway*1.7,WATER_Y-rh); ctx.stroke();
        if(i%5===0){ ctx.fillStyle='#7a4a2b'; ctx.beginPath();
          ctx.ellipse(rx+sway*1.7,WATER_Y-rh-8,4.5,13,0.15,0,7); ctx.fill(); } } }
  }
  if(st.spot==='harbor'){ // boats + crates + gulls on posts
    [[560,0.9],[742,0.65]].forEach(([bx,s],i)=>{
      const bob=Math.sin(t*1.5+i*2)*4;
      ctx.fillStyle=i?'#8c4a32':'#31556e';
      ctx.beginPath(); ctx.moveTo(bx-58*s,WATER_Y-8+bob); ctx.lineTo(bx+58*s,WATER_Y-8+bob);
      ctx.lineTo(bx+38*s,WATER_Y+16+bob); ctx.lineTo(bx-38*s,WATER_Y+16+bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='#5b4632'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(bx,WATER_Y-8+bob); ctx.lineTo(bx,WATER_Y-96*s+bob); ctx.stroke();
      ctx.fillStyle='rgba(250,246,235,0.95)';
      ctx.beginPath(); ctx.moveTo(bx+4,WATER_Y-94*s+bob); ctx.lineTo(bx+4,WATER_Y-16+bob);
      ctx.lineTo(bx+44*s,WATER_Y-16+bob); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle='#8a6a48'; ctx.fillRect(196,WATER_Y-34,40,34); ctx.fillRect(206,WATER_Y-62,32,28);
    ctx.strokeStyle='#6b4f30'; ctx.lineWidth=2; ctx.strokeRect(196,WATER_Y-34,40,34);
  }
  if(st.spot==='cove'){ // rock arch + glowing plankton
    ctx.fillStyle='#1d2745';
    ctx.beginPath(); ctx.moveTo(760,WATER_Y+30); ctx.lineTo(806,190); ctx.lineTo(880,150);
    ctx.lineTo(880,WATER_Y+30); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0,WATER_Y+20); ctx.lineTo(0,210); ctx.lineTo(64,262); ctx.lineTo(90,WATER_Y+20);
    ctx.closePath(); ctx.fill();
    for(let i=0;i<60;i++){ const px=(i*149)%SCENE_W, py=WATER_Y+16+((i*83)%300);
      ctx.fillStyle=`rgba(140,220,255,${0.25+0.55*Math.abs(Math.sin(t*2+i*1.3))})`;
      ctx.beginPath(); ctx.arc(px+Math.sin(t+i)*6,py,2.2,0,7); ctx.fill(); }
  }
  // paper lanterns strung over the dock (the game's namesake)
  ctx.strokeStyle='rgba(30,30,40,0.55)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(18,120); ctx.quadraticCurveTo(150,168,292,112); ctx.stroke();
  for(let i=0;i<6;i++){ const f=i/5, lx=18+f*274, ly=120+Math.sin(f*Math.PI)*34-f*8+Math.sin(t*2+i)*2;
    const glow=night||st.time==='dusk';
    if(glow){ const g=ctx.createRadialGradient(lx,ly+12,2,lx,ly+12,44);
      g.addColorStop(0,'rgba(255,190,90,0.55)'); g.addColorStop(1,'rgba(255,190,90,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(lx,ly+12,44,0,7); ctx.fill(); }
    ctx.fillStyle=i%2?'#f2a65a':'#e4572e';
    ctx.beginPath(); ctx.ellipse(lx,ly+12,11,14,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,240,200,0.9)'; ctx.fillRect(lx-5,ly-3,10,3); ctx.fillRect(lx-5,ly+24,10,3);
  }
}
function drawDockAndAngler(ctx,st,t,night){
  const dockY=WATER_Y+34;
  // posts + planks
  ctx.fillStyle='#5b4632';
  [36,120,204].forEach(px=>ctx.fillRect(px,dockY,13,96));
  for(let i=0;i<7;i++){ ctx.fillStyle=i%2?'#8a6a48':'#7a5c3e';
    ctx.fillRect(8+i*36,dockY-12,34,13); }
  ctx.fillStyle='rgba(255,255,255,0.14)'; ctx.fillRect(8,dockY-12,252,3);
  // tackle box + basket
  ctx.fillStyle='#31556e'; ctx.fillRect(34,dockY-40,46,28);
  ctx.fillStyle='#f2c14e'; ctx.fillRect(50,dockY-47,14,8);
  ctx.fillStyle='#a97c50'; ctx.beginPath();
  ctx.moveTo(196,dockY-12); ctx.lineTo(204,dockY-42); ctx.lineTo(238,dockY-42); ctx.lineTo(246,dockY-12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='#7a5c3e'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(221,dockY-42,17,Math.PI,0); ctx.stroke();
  if(st.basketCount>0){ ctx.fillStyle='#c9d4d8';
    ctx.beginPath(); ctx.ellipse(221,dockY-44,15,6,0.4,0,7); ctx.fill(); }
  // angler (side view, seated on a stool)
  const ax=150, ay=dockY-12, lean=st.lean||0;
  ctx.fillStyle='#6b4f30'; ctx.fillRect(ax-16,ay-26,34,7); ctx.fillRect(ax-12,ay-19,6,19); ctx.fillRect(ax+8,ay-19,6,19);
  ctx.strokeStyle='#2e4a5e'; ctx.lineWidth=11; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(ax-2,ay-30); ctx.lineTo(ax+26,ay-16); ctx.lineTo(ax+30,ay-2); ctx.stroke(); // leg
  ctx.beginPath(); ctx.moveTo(ax-6,ay-30); ctx.lineTo(ax+16,ay-12); ctx.lineTo(ax+16,ay-1); ctx.stroke();
  ctx.strokeStyle='#e4572e'; ctx.lineWidth=17; // jacket torso, leaning into the fight
  ctx.beginPath(); ctx.moveTo(ax-4,ay-30); ctx.lineTo(ax+6+lean*16,ay-78); ctx.stroke();
  ctx.fillStyle='#f2c49b'; ctx.beginPath(); ctx.arc(ax+10+lean*18,ay-92,13,0,7); ctx.fill(); // head
  ctx.fillStyle='#f4d35e'; // straw hat
  ctx.beginPath(); ctx.ellipse(ax+10+lean*18,ay-100,24,6,lean*0.2,0,7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax+10+lean*18,ay-105,13,9,0,Math.PI,0); ctx.fill();
  // rod: grip at hands, tip bends with cast/fight state (st.rodTip computed by main)
  const grip={x:ax+26+lean*14,y:ay-66}, tip=st.rodTip||{x:ax+150,y:ay-150};
  const bend=st.rodBend||0;
  ctx.strokeStyle='#4a3220'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(grip.x-16,grip.y+9); ctx.lineTo(grip.x+8,grip.y-4); ctx.stroke();
  ctx.strokeStyle='#7a4a2b'; ctx.lineWidth=3.4;
  ctx.beginPath(); ctx.moveTo(grip.x,grip.y);
  ctx.quadraticCurveTo(grip.x+(tip.x-grip.x)*0.55, grip.y+(tip.y-grip.y)*0.55-bend*26, tip.x,tip.y);
  ctx.stroke();
  ctx.strokeStyle='#e4572e'; ctx.lineWidth=11; // arm to grip
  ctx.beginPath(); ctx.moveTo(ax+6+lean*16,ay-72); ctx.lineTo(grip.x,grip.y); ctx.stroke();
  ctx.fillStyle='#f2c49b'; ctx.beginPath(); ctx.arc(grip.x,grip.y,6,0,7); ctx.fill();
  // reel
  ctx.fillStyle='#c9d4d8'; ctx.beginPath(); ctx.arc(grip.x+2,grip.y+11,7,0,7); ctx.fill();
  ctx.fillStyle='#31556e'; ctx.beginPath(); ctx.arc(grip.x+2,grip.y+11,3,0,7); ctx.fill();
  st._grip=grip; st._tip=tip;
}
function drawRain(ctx,t,storm){
  ctx.strokeStyle='rgba(200,225,245,0.55)'; ctx.lineWidth=1.6;
  const n=storm?170:110, slant=storm?9:4;
  ctx.beginPath();
  for(let i=0;i<n;i++){ const rx=((i*97+t*640)%940)-30, ry=((i*61+t*820)%760)-20;
    ctx.moveTo(rx,ry); ctx.lineTo(rx-slant,ry+17); }
  ctx.stroke();
  // rain rings on the water
  ctx.strokeStyle='rgba(255,255,255,0.35)';
  for(let i=0;i<26;i++){ const rx=(i*173)%SCENE_W, ry=WATER_Y+14+((i*97)%320);
    const ph=((t*1.6+i*0.37)%1);
    ctx.globalAlpha=0.5*(1-ph);
    ctx.beginPath(); ctx.ellipse(rx,ry,4+ph*15,(4+ph*15)*0.32,0,0,7); ctx.stroke(); }
  ctx.globalAlpha=1;
}
function drawWindStreaks(ctx,t){
  ctx.strokeStyle='rgba(255,255,255,0.4)'; ctx.lineWidth=2.4; ctx.lineCap='round';
  for(let i=0;i<9;i++){ const wy=90+i*58, wx=((t*300+i*260)%1080)-100;
    ctx.beginPath(); ctx.moveTo(wx,wy);
    ctx.quadraticCurveTo(wx+46,wy-9,wx+96,wy+Math.sin(t*3+i)*5); ctx.stroke(); }
}
export function drawRipples(ctx,x,y,t,strength=1,color='255,255,255'){
  for(let i=0;i<3;i++){ const ph=((t*0.9+i/3)%1);
    ctx.strokeStyle=`rgba(${color},${0.65*(1-ph)*strength})`; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.ellipse(x,y,6+ph*44*strength,(6+ph*44*strength)*0.3,0,0,7); ctx.stroke(); }
}
export function drawSplash(ctx,particles){
  particles.forEach(p=>{ ctx.fillStyle=`rgba(230,246,255,${Math.max(0,p.life)})`;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill(); });
}
