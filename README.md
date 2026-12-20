# ember-coast-patrol-entry

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/ydankn-dot/ember-coast-patrol-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/ydankn-dot/ember-coast-patrol-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A complete flight game in the browser: three sorties over one island coast —
a dawn ring run, a lighthouse cargo drop, and a dusk patrol in a crosswind —
with throttle, stall, fuel and hull discipline, chase and cockpit cameras,
lit instruments, and landings that judge your sink rate.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network: `game/index.html` and its ES modules are the whole game.

Controls: W/S throttle, arrow keys (or drag the mouse) to bank and pitch,
A/D rudder, G gear, F flaps, B brake, SPACE drops the cargo crate,
C switches cockpit/chase camera, P pauses, M mutes, R restarts the sortie.

## Layout

- `game/src/config.js` — palettes, aircraft limits, the runway
- `game/src/terrain.js` — the analytic island height field and scenery
- `game/src/flight.js` — the flight model: stall, fuel, damage, landings
- `game/src/missions.js` — the three sorties as data
- `game/src/render.js` — software 3D: sky, terrain, runway, rings
- `game/src/aircraft.js` — the patrol plane and the cockpit panel
- `game/src/hud.js` — tapes, heading ribbon, minimap, title and debrief
- `game/src/input.js`, `game/src/audio.js` — controls and procedural sound
- `main.ts` — hands the game in: copies `game/` and `screenshots/` out and
  writes `dossier.json` with the vendored library in `vendor/`

MIT licensed; see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=0a3zgsxr&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
