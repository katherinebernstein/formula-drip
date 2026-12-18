# Formula Drip

[Play Formula Drip](https://katherinebernstein.github.io/formula-drip/)

Two drops race across the left rear passenger window of a car. Frank Vale and Len Moss call the action and break down the decisive play with a yellow telestrator.

[![The Rush Hour Cup matchup against Big Dave](docs/matchup.jpg)](https://katherinebernstein.github.io/formula-drip/)

## How to play

Race to the left seal on the freeway or the bottom seal when parked. Collect small drops along the way. If the racers collide, the larger drop absorbs the smaller one. At equal size, the leader wins.

- Steer with **↑ / ↓** on the freeway and **← / →** when parked. You can also click and hold the on-screen keys.
- Hold **Space** to cling. A **CLINGING** flag appears next to your number. In traffic, cling to keep your height or let go to drop toward more water.
- Press **C** or tap the camera to switch between wide and macro views. Drag the glass in macro view to orbit your drop.
- Open the speaker menu to choose your title theme and turn music and race audio on or off independently.
- Use **P** to pause, **M** to mute all audio and **F** for full screen. Touch controls are available in race settings.

Use a browser with WebGL 2. If the browser blocks the opening music, tap the glass to start it.

## Run locally

The published site is ready to serve from a checkout. Run this command from the repository root and open [localhost](http://127.0.0.1:8057/).

```sh
python3 -m http.server 8057 --bind 127.0.0.1 --directory docs
```

## Build and publish

The game code and broadcast graphics live in `tools/`. The 3D scene, drop meshes, cameras and window trim live in `tools/glass/`. The final music and packed commentary and effects live in `docs/audio/`. The captions, playback timings and byte ranges in `tools/audio.json` match that audio pack. No API key or external audio service is needed.

```sh
python3 tools/build_broadcast.py
```

This rebuilds `docs/index.html` and produces a self-contained offline copy at `output/Formula Drip.html`. Commit the updated source and site together. GitHub Pages serves `/docs` from `main`. Only files in that folder are published to the game site.

## Browser tests

With Google Chrome installed, build the game and start the local server above. Run the following in another terminal with Node.js and Playwright.

```sh
npm install --no-save --package-lock=false playwright
node tools/test_pages.cjs
node tools/test_glass.cjs
node tools/test_music.cjs
node tools/test_broadcast.cjs
node tools/test_race_audio.cjs
```

Pass a deployed URL to `node tools/test_pages.cjs` to check the live game. The other tests exercise the standalone export.

## Sound credits

The cabin mix uses [Driving a car in the rain](https://freesound.org/people/derjuli/sounds/448126/) by derjuli, [Rain inside of a car](https://freesound.org/people/Framefive/sounds/143120/) by Framefive and [Turn signal](https://freesound.org/people/artemditkovsky/sounds/860718/) by artemditkovsky. The commentary and original music were produced with ElevenLabs.
