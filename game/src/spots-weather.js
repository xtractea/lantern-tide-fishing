// spots-weather.js — four fishing spots, the day clock, and weather that changes the fishing.
export const SPOTS = [
  { id:'pond', name:'Willow Pond', unlock:1, snag:0.03, depthBias:0, sky:['#f7c98b','#ffe9c9'], water:['#3e7d8c','#173f52'], hill:'#5d7d4f', accent:'#f2a65a',
    desc:'Calm, kind water under the willows. Koi at dawn, wishes at noon.' },
  { id:'marsh', name:'Reed Marsh', unlock:2, snag:0.10, depthBias:0, sky:['#cfe0c3','#f2ecd8'], water:['#4a7d5c','#1d4034'], hill:'#49683e', accent:'#a7c957',
    desc:'Reeds hide pike and old sturgeon. Snags are the toll here.' },
  { id:'harbor', name:'Harbor Pier', unlock:3, snag:0.05, depthBias:1, sky:['#a8d3e6','#eaf6fb'], water:['#2a6f97','#123a52'], hill:'#5b7a8c', accent:'#f4d35e',
    desc:'Deep water off the planks: tuna by day, squid by lantern.' },
  { id:'cove', name:'Moonlit Cove', unlock:5, snag:0.07, depthBias:1, sky:['#2b3a67','#7a6a9e'], water:['#274690','#0d1b3e'], hill:'#232946', accent:'#cfe4ff',
    desc:'A dark bowl of sea where moonfish rise and one king waits.' },
];
export const TIMES = [
  { id:'dawn', name:'Dawn', sky:['#f2a65a','#ffe3b3'], sun:0.18, light:0.85 },
  { id:'day', name:'Day', sky:['#7ec3e8','#dff3fb'], sun:0.85, light:1 },
  { id:'dusk', name:'Dusk', sky:['#e4572e','#f7c98b'], sun:0.22, light:0.8 },
  { id:'night', name:'Night', sky:['#141c3a','#3b4a7a'], sun:0.05, light:0.55 },
];
export const WEATHERS = [
  { id:'sunny', name:'Sunny', icon:'☀', bite:1.0, drift:0, rare:0, desc:'Clear and calm. Honest fishing.' },
  { id:'cloud', name:'Overcast', icon:'☁', bite:1.15, drift:0.2, rare:0.1, desc:'Grey skies, bold fish. Bites come faster.' },
  { id:'rain', name:'Rain', icon:'🌧', bite:1.3, drift:0.3, rare:0.25, desc:'Rain rings the surface; rare fish rise to feed.' },
  { id:'wind', name:'Windy', icon:'💨', bite:0.9, drift:1.0, rare:0.05, desc:'Casts drift sideways. Aim against the gusts.' },
  { id:'storm', name:'Storm', icon:'⛈', bite:1.45, drift:1.4, rare:0.5, desc:'Wild water, wilder fish. Big ones feed in storms.' },
];
export function spotById(id){ return SPOTS.find(s=>s.id===id); }
export function timeById(id){ return TIMES.find(t=>t.id===id); }
export function weatherById(id){ return WEATHERS.find(w=>w.id===id); }
// One in-game day = 16 casts of light; the clock advances a phase every 4 casts.
export function phaseForCast(castInDay){ return TIMES[Math.min(3, Math.floor(castInDay/4))]; }
export function forecastForDay(day, rng){
  const pool = ['sunny','sunny','cloud','cloud','rain','wind','rain','storm'];
  return weatherById(pool[Math.floor(rng()*pool.length)]);
}
export function depthName(d){ return ['Shallows','Mid-water','Deep'][d] || 'Mid-water'; }
