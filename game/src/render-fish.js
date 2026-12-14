// render-fish.js — every species is painted from its shape recipe: body, fins, markings, eye.
// drawFish(ctx, species, x, y, lengthPx, flip, t, opts) — t drives the tail wiggle.
export function drawFish(ctx, sp, x, y, len, flip=1, t=0, opts={}){
  const wig=Math.sin(t*9+(opts.phase||0))*0.10;
  ctx.save(); ctx.translate(x,y); ctx.scale(flip,1); ctx.rotate((opts.angle||0)+wig*0.35);
  if(sp.glow && !opts.silhouette){
    const g=ctx.createRadialGradient(0,0,2,0,0,len*0.85);
    g.addColorStop(0,sp.glow+'55'); g.addColorStop(1,sp.glow+'00');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,len*0.85,0,7); ctx.fill();
  }
  const body=opts.silhouette?'rgba(10,30,45,0.38)':sp.color;
  const belly=opts.silhouette?body:sp.belly, fin=opts.silhouette?body:sp.fin;
  const h=len*(sp.shape==='round'?0.62:sp.shape==='deep'?0.5:sp.shape==='flat'||sp.shape==='ray'?0.3:sp.shape==='eel'?0.16:0.34);
  ctx.fillStyle=fin;
  // tail fin (forked, wagging)
  ctx.save(); ctx.translate(-len*0.42,0); ctx.rotate(wig);
  ctx.beginPath(); ctx.moveTo(0,0);
  ctx.quadraticCurveTo(-len*0.22,-h*0.85,-len*0.30,-h*0.95);
  ctx.quadraticCurveTo(-len*0.20,0,-len*0.30,h*0.95);
  ctx.quadraticCurveTo(-len*0.22,h*0.85,0,0); ctx.fill(); ctx.restore();
  // dorsal fin
  ctx.beginPath(); ctx.moveTo(-len*0.18,-h*0.42);
  ctx.quadraticCurveTo(0,-h*0.95,len*0.22,-h*0.40);
  ctx.quadraticCurveTo(0,-h*0.55,-len*0.18,-h*0.42); ctx.fill();
  if(sp.shape==='seahorse'){ drawSeahorse(ctx,sp,len,body,fin,opts); ctx.restore(); return; }
  if(sp.shape==='squid'){ drawSquid(ctx,sp,len,body,fin,t,opts); ctx.restore(); return; }
  // body
  const grad=ctx.createLinearGradient(0,-h/2,0,h/2);
  grad.addColorStop(0,body); grad.addColorStop(0.62,body); grad.addColorStop(1,belly);
  ctx.fillStyle=grad;
  ctx.beginPath();
  if(sp.shape==='flat'||sp.shape==='ray'){
    ctx.ellipse(0,0,len*0.5,h*0.9,0,0,7);
  }else if(sp.shape==='puffer'){
    ctx.ellipse(0,0,len*0.42,h*0.78,0,0,7);
  }else{
    ctx.moveTo(len*0.5,0);
    ctx.quadraticCurveTo(len*0.28,-h*0.58,-len*0.05,-h*0.5);
    ctx.quadraticCurveTo(-len*0.38,-h*0.42,-len*0.46,0);
    ctx.quadraticCurveTo(-len*0.38,h*0.42,-len*0.05,h*0.5);
    ctx.quadraticCurveTo(len*0.28,h*0.58,len*0.5,0);
  }
  ctx.fill();
  ctx.save(); ctx.clip();
  if(!opts.silhouette){
    if(sp.stripes){ ctx.fillStyle='rgba(20,40,50,0.35)';
      for(let i=0;i<sp.stripes;i++){ const sx=len*0.34-i*len*0.13;
        ctx.beginPath(); ctx.ellipse(sx,0,len*0.035,h*0.55,0.25,0,7); ctx.fill(); } }
    if(sp.spots){ ctx.fillStyle=sp.spots;
      [[0.18,-0.18,0.16],[-0.12,0.1,0.13],[0.02,-0.3,0.1],[-0.3,-0.12,0.09]].forEach(([px,py,r])=>{
        ctx.beginPath(); ctx.ellipse(len*px,h*py,len*r*0.6,h*r,0.4,0,7); ctx.fill(); }); }
    if(sp.rainbow){ const cols=['#e07a9a','#f2c14e','#7fb069','#4a9eda'];
      cols.forEach((c,i)=>{ ctx.fillStyle=c+'88'; ctx.fillRect(-len*0.5,-h*0.1+i*h*0.11,len,h*0.09); }); }
    // scale shimmer
    ctx.strokeStyle='rgba(255,255,255,0.20)'; ctx.lineWidth=1;
    for(let r=0;r<3;r++) for(let i=0;i<7;i++){
      ctx.beginPath(); ctx.arc(len*0.3-i*len*0.11,-h*0.22+r*h*0.22,len*0.055,0.2,2.6); ctx.stroke(); }
  }
  ctx.restore();
  // pectoral fin
  ctx.fillStyle=fin; ctx.save(); ctx.translate(len*0.08,h*0.18); ctx.rotate(0.6+wig*1.4);
  ctx.beginPath(); ctx.ellipse(0,0,len*0.13,h*0.16,0.5,0,7); ctx.fill(); ctx.restore();
  if(sp.whiskers && !opts.silhouette){ ctx.strokeStyle=fin; ctx.lineWidth=Math.max(1.4,len*0.012);
    [-1,1].forEach(s=>{ ctx.beginPath(); ctx.moveTo(len*0.46,h*0.08*s);
      ctx.quadraticCurveTo(len*0.66,h*0.3*s,len*0.6,h*0.55*s); ctx.stroke(); }); }
  if(sp.teeth && !opts.silhouette){ ctx.fillStyle='#fff';
    for(let i=0;i<5;i++){ const tx=len*0.5-i*len*0.045;
      ctx.beginPath(); ctx.moveTo(tx,h*0.05); ctx.lineTo(tx-len*0.02,h*0.16); ctx.lineTo(tx-len*0.04,h*0.05); ctx.fill(); } }
  if(sp.lureGlow && !opts.silhouette){
    ctx.strokeStyle=fin; ctx.lineWidth=2; ctx.beginPath();
    ctx.moveTo(len*0.3,-h*0.45); ctx.quadraticCurveTo(len*0.55,-h*1.05,len*0.72,-h*0.8); ctx.stroke();
    const g=ctx.createRadialGradient(len*0.72,-h*0.8,1,len*0.72,-h*0.8,len*0.22);
    g.addColorStop(0,'rgba(255,240,170,0.95)'); g.addColorStop(1,'rgba(255,240,170,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(len*0.72,-h*0.8,len*0.22,0,7); ctx.fill();
    ctx.fillStyle='#ffeeb0'; ctx.beginPath(); ctx.arc(len*0.72,-h*0.8,Math.max(2.5,len*0.035),0,7); ctx.fill();
  }
  if(sp.crown && !opts.silhouette){ ctx.fillStyle='#f2c14e';
    const cx=len*0.34, cy=-h*0.62, w=len*0.2;
    ctx.beginPath(); ctx.moveTo(cx-w/2,cy); ctx.lineTo(cx-w/2,cy-w*0.42); ctx.lineTo(cx-w*0.18,cy-w*0.12);
    ctx.lineTo(cx,cy-w*0.55); ctx.lineTo(cx+w*0.18,cy-w*0.12); ctx.lineTo(cx+w/2,cy-w*0.42);
    ctx.lineTo(cx+w/2,cy); ctx.closePath(); ctx.fill(); }
  if(!opts.silhouette){
    // gill curve + eye + mouth
    ctx.strokeStyle='rgba(0,0,0,0.25)'; ctx.lineWidth=Math.max(1.2,len*0.01);
    ctx.beginPath(); ctx.arc(len*0.22,0,h*0.42,-1.1,1.1); ctx.stroke();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(len*0.36,-h*0.14,Math.max(2.6,len*0.045),0,7); ctx.fill();
    ctx.fillStyle='#14202b'; ctx.beginPath(); ctx.arc(len*0.375,-h*0.14,Math.max(1.5,len*0.026),0,7); ctx.fill();
    ctx.strokeStyle='rgba(0,0,0,0.4)'; ctx.beginPath();
    ctx.arc(len*0.47,h*0.06,len*0.05,0.4,2.2); ctx.stroke();
  }
  ctx.restore();
}
function drawSeahorse(ctx,sp,len,body,fin,opts){
  ctx.fillStyle=body; ctx.strokeStyle=body; ctx.lineCap='round';
  ctx.lineWidth=len*0.16; ctx.beginPath();
  ctx.moveTo(len*0.1,-len*0.42);
  ctx.quadraticCurveTo(-len*0.22,-len*0.1,-len*0.05,len*0.2);
  ctx.quadraticCurveTo(len*0.14,len*0.46,-len*0.1,len*0.5);
  ctx.stroke();
  ctx.lineWidth=len*0.11; ctx.beginPath();
  ctx.moveTo(len*0.1,-len*0.42); ctx.lineTo(len*0.42,-len*0.34); ctx.stroke(); // snout
  ctx.fillStyle=fin;
  ctx.beginPath(); ctx.ellipse(-len*0.2,-len*0.05,len*0.16,len*0.07,-0.7,0,7); ctx.fill(); // back fin
  for(let i=0;i<5;i++){ ctx.beginPath(); // coronet spikes
    const px=len*0.02+i*len*0.035;
    ctx.moveTo(px,-len*0.5); ctx.lineTo(px+len*0.02,-len*0.66); ctx.lineTo(px+len*0.045,-len*0.5); ctx.fill(); }
  if(!opts.silhouette){ ctx.fillStyle='#14202b';
    ctx.beginPath(); ctx.arc(len*0.14,-len*0.42,Math.max(2,len*0.035),0,7); ctx.fill(); }
}
function drawSquid(ctx,sp,len,body,fin,t,opts){
  ctx.fillStyle=body;
  ctx.beginPath(); ctx.moveTo(len*0.5,0);
  ctx.quadraticCurveTo(len*0.1,-len*0.24,-len*0.25,-len*0.1);
  ctx.lineTo(-len*0.25,len*0.1);
  ctx.quadraticCurveTo(len*0.1,len*0.24,len*0.5,0); ctx.fill();
  ctx.fillStyle=fin;
  ctx.beginPath(); ctx.ellipse(len*0.32,-len*0.16,len*0.18,len*0.08,-0.5,0,7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(len*0.32,len*0.16,len*0.18,len*0.08,0.5,0,7); ctx.fill();
  ctx.strokeStyle=body; ctx.lineCap='round';
  for(let i=0;i<6;i++){ const off=(i-2.5)*len*0.045;
    ctx.lineWidth=len*0.035; ctx.beginPath(); ctx.moveTo(-len*0.25,off);
    ctx.quadraticCurveTo(-len*0.5,off+Math.sin(t*7+i)*len*0.06,-len*0.66,off*1.7+Math.cos(t*6+i)*len*0.05);
    ctx.stroke(); }
  if(!opts.silhouette){ ctx.fillStyle='#14202b';
    ctx.beginPath(); ctx.arc(len*0.05,-len*0.07,Math.max(2.4,len*0.04),0,7); ctx.fill(); }
}
