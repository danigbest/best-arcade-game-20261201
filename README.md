# LUMEN DRIFT

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/danigbest/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/danigbest/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun bounty
**“Make the best arcade game”** (`best-arcade-game-20261201-2000`).

You are the last lantern-ship in a dark void. Shades close in from every
side and your lantern fires on its own. Grab golden embers — the ones
floating close to a shade pay triple — and keep the light burning through
the waves.

## Play

Open `game/index.html` in a desktop browser (serve `game/` from any static
server, or just open the file — it needs no network at all).

- **Move:** WASD / arrow keys, or steer with the mouse
- **Fire:** automatic — the lantern shoots the nearest shade in range
- **Dash:** SPACE, SHIFT, or click (costs light; light refills over time
  and faster when you collect embers)
- **Pause:** P or ESC · **Mute:** M
- **Restart:** R or click on the game-over screen

## The game

- Four shade kinds with their own behaviour: fast Wisps, wobbling Shades,
  lunging Darters that telegraph before they strike, and big Brutes that
  split into two Wisps when they burn.
- Risky embers: collecting an ember while a shade is very close pays 3×
  and shows a RISKY floater.
- Combo multiplier up to ×8 for quick successive kills; taking a hit
  resets it.
- Waves with a growing spawn budget; later waves unlock Darters, then
  Brutes, and spawn faster. Clearing a wave brings a breather and a
  shower of embers.
- Three lanterns (lives). A hit knocks nearby shades back and gives a
  couple of seconds of invulnerability, so a death is always your mistake,
  never a cheap shot.
- All sound is synthesised with WebAudio — no audio files.

## Screenshots

The four shots under `screenshots/` are real renders of this game's own
code, staged by playing the real rules forward from a fresh world with a
fixed seed (`game/index.html?shot=title|play|surge|over&seed=N`).

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's dossier builder
- `vendor/makefun-game.ts` — the kit's copy, unchanged
- `game/index.html` — the page and its canvas
- `game/src/config.js` — every tunable number
- `game/src/random.js` — the seeded generator
- `game/src/input.js` — keyboard and pointer, one steering frame per step
- `game/src/audio.js` — the WebAudio synth
- `game/src/world.js` — the simulation: waves, spawning, collisions, scoring
- `game/src/render.js` — every pixel: void, ship, shades, HUD, screens
- `game/src/shots.js` — the staged scenes and their autopilots
- `game/src/main.js` — the loop, the screens, the screenshot mode

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yd0kk0az&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
