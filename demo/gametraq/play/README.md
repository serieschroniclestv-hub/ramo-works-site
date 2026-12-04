# GameTraq playable games (demo only)

19 games built from the approved pictures for issue #47, plus U Street Hold'em (poker against DC bots, play chips only). Jet Fighter is not in this build.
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
- Music is a stand-in go-go beat made in the browser until Home Rule's own tracks are added.

## Play-through proof

```bash
cd demo/gametraq/play && python3 -m http.server 8765 &
node tests/playthrough.js http://localhost:8765/          # all games
node tests/playthrough.js http://localhost:8765/ rat-leap # one game
```

Each game: start → play → leave and Resume (score kept) → pause by tapping the score → game over → Play Again → sideways. Fails on any console error.

## U Street Hold'em (`holdem/`)

No-limit Texas Hold'em against seven DC bots, phone first, no server, play chips only (saved on the phone).

- `holdem/engine.js`: the rules, with no screen code: blinds, minimum raises, short all-in raises that don't reopen betting, uncalled bets returned, side pots, split pots (odd chip left of the button), a 7-card hand evaluator, and the bots.
- `holdem/index.html`: Lobby with Quick Seat and four DC tables, your turn with a 30 second clock, raise sheet, hand result.
- `holdem/art/`: the approved art (backdrop, table, nine DC avatars).
- Playing with friends at real tables needs a game server and is the next build.

```bash
node --test demo/gametraq/play/holdem/tests/*.test.js
```
