# GameTraq playable games (demo only)

19 games built from the approved pictures for issue #47. U Street Hold'em (poker) and Jet Fighter are not in this build.
Snake already lives in the main app.

- `gt.js` / `gt.css`: the shared shell, so every game follows the same rules:
  - full screen, upright or sideways
  - score readout on the board
  - tap the score to pause (or two-finger tap, or leave the app)
  - Play Again only on game over
  - 3 lives where lives matter
  - one ♪ toggle for music and sound
  - Resume where you left off
  - how-to, goal and Easy/Hard on every start screen
  - one points balance
- **Game engine (issue #13, phase 1):** the same `gt.js` shell is now the one engine every game plugs into:
  - **Library:** `index.html` draws the shelf from `GT.CATALOG` (one list in `gt.js`) and shows a **Recently Played** row; a card with a save opens the game with `?resume=1`, straight back to the saved spot on the pause card.
  - **Game clock:** `GT.after(ms, fn)` / `GT.cancel(id)` instead of `setTimeout` for CPU moves and next rounds. It stops while paused and fires on resume. This is the fix for the pause freezes in Checkers, Tic-Tac-DMV, Record Archer and In the Pocket (their timers used to give up if the game was paused).
  - **Controls:** `controls` in `GT.CATALOG` says which layer each game gets: `tap`, `touch` (drag on the board), `pad` (big thumb pad, only games that really steer; `padDock: 'side'` docks it to the side in landscape) or `slider` (Breakout). Bluetooth/USB controllers work in every game through the Gamepad API: d-pad/stick = arrow keys, A = Space, B = Enter, Start = pause. On menus the d-pad moves and A presses.
  - **Scoring:** one GameTraq profile (`gt_profile`): points balance, best per game, top-10 board per game (shown on game over), recently played and achievements (`GT.achieve(key, label, pts)`). Saved on this phone for phase 1; cloud sync is a later phase.
  - **Music:** each game opens on its own song from the playlist (its place in `GT.CATALOG`), then rolls to the next. Music starts at 25% volume.
- `maze.js`: shared turning and chaser logic for DC Rat Race and DC Stories Maze.
- `assets/`: real DC street photos (licenses in `CREDITS.json`), Home Rule stage photos, and partner logos.
- Music: Omar's tracks from `assets/music/` (song name only, "Various Artists"), separate Music and Effects volume under ♪. Stand-in go-go beat plays only when no track file is present. Effects are one code-built kit in `gt.js`.

## Play-through proof

```bash
cd demo/gametraq/play && python3 -m http.server 8765 &
node tests/playthrough.js http://localhost:8765/          # all games
node tests/playthrough.js http://localhost:8765/ rat-leap # one game
```

Each game: start → play → leave and Resume (score kept) → pause by tapping the score → game over → Play Again → sideways. Fails on any console error.

Serve the **site root** (not this folder), so `../assets` and `../sponsors.js` resolve as they do on ramoworks.com:

```bash
python3 -m http.server 8770 &   # from the repo root
node demo/gametraq/play/tests/playthrough.js  http://localhost:8770/demo/gametraq/play/
node demo/gametraq/play/tests/engine-phase1.js http://localhost:8770/demo/gametraq/play/   # engine phase 1 proof + screenshots in tests/proof/engine
```
