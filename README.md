# The Great Gravy Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rank)](https://make.fun/bounty/turkey-run-game-01)
[![entries](https://make.fun/badge/turkey-run-game-01/entries)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/reward)](https://make.fun/bounty/turkey-run-game-01)

A turkey escapes becoming Thanksgiving dinner by climbing three floors of a
farmhouse kitchen — porch, kitchen counters, pantry window — while Farmer Bram
climbs after it from below.

## How to play

- **Arrows / A D** — run left and right
- **Space / W / Up** — jump between counters and shelves
- **Down / S** — duck under a pot lid and hide; Bram loses your scent and slows down
- **P** — pause · **R** — run again after the end screen

Grab corn for 100 points, catch a gravy boat for a 5-second shield, and dodge
falling carving knives and timed oven jets. If Bram reaches you, dinner is
served and you are the main course. Reach the open window at the top to escape.

## What is inside

- `game/index.html` — the page, canvas only, no network requests
- `game/src/config.js` — tunables (speeds, floors, lives)
- `game/src/random.js` — seeded kitchen generator
- `game/src/world.js` — physics, Farmer Bram's chase, knives, oven jets, hiding
- `game/src/render.js` — hand-drawn autumn kitchen art on canvas
- `game/src/input.js` — keyboard and mouse controls
- `game/src/audio.js` — WebAudio synth sounds, no audio files
- `game/src/shots.js` — staged title / play / end scenes for screenshots
- `game/src/main.js` — boot, game loop, screens

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand it in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
