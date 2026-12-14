# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xtractea/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xtractea/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — a fishing day. Twenty-four species across four spots (Willow Pond, Reed Marsh, Harbor Pier, Moonlit Cove), a dawn-to-night clock, weather that changes who bites, six baits, five rods, four lines, a catch log with a priced basket, a tackle shop, daily quests, achievements and one legendary Tide King who only rises in the dark cove.

Hold SPACE to aim the cast and release in the sweet spot. Nibbles lie — strike only when the bobber plunges. Then read the fish: reel while it tires, release through surges, dives and jumps, and steer A/D against darters before the line snaps. Sell the basket at market close, upgrade your gear, and complete the species log.

Everything is original and self-contained: canvas-painted fish and scenery, WebAudio-synthesized sound, no libraries, no network requests, no build step.

## Run it

```sh
node serve.ts
# then open http://127.0.0.1:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

Hand-in check (writes `out/game`, `out/screenshots`, `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/src/style.css` — the page
- `game/src/main.js` — game state, input, panels (log / shop / dex / quests)
- `game/src/data-fish.js` — the 24 species: habitat, taste, fight style, painted looks
- `game/src/spots-weather.js` — four spots, the day clock, weather
- `game/src/gear-shop.js` — rods, lines, baits
- `game/src/catch-table.js` — who bites where and when; weight/value rolls
- `game/src/fight.js` — tension, stamina, surges, dives, jumps
- `game/src/render-scene.js` / `render-fish.js` — sky, water, dock, angler, fish
- `game/src/quests-log.js` — daily quests, achievements, day summary
- `game/src/audio.js` — synthesized sound and ambience
- `main.ts` — hands the game in; `vendor/makefun-game.ts` — the kit's dossier library
- `screenshots/` — four real renders (`?shot=cover|cast|catch|dex&seed=7`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
