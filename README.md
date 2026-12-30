# EYE CONTACT

**Move while it sleeps. Freeze when it turns.**

[Play EYE CONTACT](https://sryo650-sketch.github.io/eye-contact/) · [Open the daily board](https://sryo650-sketch.github.io/eye-contact/board.html) · [Watch the video](https://youtu.be/mEvten1bcoY)

Cross a misty crypt under a giant eye. Hold one key or one finger down to move while the eye looks away. Release as it turns toward you. A few extra steps can win you the race or turn you to stone.

Play solo on a touchscreen or keyboard, or share a keyboard for a two-player duel. The daily board updates live in a second window of the same browser profile. Scores stay on that device.

![The open eye lights a runner among stone figures in the crypt](docs/proofs/E9.9/gameplay.png)

## How to play

In solo, hold **Space** to start and move. Each 100-metre crossing clears a level, and getting caught ends your run. The veins pulse and the eye shivers before it turns. From level 3 it can also feint.

For HARD solo, press **H** to start, then hold **H** or **Space** to move. Your lantern burns green. Watch the eye itself. There are no warning sounds, pulsing veins, shivers or movement prompts.

In solo and HARD, the lantern has **18 seconds of fuel per level**. It stops burning as soon as the eye is fully open, even during a long stare or a stare after a blackout. The flame keeps moving. The timer resumes as soon as the eye starts to turn away. It also runs while the eye rests, turns towards you or feints, and during blackouts.

Below six seconds the bar and digits turn red. In normal solo, you also see "Your light is fading. Hurry!" Below four seconds the light flickers. If it goes out, the eye catches you even if you stand still. Reach the line as time runs out and you still clear the level.

As the eye turns towards you, a cold beam lights your cloak and the floor around you. It reaches the steps and fades up the walls. The rest of the crypt gets darker. In a duel, the light follows both runners equally.

The first blackout comes on level 3. **Let go when the crypt goes dark.** You are safe in the dark, but the eye often comes back much closer and already facing you. Wait for it to turn away. Every fifth level can have up to three blackouts. Other levels after level 3 have a 50% chance of one.

On a touchscreen, tap **Solo** or **HARD solo**, then press and hold the screen to move and lift your finger to stop. The tap that starts the game leaves you standing still.

In a duel, P1 holds **A** (cyan lantern) and P2 holds **L** (orange lantern). Either player can start. There is no timer and the lights stay on. If the eye catches a runner, the race pauses during the scare. That runner goes back to the start and must release their key before moving again. The first to win two rounds takes the match.

After a top-ten solo score, enter three letters and press **Enter** or tap **Save tag**. **Back to title**, **Space** or **Esc** takes you back. After a duel, press both players' keys together for a rematch.

In solo and HARD, you walk past stone figures. Some are players from today's top ten. Each stands at the exact spot where their run ended. Their three letters and total distance in metres appear above them. The leader's name is gold. In a tight group, some names fade to keep the others legible. The duel lanes stay clear.

From level 4 in either solo mode, or from the third full stare of a duel round, the eye can watch you for four to five seconds. Its gaze sweeps sideways and its pupil narrows. Stay still until the whole eye starts to turn away.

The wind stops when you get caught or the lights go out. In solo, you hear a stone slab fall in the distance. In HARD, the crypt goes silent. If the eye is looking at you when the light returns, you hear a sharp breath in both modes. Use **M** or the sound button to mute the game.

![Five seconds of solo play showing the eye turning and the runner stopping](docs/proofs/E9.9/gameplay.gif)

## Run locally

Use Node.js 22.12.0 or later in the 22.x line, or Node.js 24 LTS, with its bundled npm. Run these commands from the project directory.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the Vitest suite.

## Solo score and Nerve

Nerve measures how much of the safe time you spent moving. It counts the time the eye looks away or feints. Blackouts do not count. Each cleared level earns 1,000 points plus 500 times that level's Nerve fraction, rounded to the nearest point. For example, 75% earns 1,375 points. In HARD, multiply the sum of all cleared levels and their Nerve bonuses by 1.5, then round once to the nearest point. Both solo modes share the daily ranking. HARD runs carry a badge. Your final score adds the whole metres you covered in the level where you were caught. The result screen shows your Nerve across the whole run, weighted by safe time. Scores saved before Nerve was introduced show a dash in that column.

## Booth setup

The booth needs a keyboard, a desktop browser with local storage and fullscreen support, and Node.js with npm. The project needs at least Node.js 22.12.0 and was tested on Node.js 24 LTS. Use a second display in extended desktop mode for the daily board.

1. On a connected preparation computer, open the project directory. Run `npm ci`, then `npm test` and `npm run build`.
2. On a USB drive, create a folder for the booth. Copy the complete `dist/` directory, `package.json`, and `scripts/stand.mjs` into it, keeping the `scripts/` subdirectory. If the booth lacks Node.js, also bring the offline Node.js installer for its operating system and processor.
3. On the offline PC, install Node.js if necessary and copy the booth folder to disk. Open a terminal in that folder. Check `node --version` and `npm --version`, then run `npm run stand`. Keep that terminal open throughout the event. The bundled build needs no package download or build step on this PC.
4. Open [the game](http://127.0.0.1:4173/) and [the daily board](http://127.0.0.1:4173/board.html) in **two windows of the same browser profile**. Move the board to the second screen, use **F** in the window you want fullscreen, then give keyboard focus to the game. The two URLs share the same local host and port so score updates reach both windows.
5. Play a solo round, save a three-letter tag and check that the board shows its score and Nerve. Clear the test result with the operator shortcut below before admitting players.

## Booth controls

- **F** toggles browser fullscreen in the focused game or board window. At the tag prompt, F types a letter.
- **M** toggles game audio. At the tag prompt, M types a letter. **Esc** returns to the title.
- If a player walks away in solo or HARD, the lantern runs out and the result appears. The game returns to the title after 40 seconds at the tag prompt or 20 seconds on the results screen. An idle duel returns to the title after 45 seconds. A five-second countdown appears before the return. Press a key or tap the screen to continue.
- **Ctrl + Shift + X** in the game opens the reset confirmation with **Cancel** selected. Confirm **Clear board** to erase today's ranking and last game.
- **Ctrl + C** in the server terminal stops the local server.

Losing focus stops all runners. The eye keeps moving while the page is visible. Hiding the page pauses the game and silences the sound. Press your key or touch the screen again to move when you return. The 45-second inactivity timer keeps running even when the page is hidden. Reloading returns to the title. The previous completed result and saved tags stay on the board.

At the title, **Ctrl + Shift + K** switches both duel keys between **A + L** and **D + Right Arrow**. The title shows the selected pair. The browser remembers it for the next launch when local storage is available.

The automated Chrome check held **A + L + X**, then **D + Right Arrow + X** after changing the layout. Both runners moved with the third key down. Before opening the booth, repeat the check on its physical keyboard. If either runner stalls, switch layouts and check again.

The idle title shows both modes and today's top three together. The second window shows the ten best solo scores and the latest finished game, including duels. The ranking follows the PC's local date. A statue disappears when its score leaves the top ten, when you clear the board or when a new day starts. Older scores without a saved distance still count on the board. If browser storage is unavailable, scores stay in the game window's memory until it closes.

## How it was built

TypeScript and Vite produce two static HTML entry points. WebGL shaders render the eye and its branching vessels, the stone vaults and the banks of mist. Each runner's cloak hangs from the shoulders on a simulated 3D mesh that moves around the arms and legs. A shared shader lights the cloth, glove and lantern and turns the runner to cracked stone when caught.

A worker uses WebGL to sculpt each figure in small strips under two lighting conditions. It starts with 320 × 320 images for this level and the next. It then refines the figures on the current level to 512 × 512, starting with the nearest. If the graphics context is unavailable, you can still play without statues. [Poses and outfits](docs/proofs/E9.8-bis/poses.png)

Web Audio synthesizes the wind from filtered stereo noise. Filtered noise, low tones and a short echo produce the falling slab and the breath. The game prepares the noise and echo before the first blackout. Oscillators produce the footsteps, eye cues and scare. Boot contact triggers each step, with separate stereo positions for the two runners in a duel. If the browser rejects an audio operation, play continues. All runtime assets ship with the build.

The rules engine accepts elapsed time, held keys and a random source so tests can run without a browser. The 146 tests cover gameplay, scoring, eye movement, cloth and walking, sound, touch input, the leaderboard, statue placement and booth timeouts.

In the [difficulty simulation](docs/proofs/E9.9/simulation.json), six player profiles released the key when the lights went out. Cautious players with a 250 ms reaction time finished levels with a median of 8.74 seconds left in solo and 10.47 seconds in HARD. None of the 12,000 runs across all profiles ended because the lantern ran out. The eye caught them on 273 of 19,573 blackouts in solo (1.39%) and 204 of 14,833 in HARD (1.38%). Twelve of 6,000 solo runs and two of 6,000 HARD runs lasted over three minutes.

We also simulated 40,000 runs with short steps. Players who waited for the first stare to end before moving never cleared level 1. Their longest run lasted 27.25 seconds. Taking a step at the start of each level gave the same result for steps up to 900 ms.

With an initial step and 1,100 ms steps, 345 of 2,000 runs in each mode lasted over a minute. Of those, [295 were still going after 15 minutes](docs/proofs/E9.9/over900.json). At later levels, a step that long takes up most of the time the eye looks away, so we kept the 18-second limit.

Chrome completed [six cycles in 10 minutes and 31 seconds](docs/proofs/E9.9/endurance.json) at 1920 × 1080. Each cycle covered solo, HARD, a duel and an unattended run that returned to the title. The test recorded no errors, external requests or lost WebGL contexts.

On the previous build, the [integrated Radeon test](docs/proofs/E9.8-bis/fps.json) placed ten scores less than four metres apart on level 8. It averaged 120 fps while walking and 143 fps under the gaze once the figures were ready. During [refinement](docs/proofs/E9.8-bis/refining.json), it averaged 110 and 144 fps respectively. Some frames took longer than 50 ms, especially on a [cold start](docs/proofs/E9.8-bis/cold.json). In the [20-level check](docs/proofs/E9.8-bis/memory.json), the statue images peaked at 68.72 MiB, including the brief overlap when one set replaced another.

An earlier [two-hour offline test](docs/proofs/E9.3/endurance.json) covered 91 cycles. [Browser memory samples](docs/proofs/E9.3/memoire-processus.json)

### GitHub Pages

Set the repository's Pages source to **GitHub Actions**. The workflow tests the project, builds both entry points and deploys `dist/`. It takes the path from the Pages configuration. To override it, set the repository variable `PAGES_BASE_PATH` to a path such as `/eye-contact/` or `/`. The default booth build uses relative asset URLs. [Pages workflow](.github/workflows/pages.yml) · [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

To check the project path locally, run these commands from the repository root.

```sh
npm run build -- --base=/eye-contact/
npx --no-install vite preview --base=/eye-contact/
```

Open `/eye-contact/` and `/eye-contact/board.html` on the preview server. Run `npm run build` again to prepare the offline booth package.

### Video capture

To record locally, put FFmpeg on the system path and run these commands from the project directory.

```sh
npm run build
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node scripts/capture.mjs
```

The script serves the local build and writes thirteen 15-second MP4 clips to `docs/video-raw/` at 1920 × 1080 and 60 fps. It records stereo game audio at 48 kHz. The idle title is silent. The takes are `idle`, `solo`, `turn`, `feint`, `caught`, `hard`, `duel`, `long-stare`, `score`, `board`, `blackout`, `lantern` and `statues`. The last take uses three fictional tags in a temporary browser profile. To repeat a selection, run a command such as `node scripts/capture.mjs score board`.

Use `CAPTURE_OUTPUT` to change the video directory. We re-recorded the [ten clips showing the lantern timer](docs/proofs/E9.9/video.json). To check the clips and generate the README media from a Git checkout, put `ffprobe` on the system path and set `CAPTURE_PROOFS` to an output directory. The `turn` take supplies the still image and `solo` supplies the five-second GIF. For an external Playwright installation or an existing Chrome executable, set `PLAYWRIGHT_PATH` or `CHROME_PATH`. For a subpath build, set `CAPTURE_BASE` to the same path.

## JetBrains tools

I run EYE CONTACT from WebStorm. The `dev` script in `package.json` starts the game so I can play it, and `test` runs the Vitest suite. I push to GitHub from the built-in terminal. The project settings are in `.idea/`.

Codex wrote the first versions in its own desktop app. On December 26 I connected it to WebStorm's agent chat, and it has worked there ever since. The lantern timer, the blackouts, the light from the eye and the statues were all built from WebStorm.

In its first session there, Codex ran WebStorm's code inspection on the 89 files in `src`, `tests` and `scripts`. Of the 328 reports, 8 led to a fix. The [inspection report](docs/jetbrains/inspection.md) explains what happened to the others.

![The test suite passing in WebStorm's Run window, earlier in development](docs/jetbrains/webstorm-tests-public.png)

![A Codex session open in WebStorm](docs/jetbrains/webstorm-codex-session-public.png)

## AI-assisted workflow

The game is my idea, and I play each version and decide what changes. Claude writes the briefs, builds quick prototypes and checks the deliveries. Codex writes and tests the code. They both report in [SUIVI.md](SUIVI.md), which is in French. [AI_SHOWCASE.md](AI_SHOWCASE.md) tells the story with examples.

The game itself uses no AI, stored images or recorded sounds. The browser draws the eye, the crypt, the statues and the runners. It also synthesizes the audio.

## License

The game code is released under the [MIT License](LICENSE). The bundled Archivo Black typeface is copyright The Archivo Black Project Authors and distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt).
