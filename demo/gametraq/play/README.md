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
- `maze.js`: shared turning and chaser logic for DC Rat Race and DC Stories Maze.
- `assets/`: real DC street photos (licenses in `CREDITS.json`), Home Rule stage photos, and partner logos.
- Music: Omar's tracks from `../assets/music/` (song name only, "Various Artists"), separate Music and Effects volume under ♪. Stand-in go-go beat plays only when no track file is present. Effects are one code-built kit in `gt.js`.

## Play-through proof

```bash
cd demo/gametraq/play && python3 -m http.server 8765 &
node tests/playthrough.js http://localhost:8765/          # all games
node tests/playthrough.js http://localhost:8765/ rat-leap # one game
```

Each game: start → play → leave and Resume (score kept) → pause by tapping the score → game over → Play Again → sideways. Fails on any console error.
