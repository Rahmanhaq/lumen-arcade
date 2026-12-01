# lumen-arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Rahmanhaq/lumen-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Rahmanhaq/lumen-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Lumen — the last lantern of the hollow garden. A complete original 2D arcade game: you are a little lantern-firefly in a night garden. Gather dew to chain combos, risk the ember blooms that only open beside the gloom wisps, and dash straight through a wisp to scatter it. Every wave clears once its dew quota is gathered, and the garden darkens: more wisps, faster wisps, and every third wave the Gloom King stirs. Three flames; lose them all and the dark wins.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: WASD / arrows to move, hold the mouse to steer toward it, Space / click to dash, P to pause, M to mute. All art is drawn on canvas and all sound is synthesised with WebAudio — no files are fetched, the game plays fully offline.

## How it is built

- `game/` — the playable game as static files, no build step, no network requests. `game/index.html` opens in desktop Chrome and plays offline.
- `game/src/` — the game's own source, one job per file: `config.js` (tuning + palette), `random.js` (seeded RNG), `world.js` (rules, waves, combo, lives), `input.js` (keyboard + mouse), `audio.js` (synthesised sounds + music), `render.js` (canvas drawing, HUD, panels), `shots.js` (deterministic screenshot scenes), `main.js` (wiring).
- `screenshots/` — four real renders of the game's own code: mid-wave play, an ember bloom grab, the Gloom King on wave 6, and game over with the final score.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
