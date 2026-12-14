// catch-table.js — who bites, where and when: spot × time × weather × bait × depth.
// Also rolls the individual fish: weight curve, trophy chance, value and XP.
import { SPECIES, fishValue, fishLengthCm } from './data-fish.js';
import { weatherById, spotById } from './spots-weather.js';
import { baitById } from './gear-shop.js';
export function depthForCast(distance01, spotId){
  const bias=spotById(spotId).depthBias;
  const d=distance01<0.34?0:distance01<0.72?1:2;
  return Math.min(2,d+(bias&&distance01>0.55?0:0));
}
export function biteTable({spot,time,weather,bait,depth,rodId}){
  const w=weatherById(weather);
  const rows=[];
  for(const sp of SPECIES){
    if(!sp.spot.includes(spot)) continue;
    let weight=[10,4.5,0.9,0.35,0.1][sp.rarity];
    if(sp.time.includes(time)) weight*=2.2; else weight*=0.16;
    if(sp.bait.includes(bait)) weight*=2.0; else weight*=0.35;
    if(depth>=sp.depth[0]&&depth<=sp.depth[1]) weight*=1.7; else weight*=0.22;
    weight*=1+w.rare*sp.rarity*0.55;              // storms wake the rare ones
    if(rodId==='lantern') weight*=1+sp.rarity*0.22; // the glowing tip draws legends
    if(sp.rarity>=3&&bait!=='lure'&&sp.id==='koiKing') weight*=0.3;
    rows.push({sp,weight});
  }
  return rows;
}
export function rollSpecies(table,rng){
  const total=table.reduce((s,r)=>s+r.weight,0);
  let roll=rng()*total;
  for(const r of table){ roll-=r.weight; if(roll<=0) return r.sp; }
  return table[table.length-1].sp;
}
export function rollFish(sp,rng,perfect){
  const [lo,hi]=sp.weight;
  // skewed toward small; a Perfect hook shifts the curve up
  const f=Math.pow(rng(),perfect?1.35:1.9);
  const weight=+(lo+(hi-lo)*f).toFixed(2);
  const trophy=weight>lo+(hi-lo)*0.86;
  return { speciesId:sp.id, name:sp.name, weight, length:fishLengthCm(sp,weight),
    rarity:sp.rarity, value:fishValue(sp,weight)*(trophy?2:1), trophy,
    xp:Math.round(6+sp.rarity*9+weight*2+(perfect?6:0)) };
}
export function biteDelay({weather,bait,perfectCast},rng){
  const w=weatherById(weather), b=baitById(bait);
  const base=5.2/(w.bite*b.attract);
  return Math.max(1.1, base*(0.55+rng()*0.95)*(perfectCast?0.7:1));
}
export function nibblePlan(rng){
  // 0-3 fake nibbles before the real take: reading the bobber is the skill.
  const n=rng()<0.25?0:rng()<0.6?1:rng()<0.88?2:3;
  return Array.from({length:n},()=>0.35+rng()*0.55); // fractions of the wait
}
