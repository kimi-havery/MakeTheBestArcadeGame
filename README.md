[![Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/kimi-havery/MakeTheBestArcadeGame/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/kimi-havery/MakeTheBestArcadeGame/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# STARFORGE — Neon Salvage Run

A complete, original arcade game for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty. It runs in a desktop browser from static files, offline, with keyboard and mouse.

## How to play

You fly a forge-ship against a rising swarm. Blast enemies to knock ember
shards loose, then dive in and catch the embers: every shard charges your
forge meter, and a full meter arms the **Nova Blast** (X or click), which
clears the sky. Graze enemy fire for bonus forge. Chain kills and pickups
without taking a hit to raise your combo — every kill then pays more.

- **Move:** arrows / WASD / mouse
- **Fire:** automatic
- **Nova Blast:** X or click, only when the forge meter is full
- **Pause:** P — **Mute:** M

Enemy types: darts that weave, weavers that spiral, gunners that shoot back,
splitters that burst into two darts, and heavy carriers that drop power-ups
(spread shot, rapid fire, shield). Waves escalate in count, speed and mix;
clearing a wave pays a bonus.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no assets: every sprite and sound is
drawn or synthesised in code.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, standard library only).
- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning), `random.js` (seeded RNG), `audio.js` (synth SFX),
  `input.js` (keyboard/mouse/touch), `entities.js` (ships, bullets, shards),
  `waves.js` (wave director), `world.js` (rules, collisions, scoring),
  `render.js` (all drawing and HUD), `shots.js` (screenshot scenes),
  `main.js` (bootstrap and game loop).
- `screenshots/` — four real renders of the game, staged deterministically:
  `1-play.jpg` (cover: mid-wave action), `2-start.jpg` (title),
  `3-end.jpg` (game over with final score), `4-nova.jpg` (Nova Blast).
  Reproduce them with `shots.json` (`?shot=play|start|end|nova&seed=7`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
