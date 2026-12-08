# THE EYE

A local keyboard game for one or two players. Hold your key to move while the globe looks away. Release it as it turns toward you. Its veins pulse faster and the globe shivers just before a turn. In later levels, some feints give the same cue. Getting caught triggers a full-screen eye and a synthesized scream.

## Run locally

Use Node.js 22.12.0 or later in the 22.x line, or Node.js 24 LTS, with its bundled npm. From the project directory, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the deterministic rules and daily leaderboard tests.

## Play

- **Solo** — Press and hold **Space**. Each finish clears a level. The eye gets faster and can twitch from level 3. A top-ten finish lets you enter three letters and press **Enter**.
- **HARD solo** — Hold **H** to start and move. Watch the globe and its veins for the turn. The level and metres stay visible. Only footsteps and the catch sound play in this mode.
- **Duel** — Press **A** and **L** together to start. P1 holds **A**, P2 holds **L**. A caught runner returns to the start, then must release their key before moving again. The race pauses during the scare. Win two rounds to take the match.
- **Sound** — Press **M** or use the sound button. While entering initials, M types a letter.
- **Return** — **Esc** returns to the title. From the results, **Space** also returns after tag entry. After a duel, **A + L** starts a rematch.

## Solo score and Nerve

Nerve measures how much of the safe time you spent moving. Safe time includes the turned-away phase and the feint. Each cleared level earns 1,000 points plus 500 times that level’s Nerve fraction, rounded to the nearest point. For example, 75% earns 1,375 points. In HARD, multiply the sum of all cleared levels and their Nerve bonuses by 1.5, then round once to the nearest point. Both solo modes share the daily ranking. HARD runs carry a badge. Your final score adds the whole metres you covered in the level where you were caught. The result screen shows your Nerve across the whole run, weighted by safe time. Scores saved before Nerve was introduced show a dash in that column.

## Install on an offline booth PC

The booth needs a keyboard, a desktop browser with local storage and fullscreen support, and Node.js with npm. The minimum project version is **Node.js 22.12.0**. Node.js 24 LTS is the tested line. Use a second display in extended desktop mode for the daily board.

1. On a connected preparation computer, open the project directory. Run `npm ci`, then `npm test` and `npm run build`.
2. On a USB drive, create a folder for the booth. Copy the complete `dist/` directory, `package.json`, and `scripts/stand.mjs` into it, keeping the `scripts/` subdirectory. If the booth lacks Node.js, also bring the offline Node.js installer for its operating system and processor.
3. On the offline PC, install Node.js if necessary and copy the booth folder to disk. Open a terminal in that folder. Check `node --version` and `npm --version`, then run `npm run stand`. Keep that terminal open throughout the event. The bundled build needs no package download or build step on this PC.
4. Open [the game](http://127.0.0.1:4173/) and [the daily board](http://127.0.0.1:4173/board.html) in **two windows of the same browser profile**. Move the board to the second screen, use **F** in the window you want fullscreen, then give keyboard focus to the game. The two URLs share the same local host and port so score updates reach both windows.
5. Play a solo round, save a three-letter tag and check that the board shows its score and Nerve. Clear the test result with the operator shortcut below before admitting players.

## Booth controls

- **F** toggles browser fullscreen in the focused game or board window. At the tag prompt, F types a letter.
- **M** toggles game audio. **Esc** returns to the title in the game. The title also returns after 25 seconds without input, including at the tag prompt.
- **Ctrl + Shift + X** in the game opens the reset confirmation with **Cancel** selected. Confirm **Clear board** to erase today’s ranking and last game.
- **Ctrl + C** in the server terminal stops the local server.

Losing focus or reloading during a race returns the game to the title. The previous completed result and saved tags stay on the board.

At the title, **Ctrl + Shift + K** switches both duel keys between **A + L** and **D + Right Arrow**. The title shows the selected pair. The browser remembers it for the next launch when local storage is available.

The automated Chrome check held **A + L + X**, then **D + Right Arrow + X** after changing the layout. Both runners moved with the third key down. Before opening the booth, repeat the check on its physical keyboard. If either runner stalls, switch layouts and check again.

The idle title alternates the controls and today’s top three. The second window shows the ten best solo scores and the latest finished game, including duels. The ranking follows the PC’s local date. If browser storage is unavailable, scores stay in the game window’s memory until it closes.

Released under the [MIT License](LICENSE).
