# Blackthorn Manor — brief for continuing the game

Paste this message into ChatGPT together with the zip file `blackthorn-manor-source.zip`.

---

I have a finished browser game called **Blackthorn Manor**, and I am uploading the
complete source code as a zip. Please unzip it and work on it from the existing code.
Do not rewrite it from scratch: it is about 20,700 lines across 83 source files, and
everything in it already works and is covered by tests.

## What the game is

A first-person atmospheric exploration game in a single offline HTML file, built with
Three.js r128. You arrive at night at an abandoned English country house, Blackthorn
Manor, left exactly as it was in 1974. You explore the house and the estate, bring the
power back, uncover the story of Eleanor (a girl locked in the house in 1974), and
escape. It is meant to be atmospheric and research-led, not hard: nothing kills you.

There is also a second, separate world: **Halcyon House**, an ultra-modern smart mansion
just for exploring (chosen from the menu).

## How it is put together

- `src/*.js` — the game, split into numbered modules. They are joined in filename
  order into one file. Each module adds itself to the shared `window.BM` object.
- `src/shell.html` — the page around the game.
- `src/assemble.py` — the build: `python3 src/assemble.py blackthorn-manor.html`
  joins the shell, Three.js (`vendor/three-r128.min.js`) and every `src/*.js` into the
  single playable file `blackthorn-manor.html`.
- `blackthorn-manor.html` — the built game. Open it in a browser to play. It runs
  offline from `file://` with no network requests.
- `tests/run.js` and `tests/harness.js` — about 36 test suites that load the built file
  in Node with stubbed WebGL/DOM/audio and play the game automatically. Run all of
  them with `node tests/run.js`, or a few with `node tests/run.js disasters budgets`.
  **Always rebuild before running the tests**, because they test the built file.
- `README.md` — the full player guide and the controls. `ROADMAP.md` — what has been
  done and ideas for later.

Key modules, by number:
- `10-power` the electrical grid, lights, breakers, bulbs that fail and blow
- `20-physics` walking, collision, stairs, floors
- `30-build` the world builder (`B.box`, `B.wall` with door and window openings,
  `B.hingedDoor`, `B.fixture` for lights, `B.interactable`, `B.readable`), materials and textures
- `31-*` furniture, statues, light fittings, the grand staircase
- `40`–`49*` the estate and the house: grounds, mansion, rooms, haunting, chapel,
  mausoleum, garage, pond, lake, flood, snow, weather, the escape story, water and power,
  secrets, lamps, period detail, the sky
- `49zg`, `49zh` the disasters; `49zi` the end-of-the-world scenarios; `49zj`, `49zk`,
  `49zl` their full-strength effects; `49zm` floodwater getting into the lights
- `50-fx` lighting, fog, rain, lightning; `55-optimize` instancing for performance;
  `60-audio` all the synthesised sound; `65-menu`, `66-save`; `70-game` the main loop and keys
- `79`–`88` Halcyon House

## Rules the code follows (please keep them)

- Everything stays in one offline HTML file; no network requests, no new libraries.
- Shapes use the shared canonical geometries in `BM.G` (box, cyl, sphere, cone, post, and
  so on). The `budgets` test limits unique geometries and keeps draw calls under 2,200,
  so new objects should reuse existing shape and material pairs, and effects that are
  only sometimes shown should be hidden until needed and marked
  `userData.dynamic = userData.noInstance = true`.
- Realistic, research-led detail; gentle difficulty; lots of lighting.
- After any change: rebuild, run the tests, and fix anything that fails.

## What is in it now (highlights)

- The arrival by car, the lodge, the gates, the house locking you in, the escape.
- Hundreds of real light fittings on real circuits; fuse boards, breakers, warm-up, hum.
- Weather (storm, rain, fog, snow, blizzard, hail, gale and more), time of day, the sky.
- A lighting panel (L) that controls everything from anywhere.
- Nine disasters (fire, lightning on the tower, gas leak, burst pipes, gale, rotten
  floor, earth tremor, the lake in flood, a grass fire), each with a clue for the story.
- Nine end-of-the-world scenarios (four-minute warning, asteroid, supervolcano, solar
  superstorm, great flood, big freeze, meteor storm, the sun going out, the haunted
  ending).

The README has the complete list and every control.

What I would like you to do next: [write your request here]
