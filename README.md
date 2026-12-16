# The Velvet Grand Hotel — 12 scenes · 120 differences · 4 modes

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Zikri167/makefun-spot-diff-20261216-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Zikri167/makefun-spot-diff-20261216-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference anthology set in a grand old hotel, built for the
[make.fun bounty](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).
Twelve hand-painted procedural rooms — lobby, patisserie, library, ballroom,
toy atelier, aquarium bar, rooftop garden, shopping arcade, marble baths,
little cinema, winter terrace and map room — each hide ten differences
between the original and altered panels: 120 in all.

Click a difference on either panel and a numbered ring marks the pair on
both. The counter always shows how many you have found and how many remain,
and a found-log describes every catch. Four modes change the pressure:
Classic (climbing timer, misses cost time), Blitz (90 seconds, each find
buys time back), Zen (no timer, no penalties) and Marathon (all twelve
rooms back to back under one score). Limited hints ring the hiding place,
a 2.1x magnifier leans into the paintwork, streaks multiply the score, and
the hotel map tracks star progress room by room. Synthesized WebAudio
chimes, a full keyboard reticle and pause/restart round it out. Everything
is drawn in code on canvas — no image assets, no network requests.

## Run it

Static files, no build step. Serve the `game/` folder with any static
server, or use the bundled one:

```sh
node serve.ts
```

Then open the printed address in desktop Chrome.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
`dossier.json` with the kit library in `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node selftest.mjs
```

The selftest runs 1378 deterministic checks: 12 scenes x 10 differences,
unique ids, in-panel coordinates, minimum spacing, scoring, streaks,
penalties, hints, all four modes, star awards and full win paths.

## Layout

- `game/index.html` + `game/style.css` — page shell and velvet/brass styling
- `game/src/data.js` — the twelve rooms and their 120 differences
- `game/src/paint.js` — procedural painters for every room
- `game/src/engine.js` — pure hunt rules: modes, scoring, hints, wins
- `game/src/audio.js` — WebAudio chimes, no audio files
- `game/src/app.js` — rendering, input, magnifier, map, screenshot staging
- `screenshots/` — four real renders of the running game
- `selftest.mjs` — deterministic checks of the hunt rules

MIT licensed; see `LICENSE`.
