// quests-log.js — daily quests, achievements and the catch log that prices the day.
export const QUEST_POOL = [
  { id:'catch5', text:'Land 5 fish today', goal:5, metric:'catches', reward:40 },
  { id:'catch10', text:'Land 10 fish today', goal:10, metric:'catches', reward:90 },
  { id:'rare1', text:'Catch a Rare-or-better fish', goal:1, metric:'rare', reward:80 },
  { id:'big2', text:'Land a fish over 2 kg', goal:1, metric:'big', reward:60 },
  { id:'value200', text:'Basket worth 200 coins', goal:200, metric:'value', reward:70 },
  { id:'species4', text:'Catch 4 different species', goal:4, metric:'species', reward:75 },
  { id:'perfect2', text:'Hook 2 fish with a Perfect strike', goal:2, metric:'perfect', reward:65 },
  { id:'release1', text:'Release a fish back to the water', goal:1, metric:'released', reward:35 },
];
export const ACHIEVEMENTS = [
  { id:'first', name:'First Cast', text:'Land your first fish', test:s=>s.totalCatches>=1 },
  { id:'ten', name:'Basket Filler', text:'Land 10 fish in total', test:s=>s.totalCatches>=10 },
  { id:'fifty', name:'Old Hand', text:'Land 50 fish in total', test:s=>s.totalCatches>=50 },
  { id:'dex8', name:'Field Naturalist', text:'Log 8 species', test:s=>Object.keys(s.dex).length>=8 },
  { id:'dex16', name:'Tide Scholar', text:'Log 16 species', test:s=>Object.keys(s.dex).length>=16 },
  { id:'dex24', name:'Complete Log', text:'Log all 24 species', test:s=>Object.keys(s.dex).length>=24 },
  { id:'whopper', name:'Whopper', text:'Land a fish over 10 kg', test:s=>s.bestWeight>=10 },
  { id:'rich', name:'Market Day', text:'Earn 2,000 coins selling fish', test:s=>s.totalEarned>=2000 },
  { id:'king', name:'Kingfisher', text:'Catch the Tide King', test:s=>!!s.dex.koiKing },
];
export function pickDailyQuests(day, rng){
  const pool=[...QUEST_POOL]; const out=[];
  while(out.length<3 && pool.length){ out.push(pool.splice(Math.floor(rng()*pool.length),1)[0]); }
  return out.map(q=>({ ...q, progress:0, done:false, claimed:false }));
}
export function questProgress(quest, dayStats){
  if(quest.metric==='species') return dayStats.species.size;
  return dayStats[quest.metric]||0;
}
export function basketValue(basket){ return basket.reduce((sum,f)=>sum+f.value,0); }
export function daySummary(state){
  const b=state.basket;
  const best=b.reduce((m,f)=>!m||f.weight>m.weight?f:m,null);
  return { count:b.length, value:basketValue(b), best,
    species:new Set(b.map(f=>f.speciesId)).size,
    released:state.dayStats.released, perfect:state.dayStats.perfect };
}
