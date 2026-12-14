// gear-shop.js — rods, lines and baits. Gear changes the cast, the fight and the catch table.
export const RODS = [
  { id:'twig', name:'Willow Twig', price:0, power:0.55, control:0.7, desc:'A hopeful stick. Casts short, charms minnows.' },
  { id:'bamboo', name:'Bamboo Rod', price:120, power:0.75, control:0.85, desc:'Longer casts reach mid-water reliably.' },
  { id:'carbon', name:'Carbon Rod', price:420, power:0.95, control:1.0, desc:'Feather-light, far-casting, kind in a fight.' },
  { id:'tide', name:'Tidecaller Rod', price:1100, power:1.15, control:1.15, desc:'Built for tuna runs and storm surf.' },
  { id:'lantern', name:'Lantern Rod', price:2600, power:1.35, control:1.3, desc:'Its tip glows. Rare fish notice. So does the king.' },
];
export const LINES = [
  { id:'thread', name:'Cotton Thread', price:0, strength:0.55, desc:'Snaps if you bully a big fish. Ease off in surges.' },
  { id:'nylon', name:'Nylon Line', price:90, strength:0.8, desc:'Forgives a heavy hand, mostly.' },
  { id:'braid', name:'Braided Line', price:380, strength:1.1, desc:'Thin, strong, honest about tension.' },
  { id:'silk', name:'Moon-Silk Line', price:1200, strength:1.5, desc:'Spun for kings. Nearly unbreakable, nearly.' },
];
export const BAITS = [
  { id:'crumb', name:'Bread Crumb', price:2, attract:0.8, desc:'Pond fish cannot resist a floating crumb.' },
  { id:'worm', name:'Garden Worm', price:4, attract:1.0, desc:'The universal language of fish.' },
  { id:'dough', name:'Honey Dough', price:7, attract:1.1, desc:'Sweet, slow-sinking, koi-approved.' },
  { id:'shrimp', name:'Harbor Shrimp', price:10, attract:1.2, desc:'Salt-water favourite; seahorses adore it.' },
  { id:'fly', name:'Feather Fly', price:14, attract:1.3, desc:'Dances on the surface for trout and moonfish.' },
  { id:'lure', name:'Brass Lure', price:22, attract:1.45, desc:'Flashes deep. Predators and kings strike it.' },
];
export function rodById(id){ return RODS.find(r=>r.id===id); }
export function lineById(id){ return LINES.find(l=>l.id===id); }
export function baitById(id){ return BAITS.find(b=>b.id===id); }
export function nextRod(id){ const i=RODS.findIndex(r=>r.id===id); return RODS[i+1]||null; }
export function nextLine(id){ const i=LINES.findIndex(l=>l.id===id); return LINES[i+1]||null; }
export function xpForLevel(level){ return 60 + (level-1)*70; }
