# makefun-lantern-tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dedecuy/makefun-lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dedecuy/makefun-lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — a fishing day on a lantern-lit lake, from first dawn to
the night bite. You fish from the pier with a cat for company: charge the
cast, watch the bobber, strike on the bell, and land what bites without
snapping the line.

## How it plays

- **Cast:** hold Space or the mouse to charge, release to throw — farther
  casts reach deeper fish, and a better rod casts farther still.
- **Bite:** nibbles dip the bobber and striking then spooks the fish;
  strike on the **!** to hook it.
- **Fight:** hold to reel, release through the fish's telegraphed surges,
  steer ← → against its run. Keep line tension out of the red or it
  snaps; leave it slack and the fish runs. Distance and stamina meters
  show the fight turning.
- **The day:** one day runs dawn → day → dusk → night (about five
  minutes), and the sky, water and lanterns follow. Three spots —
  Reed Shallows, Lantern Pier, Moonpool Hollow — and four baits shape
  which of the 12 species bite; dawn koi, dusk trout and night
  Mooncarp keep their own hours.
- **Log & shop:** every catch is counted in the log with weight, rarity,
  spot and personal bests, plus a 12-species collection. Sell the bucket
  at the lakeside shop, buy bait, and upgrade rod, line and lure charm
  across four tiers each. Three daily quests pay bonus coins.
- **Art & sound:** everything is painted in canvas (species-coloured
  fish with their own patterns, a bending rod, leaping fighters) and
  every sound is synthesised — no image or audio files, no network.

## Run it

```sh
# play in a desktop browser (any static server works)
python3 -m http.server 8080 --directory game
# then open http://localhost:8080

# headless checks (bite pools, catch rolls, fight outcomes)
node tests/test-game.mjs

# build the make.fun dossier exactly as the grader does
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page and HUD
- `game/src/data.js` — species, spots, bait, gear, and the pure maths
- `game/src/art.js` — the painted lake, angler and fish
- `game/src/audio.js` — synthesised sound
- `game/src/main.js` — game state, input, panels, day cycle
- `main.ts` — hands `game/` and `screenshots/` to the grader with a dossier
- `tests/test-game.mjs` — headless rule checks

MIT licensed. An original game: its own lake, species, names and art.
