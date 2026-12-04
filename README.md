# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/naylafeb/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/naylafeb/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Eclipse Frontier: command SOL-7 through the dying Helios system, where light and eclipses drive energy, exploration and ancient gates. Built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.

## Run it

```sh
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=nxwnbx2d&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

## Eclipse Frontier — The Living Star Map

A space exploration game for the make.fun best-space-exploration-game bounty.
Vanilla JavaScript + canvas, no libraries, no network requests, all assets procedural.

## The game

The Helios star system is dying. You command the exploration vessel SOL-7, sent to
investigate the Lumen Gates — ancient structures that react to stellar light. Light is
not a filter here: it is the whole game.

- **Light cycles**: every planet moves through sunlight, dusk, eclipse and dark. Sunlight
  recharges the ship; darkness drains it. Minerals show in the sun; hidden ruins and
  eclipse life only appear in the dark. Each Lumen Gate wakes in one kind of light.
- **8 worlds**: Solara Prime, Umbra-9, Vesper Tide, Pyrax, Crystal Veil, Nexus Ruins,
  The Ashen Ring, The Last Lumen — each with its own look, resources, hazards and gate.
- **The loop**: scan the map → pick a destination → plan fuel and energy → travel →
  land → drive the rover → collect, scan, discover → upgrade the ship → unlock new
  worlds → wake 6 gates, fit the Lumen Core, and open the Last Gate in total eclipse.
- **The Lumen Archive**: a journal of everything found, with names, categories, planets
  and research rewards. Some entries only exist in eclipse or total darkness.
- **Upgrades**: Solar Collector, Eclipse Shield, Deep Scanner, Quantum Drive, Lumen Core —
  each changes a real number (regen, drain, scan yield, fuel cost, gate cost).
- **Sound**: fully synthesized with Web Audio (engine hum, scans, discoveries, gates,
  storms). Mute with M or the Sound button.

## How to run

```sh
node serve.ts
```

Open http://localhost:8080 in a desktop browser. No build step, no network.

## Controls

- **WASD / arrow keys** — drive the rover (with drift)
- **E** — scan a nearby marker / wake a Lumen Gate
- **T (hold)** — hurry the light cycle (wait for an eclipse)
- **J** — Lumen Archive (journal)
- **U** — ship upgrades
- **M** — mute
- **P / Esc** — pause
- **Space / Enter** — confirm / start
- **Mouse** — every button works: planets, travel, land, scan, gates, upgrades, journal

Progress saves automatically to the browser (localStorage). Continue from the main menu.

## Screenshots

The four screenshots in `screenshots/` are real renders of the running game, staged
deterministically with `?shot=menu|map|surface|archive&seed=7` (see `shots.json` and
`game/src/shots.js`).

## Structure

- `game/index.html` — the page (one canvas)
- `game/src/main.js` — boot, loop, screens, buttons, save/load
- `game/src/world.js` — the rules: light cycle, travel, rover, scanning, gates, missions
- `game/src/data.js` — the content: 8 planets, 33 discoveries, 5 upgrades, 3 stages
- `game/src/render.js` — all canvas drawing, every screen
- `game/src/config.js` — tuning numbers and palette
- `game/src/input.js` — keyboard + pointer
- `game/src/audio.js` — Web Audio synthesis
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/shots.js` — the deterministic screenshot scenes
- `main.ts` — the starter's hand-in program (Node 22, stdlib only)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
