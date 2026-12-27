# EYE CONTACT

**Move while it sleeps. Freeze when it turns.**

[Play EYE CONTACT](https://sryo650-sketch.github.io/eye-contact/) · [Open the daily board](https://sryo650-sketch.github.io/eye-contact/board.html) · [Watch the video](https://youtu.be/KNY4C4vWf7U)

Cross a misty crypt under a giant eye. Hold one key or one finger down to move while the eye looks away. Release as it turns toward you. A few extra steps can win you the race or turn you to stone.

Play solo on a touchscreen or keyboard, or share a keyboard for a two-player duel. The daily board updates live in a second window of the same browser profile. Scores stay on that device.

![A runner holding still beneath the open eye, 60 metres into the crypt](docs/proofs/E9.3/gameplay.png)

## How to play

In solo, hold **Space** to start and move. Each 100-metre crossing clears a level, and getting caught ends your run. The veins pulse and the eye shivers before it turns. From level 3 it can also feint.

For HARD solo, press **H** to start, then hold **H** or **Space** to move. Your lantern burns green. The veins and the shiver no longer warn you, and neither do the on-screen prompts or the warning sounds, so watch the turn itself. You can still hear the wind, your footsteps and the scare.

On a touchscreen, tap **Solo** or **HARD solo**, then press and hold the screen to move and lift your finger to stop. The tap that starts the game leaves you standing still.

In a duel, P1 holds **A** (cyan lantern) and P2 holds **L** (orange lantern). Either player can start. If the eye catches a runner, the race pauses during the scare. That runner goes back to the start and must release their key before moving again. The first to win two rounds takes the match.

After a top-ten solo score, enter three letters and press **Enter** or tap **Save tag**. **Back to title**, **Space** or **Esc** takes you back. After a duel, press both players' keys together for a rematch.

From level 4 in either solo mode, or from the third full stare of a duel round, the eye can watch you for four to five seconds. Its gaze sweeps sideways and its pupil narrows. Stay still until the whole eye starts to turn away.

The wind rises and falls independently of the eye. It cuts out when you get caught, just before the full-screen scare. Use **M** or the sound button to mute the game.

![Five seconds of solo play showing the eye turning and the runner stopping](docs/proofs/E9.3/gameplay.gif)

## Run locally

Use Node.js 22.12.0 or later in the 22.x line, or Node.js 24 LTS, with its bundled npm. Run these commands from the project directory.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the Vitest suite.

## Solo score and Nerve

Nerve measures how much of the safe time you spent moving. Safe time includes the turned-away phase and the feint. Each cleared level earns 1,000 points plus 500 times that level's Nerve fraction, rounded to the nearest point. For example, 75% earns 1,375 points. In HARD, multiply the sum of all cleared levels and their Nerve bonuses by 1.5, then round once to the nearest point. Both solo modes share the daily ranking. HARD runs carry a badge. Your final score adds the whole metres you covered in the level where you were caught. The result screen shows your Nerve across the whole run, weighted by safe time. Scores saved before Nerve was introduced show a dash in that column.

## Booth setup

The booth needs a keyboard, a desktop browser with local storage and fullscreen support, and Node.js with npm. The project needs at least Node.js 22.12.0 and was tested on Node.js 24 LTS. Use a second display in extended desktop mode for the daily board.

1. On a connected preparation computer, open the project directory. Run `npm ci`, then `npm test` and `npm run build`.
2. On a USB drive, create a folder for the booth. Copy the complete `dist/` directory, `package.json`, and `scripts/stand.mjs` into it, keeping the `scripts/` subdirectory. If the booth lacks Node.js, also bring the offline Node.js installer for its operating system and processor.
3. On the offline PC, install Node.js if necessary and copy the booth folder to disk. Open a terminal in that folder. Check `node --version` and `npm --version`, then run `npm run stand`. Keep that terminal open throughout the event. The bundled build needs no package download or build step on this PC.
4. Open [the game](http://127.0.0.1:4173/) and [the daily board](http://127.0.0.1:4173/board.html) in **two windows of the same browser profile**. Move the board to the second screen, use **F** in the window you want fullscreen, then give keyboard focus to the game. The two URLs share the same local host and port so score updates reach both windows.
5. Play a solo round, save a three-letter tag and check that the board shows its score and Nerve. Clear the test result with the operator shortcut below before admitting players.

## Booth controls

- **F** toggles browser fullscreen in the focused game or board window. At the tag prompt, F types a letter.
- **M** toggles game audio. At the tag prompt, M types a letter. **Esc** returns to the title. After 45 seconds of inactivity during play, 40 seconds at the tag prompt or 20 seconds on the results screen, the game returns to the title. A five-second countdown appears first. Press a key or tap the screen to continue. The title screen can remain idle indefinitely.
- **Ctrl + Shift + X** in the game opens the reset confirmation with **Cancel** selected. Confirm **Clear board** to erase today's ranking and last game.
- **Ctrl + C** in the server terminal stops the local server.

Losing focus stops all runners. The eye keeps moving while the page is visible. Hiding the page pauses the game and silences the sound. Press your key or touch the screen again to move when you return. The 45-second inactivity timer keeps running even when the page is hidden. Reloading returns to the title. The previous completed result and saved tags stay on the board.

At the title, **Ctrl + Shift + K** switches both duel keys between **A + L** and **D + Right Arrow**. The title shows the selected pair. The browser remembers it for the next launch when local storage is available.

The automated Chrome check held **A + L + X**, then **D + Right Arrow + X** after changing the layout. Both runners moved with the third key down. Before opening the booth, repeat the check on its physical keyboard. If either runner stalls, switch layouts and check again.

The idle title shows both modes and today's top three together. The second window shows the ten best solo scores and the latest finished game, including duels. The ranking follows the PC's local date. If browser storage is unavailable, scores stay in the game window's memory until it closes.

## How it was built

TypeScript and Vite produce two static HTML entry points. WebGL shaders render the eye and its branching vessels, the stone vaults and the banks of mist. Each runner's cloak hangs from the shoulders on a simulated 3D mesh that moves around the arms and legs. A shared shader lights the cloth, glove and lantern and turns the runner to cracked stone when caught.

Web Audio synthesizes the wind from filtered stereo noise. Oscillators produce the footsteps, eye cues and scare. Boot contact triggers each step, with separate stereo positions for the two runners in a duel. If the browser rejects an audio operation, play continues. All runtime assets ship with the build.

The rules engine accepts elapsed time, held keys and a random source so tests can run without a browser. The 117 tests cover gameplay, scoring, eye movement, cloth and walking, sound, touch input, the leaderboard and booth timeouts. Across six simulated player profiles, 2 of 6,000 solo runs and 0 of 6,000 HARD runs lasted more than three minutes. [Difficulty simulation](docs/proofs/E9.3/simulation.json) · [HARD rendering check](docs/proofs/E9.3/hard.json)

In a [two-hour offline test](docs/proofs/E9.3/endurance.json) at 1920 × 1080, Chrome completed 91 cycles of solo play, HARD, a duel and the automatic return to the title. The test recorded no errors, external requests or lost WebGL contexts. It detected all 182 solo and HARD scares in the audio output. [Browser memory samples](docs/proofs/E9.3/memoire-processus.json)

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

The script serves the local build and writes ten 15-second MP4 clips to `docs/video-raw/` at 1920 × 1080 and 60 fps. It records stereo game audio at 48 kHz. The idle title is silent. The takes are `idle`, `solo`, `turn`, `feint`, `caught`, `hard`, `duel`, `long-stare`, `score` and `board`. To repeat a selection, run a command such as `node scripts/capture.mjs score board`.

Use `CAPTURE_OUTPUT` to change the video directory. To reproduce the [clip manifest](docs/proofs/E9.3/video.json) and README media from a Git checkout, put `ffprobe` on the system path and set `CAPTURE_PROOFS` to an output directory. The `turn` take supplies the still image and `solo` supplies the five-second GIF. For an external Playwright installation or an existing Chrome executable, set `PLAYWRIGHT_PATH` or `CHROME_PATH`. For a subpath build, set `CAPTURE_BASE` to the same path.

## JetBrains tools

I run EYE CONTACT from WebStorm. The `dev` script in `package.json` starts the game so I can play it, and `test` runs the Vitest suite. I push to GitHub from the built-in terminal. The project settings are in `.idea/`.

Codex wrote most of the code in its own desktop app. On December 26 I connected it to WebStorm's agent chat, and the last development pass was done there. Codex ran WebStorm's code inspection on the 89 files in `src`, `tests` and `scripts`. Of the 328 reports, 8 led to a fix. The [inspection report](docs/jetbrains/inspection.md) explains what happened to the others.

![The test suite passing in WebStorm's Run window, earlier in development](docs/jetbrains/webstorm-tests-public.png)

![A Codex session open in WebStorm](docs/jetbrains/webstorm-codex-session-public.png)

## AI-assisted workflow

The game is my idea, and I play each version and decide what changes. Claude writes the briefs, builds quick prototypes and checks the deliveries. Codex writes and tests the code. They both report in [SUIVI.md](SUIVI.md), which is in French. [AI_SHOWCASE.md](AI_SHOWCASE.md) tells the story with examples.

The game itself doesn't use AI, and it contains no generated images or sounds. The eye, the crypt, the cloak and the audio are all computed in the browser.

## License

The game code is released under the [MIT License](LICENSE). The bundled Archivo Black typeface is copyright The Archivo Black Project Authors and distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt).
