# sunset-strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/hellolucyheart/sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/hellolucyheart/sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Sunset Strikers** is an original 2D soccer game: the Ember Foxes take on the Azure Herons in a two-minute match under the floodlights. Control the Fox nearest the ball, build the move with passes, burn stamina on the sprint, and shoot for the far corner — then watch the crowd rise when the ball crosses the line.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no installs, no network — the game is plain static files and runs entirely offline. Node 22 and a browser are all it needs.

## Controls

- **Move:** WASD or arrow keys (control passes to the Fox nearest the ball)
- **Pass:** X — to the teammate best placed in your direction, or click a teammate to pick them out
- **Shoot:** Space — rising shot at the far corner
- **Sprint:** Shift — burns stamina, and a tired Fox runs slower
- **Click:** pass towards the point you click · **Mute:** M · **Play again:** R

## The match

- 6 v 6 with goalkeepers who guard their line and rush a slow ball in the box
- A two-minute clock and a scoreboard that never leaves the top of the screen
- Passing, pressing, tackling and stamina that reward shaping a move rather than chasing the ball
- Goals stop the game for a celebration — confetti, a horn, the crowd on its feet — then kickoff again
- Full time shows the score, shots and passes, and one key restarts it all

## What is inside

- `game/` — the game itself: `index.html` and one JavaScript file per job under `src/` — `config.js` (pitch, teams, tuning), `random.js` (seeded RNG), `audio.js` (synthesized WebAudio sounds, no audio files), `input.js` (keyboard + mouse, edge-triggered), `physics.js` (ball, kicks, posts, goals), `ai.js` (teammate shape, pressing, goalkeepers, auto-switch), `match.js` (kickoff, clock, goals, tackles, passes, shots), `render.js` (pitch, kits, ball, crowd, scoreboard, screens), `shots.js` (the staged scenes the screenshots were taken from) and `main.js` (the frame loop and the wiring).
- `main.ts` — the program that hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game running: the title over the pitch, a Fox carrying it up the wing, a goal going in, and the full-time score.

---

<sub>Entered on [make.fun](https://make.fun/?ref=68wvraae&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
