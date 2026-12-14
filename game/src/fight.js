// fight.js — the reel-in: tension, stamina, surges and jumps. Reading the fish beats mashing.
// Hold to reel (gains line, builds tension). Release in a surge. Steer A/D against its run.
// Jumper species leap: stop reeling while airborne or the hook tears free.
export function startFight(sp, fish, gear, perfect){
  const power=sp.fight*(0.65+Math.min(1.6,fish.weight/6));
  return {
    sp, fish, distance:0.82, tension:0.28, stamina:1,
    power, phase:'run', phaseT:0, surgeIn:1.4+Math.random()*1.6,
    dir:Math.random()<0.5?-1:1, x:0.82, y:0.55, jumpT:0,
    perfect, gear, strain:0, message:'', msgT:0, escaped:null,
  };
}
export function updateFight(f, input, dt){
  if(f.escaped) return f;
  f.phaseT+=dt; f.msgT=Math.max(0,f.msgT-dt);
  const rod=f.gear.rod, line=f.gear.line;
  // --- fish behaviour by pattern ---
  f.surgeIn-=dt;
  if(f.phase==='run'&&f.surgeIn<=0){
    f.phase = f.sp.pattern==='jumper'&&Math.random()<0.55 ? 'jump'
      : f.sp.pattern==='sinker' ? 'dive' : 'surge';
    f.phaseT=0;
    f.dir=Math.random()<0.5?-1:1;
    f.message = f.phase==='jump'?'It leaps! Release the reel! (let go of SPACE)'
      : f.phase==='dive'?'It dives for the bottom — ease off!'
      : f.sp.pattern==='darter'?'It darts sideways — steer against it! (A/D)'
      : 'SURGE! Release to save the line!';
    f.msgT=1.6;
  }
  const phaseLen = f.phase==='jump'?0.95 : f.phase==='surge'?1.15 : f.phase==='dive'?1.5 : 0;
  if(f.phase!=='run'&&f.phaseT>phaseLen){
    f.phase='tired'; f.phaseT=0; f.surgeIn=1.6+Math.random()*2.2;
    f.message='It tires — reel now!'; f.msgT=1.1;
  }
  if(f.phase==='tired'&&f.phaseT>1.5){ f.phase='run'; f.phaseT=0; }
  const surging=f.phase==='surge'||f.phase==='dive';
  const airborne=f.phase==='jump';
  // --- player reeling ---
  const reelPower=0.16*rod.control*(f.phase==='tired'?1.7:1);
  let tensionDelta=-0.55*dt;                       // slack bleeds tension
  if(input.reel){
    f.distance-=reelPower*dt*(airborne?0.25:1);
    tensionDelta+=dt*(0.34+f.power*0.30)*(surging?2.3:1)*(airborne?2.6:1)/line.strength;
    f.stamina-=dt*0.055*(f.phase==='tired'?1.8:1);
  }else{
    f.distance+=dt*0.028*f.power*(surging?2.6:1); // it takes line back
    f.stamina+=dt*0.012;                            // and catches its breath
  }
  if(surging) tensionDelta+=dt*0.16*f.power/line.strength;
  // steering against the run calms it; steering with it feeds the run
  if(f.sp.pattern==='darter'||f.sp.pattern==='runner'){
    if(input.steer!==0){
      if(input.steer===-f.dir){ tensionDelta-=dt*0.30; f.stamina-=dt*0.03; }
      else tensionDelta+=dt*0.22;
    }
  }
  f.tension=Math.max(0,Math.min(1.25,f.tension+tensionDelta));
  f.stamina=Math.max(0,Math.min(1,f.stamina));
  if(f.stamina<=0){ f.distance-=dt*0.30; f.tension=Math.min(f.tension,0.55); }
  // --- failure states ---
  if(f.tension>=1){ f.strain+=dt; } else f.strain=Math.max(0,f.strain-dt*2);
  if(f.strain>0.45) f.escaped='snap';
  if(airborne&&input.reel&&f.phaseT>0.25&&f.tension>0.92) f.escaped='thrown';
  if(f.distance>1.02) f.escaped='spooled';
  if(f.distance<0.10&&f.tension<0.12&&!input.reel&&f.phase==='run') f.escaped='slack';
  f.distance=Math.max(0,Math.min(1.05,f.distance));
  // --- position for the renderer (0..1 across the water, y 0 surface..1 deep) ---
  f.x=f.distance;
  const baseY=f.sp.pattern==='sinker'?0.72:0.45;
  f.y=airborne? Math.max(-0.28, 0.12-Math.sin(Math.min(1,f.phaseT/0.95)*Math.PI)*0.42)
    : baseY+Math.sin(f.phaseT*3+f.dir)*0.07+(f.phase==='dive'?0.18:0);
  f.caught=f.distance<=0.045;
  return f;
}
export function escapeText(reason,sp){
  return {
    snap:`The line snapped! The ${sp.name} keeps your bait as a trophy.`,
    thrown:`Hook thrown on the jump! Release the reel while it is airborne.`,
    spooled:`It spooled you — all the line, gone. Reel in the tired moments.`,
    slack:`Too much slack: the hook slipped free. Keep gentle tension.`,
    early:`Struck at a nibble — that was only a taste, not a take.`,
    late:`Too slow! The ${sp.name} spat the hook and vanished.`,
    snag:`Snagged on the bottom. The reeds keep that bait.`,
  }[reason]||'It got away.';
}
