# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mediabeyondatlas-dev/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mediabeyondatlas-dev/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An entry for the make.fun bounty [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

## The game

**Pyra, the Ember Knight, versus Volt, the Storm Duelist** — in the Molten
Foundry, two fighters on one screen, best of 3 rounds, 60 seconds a round.
A round ends by KO, or on time with the healthier fighter taking it.

- **Punch** — fast, short reach, 6 damage. **Kick** — slower, longer reach,
  9 damage. **Special** — an Ember Wave fireball or a Storm Lance for 50
  meter; meter builds when you hit or get hit.
- **Block** (hold back key) — blocks punches and kicks for 1 chip damage.
  Specials still chip 3. **Jump** to hop over a low special.
- **Feel:** hits freeze the action for a few frames (hit-stop), heavy hits
  shake the screen, sparks fly and damage numbers pop. A blocked hit reads
  blue; a clean hit reads gold.
- **Sound:** every thud, clink, whoosh and bell is synthesised live with the
  Web Audio API — no audio files, no network.

## Controls

| | Player 1 (Pyra) | Player 2 (Volt) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | , |
| Kick | G | . |
| Special (50 meter) | H | / |

Mouse: click START FIGHT or HOW TO PLAY on the title screen, R rematches,
Enter starts. The game runs from static files only — serve `game/` with any
static server (`node serve.ts`, then http://localhost:8080) and play offline
in desktop Chrome.

## Files

- `game/src/config.js` — constants, fighter definitions, move table
- `game/src/input.js` — keyboard and mouse input
- `game/src/rng.js` — seeded random numbers
- `game/src/fighter.js` — fighter state machine and physics
- `game/src/combat.js` — hitboxes, damage, projectiles, rounds
- `game/src/render.js` — canvas drawing: stage, fighters, HUD, banners
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — scripted scenes for the screenshots
- `game/src/main.js` — game loop and screen flow
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes
  `dossier.json` with the vendored make.fun library)
