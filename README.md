# THE EYE

A local keyboard game for one or two players. Hold your key to move while the eye sleeps. Release it when the eyelids start to open. Getting caught triggers a full-screen eye and a synthesized scream.

## Run locally

Use Node.js 24 LTS and npm. From the project directory:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the deterministic rules and daily leaderboard tests.

## Play

- **Solo** — Press and hold **Space**. Each finish clears a level. The eye gets faster and can twitch from level 3. Your score is 1,000 points per cleared level plus the total whole metres travelled. A top-ten finish lets you enter three letters and press **Enter**.
- **Duel** — Press **A** and **L** together to start. P1 holds **A**, P2 holds **L**. A caught runner returns to the start, then must release their key before moving again. The race pauses during the scare. Win two rounds to take the match.
- **Sound** — Press **M** or use the sound button. While entering initials, M types a letter.
- **Return** — **Esc** returns to the title. From the results, **Space** also returns after tag entry. After a duel, **A + L** starts a rematch.

## Offline booth

Prepare the build once, before disconnecting:

```sh
npm run build
npm run stand
```

Open [the game](http://127.0.0.1:4173/) and [the daily board](http://127.0.0.1:4173/board.html) in two windows of the **same browser profile**. Move the board window to the second screen and give keyboard focus to the game. Both URLs must use the same host and port. The board shows the day's ten best solo scores and the last finished game, including duels.

The stand command serves the static `dist/` directory on loopback. Keep that terminal running. To move the build to another offline machine with Node.js, copy `dist/`, `scripts/stand.mjs` and `package.json` with their directory structure intact, then run `npm run stand`. All game assets are bundled and the stand server uses only Node's standard library.

The title returns after 25 seconds without input, including at the tag prompt. The ranking follows the computer's local date. **Ctrl + Shift + X** in the game opens the operator confirmation. **Cancel** is selected first. Confirm **Clear board** to erase today's ranking and last game. If browser storage is unavailable, the game keeps scores in that window's memory until it closes. Cross-window updates and persistence require browser storage.

Released under the [MIT License](LICENSE).
