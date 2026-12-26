# EYE CONTACT

**Move while it sleeps.**

EYE CONTACT is a one-button stealth race for one or two people sharing a keyboard. Hold your key to cross the misty crypt while the eye looks away, then release it to freeze when the eye turns toward you. Chase the daily high score in solo or race a friend to two round wins in a duel.

![A runner holding still beneath the open eye, 60 metres into the crypt](docs/proofs/E9/gameplay.png)

![Five seconds of play showing the eye turning and the runner stopping](docs/proofs/E9/gameplay.gif)

## Play online

The judges’ play link will be added after the public GitHub Pages deployment. The second-screen board will be at `board.html` beside the game.

## Run locally

Use Node.js 22.12.0 or later in the 22.x line, or Node.js 24 LTS, with its bundled npm. From the project directory, run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the deterministic rules and daily leaderboard tests.

## How to play

- **Solo** — Hold **Space** to start and move. Each 100-metre crossing clears a level. The eye turns faster as you advance and can feint from level 3. Getting caught ends your run. For a top-ten score, type three letters and press **Enter**.
- **HARD solo** — Hold **H** to start and move. Watch the eye itself and release as it turns. There are no pulsing veins, shivers, movement prompts or warning sounds. You can still see the level and distance and hear the wind, footsteps and scare.
- **Duel** — Either player can start. By default, P1 holds **A** (cyan lantern) and P2 holds **L** (orange lantern). The race pauses during the scare. A caught runner goes back to the start and must release their key before moving again. Win two rounds to take the match.
- **Sound** — Press **M** or use the sound button. While entering initials, M types a letter.
- **Return** — **Esc** returns to the title. On the results screen, save your tag if prompted, then press **Space** to return. After a duel, press both players’ keys together for a rematch.

**Long stare.** From level 4 in either solo mode, or from the third full stare of a duel round, the eye can watch you for four to five seconds. Its gaze sweeps sideways and its pupil narrows. Keep your key released until the whole eye starts to turn away.

## Solo score and Nerve

Nerve measures how much of the safe time you spent moving. Safe time includes the turned-away phase and the feint. Each cleared level earns 1,000 points plus 500 times that level’s Nerve fraction, rounded to the nearest point. For example, 75% earns 1,375 points. In HARD, multiply the sum of all cleared levels and their Nerve bonuses by 1.5, then round once to the nearest point. Both solo modes share the daily ranking. HARD runs carry a badge. Your final score adds the whole metres you covered in the level where you were caught. The result screen shows your Nerve across the whole run, weighted by safe time. Scores saved before Nerve was introduced show a dash in that column.

## Booth setup

The booth needs a keyboard, a desktop browser with local storage and fullscreen support, and Node.js with npm. The minimum project version is **Node.js 22.12.0**. Node.js 24 LTS is the tested line. Use a second display in extended desktop mode for the daily board.

1. On a connected preparation computer, open the project directory. Run `npm ci`, then `npm test` and `npm run build`.
2. On a USB drive, create a folder for the booth. Copy the complete `dist/` directory, `package.json`, and `scripts/stand.mjs` into it, keeping the `scripts/` subdirectory. If the booth lacks Node.js, also bring the offline Node.js installer for its operating system and processor.
3. On the offline PC, install Node.js if necessary and copy the booth folder to disk. Open a terminal in that folder. Check `node --version` and `npm --version`, then run `npm run stand`. Keep that terminal open throughout the event. The bundled build needs no package download or build step on this PC.
4. Open [the game](http://127.0.0.1:4173/) and [the daily board](http://127.0.0.1:4173/board.html) in **two windows of the same browser profile**. Move the board to the second screen, use **F** in the window you want fullscreen, then give keyboard focus to the game. The two URLs share the same local host and port so score updates reach both windows.
5. Play a solo round, save a three-letter tag and check that the board shows its score and Nerve. Clear the test result with the operator shortcut below before admitting players.

## Booth controls

- **F** toggles browser fullscreen in the focused game or board window. At the tag prompt, F types a letter.
- **M** toggles game audio. **Esc** returns to the title in the game. After 45 seconds of inactivity during play, 40 seconds at the tag prompt or 20 seconds on the results screen, the game returns to the title. A five-second countdown appears first. Press any key to dismiss it and continue. The title screen can remain idle indefinitely.
- **Ctrl + Shift + X** in the game opens the reset confirmation with **Cancel** selected. Confirm **Clear board** to erase today’s ranking and last game.
- **Ctrl + C** in the server terminal stops the local server.

Losing focus or reloading during a race returns the game to the title. The previous completed result and saved tags stay on the board.

At the title, **Ctrl + Shift + K** switches both duel keys between **A + L** and **D + Right Arrow**. The title shows the selected pair. The browser remembers it for the next launch when local storage is available.

The automated Chrome check held **A + L + X**, then **D + Right Arrow + X** after changing the layout. Both runners moved with the third key down. Before opening the booth, repeat the check on its physical keyboard. If either runner stalls, switch layouts and check again.

The idle title shows both modes and today’s top three together. The second window shows the ten best solo scores and the latest finished game, including duels. The ranking follows the PC’s local date. If browser storage is unavailable, scores stay in the game window’s memory until it closes.

## How it was built

TypeScript and Vite produce two static HTML entry points. Hand-written WebGL shaders render the eye and its branching vessels, the stone vaults and the banks of mist. Canvas 2D animates each runner’s silhouette, and a shared shader lights the folds of the cloak, leather glove and lantern. When the eye catches a runner, the same shader turns those materials to cracked stone. Web Audio oscillators synthesize the footsteps, warning and scare. All runtime assets ship with the build.

The rules engine accepts elapsed time, held keys and a random source so tests can run without a browser. The Vitest suite includes 75 tests covering gameplay, scoring, eye movement, character poses, footstep timing, leaderboard storage and booth timeouts. In a simulation across six player profiles, 2 of 6,000 games lasted more than three minutes. The latest booth test stopped early after 16 complete cycles of solo, HARD, duels and automatic returns to the title. No errors or WebGL context losses were recorded in those cycles. The two-hour check remains incomplete. [Difficulty simulation](docs/proofs/E8/simulation-apres.json) · [Partial endurance report](docs/proofs/E9/endurance.json)

### GitHub Pages

Set the repository’s Pages source to **GitHub Actions**. The workflow tests the project, builds both entry points and deploys `dist/`. It takes the path from the Pages configuration. To override it, set the repository variable `PAGES_BASE_PATH` to a path such as `/eye-contact/` or `/`. The default booth build uses relative asset URLs. [Pages workflow](.github/workflows/pages.yml) · [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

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

The script serves the local build and writes nine 15-second MP4 clips to `docs/video-raw/` at 1920 × 1080 and 60 fps. Pass clip names to repeat individual takes (for example `node scripts/capture.mjs solo long-stare`). It records the game's stereo Web Audio output. In a duel, each runner's boot strikes are panned toward their side. The idle title is silent.

Use `CAPTURE_OUTPUT` to change the video directory. To reproduce the [clip manifest](docs/proofs/E9/video.json) and README media, put `ffprobe` on the system path and set `CAPTURE_PROOFS` to an output directory. The `turn` take supplies the still image and `solo` supplies the five-second GIF. For an external Playwright installation or an existing Chrome executable, set `PLAYWRIGHT_PATH` or `CHROME_PATH`. For a subpath build, set `CAPTURE_BASE` to the same path.

## JetBrains tools

## AI-assisted workflow

## License

The game code is released under the [MIT License](LICENSE). The bundled Archivo Black typeface is copyright The Archivo Black Project Authors and distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt).
