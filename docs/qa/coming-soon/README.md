# 1-on-1 cards: Coming soon proof (issue 13)

Date: 2026-12-05. Run by Claude Duet. Demo pages only, nothing live changed.

## What changed
- `demo/gametraq/index.html`: Tonk, Spades, Chess and Dominoes are plain cards that read **Coming soon**. No link, no button, no tap to the "Got a code?" form. Checkers and Pool keep **Play now ▶**.
- `demo/dcstories-explore/index.html`: same four cards changed the same way. In this copy Checkers and Pool also pointed at the code form (`#gd-join`) with "Challenge →", so they now link `../gametraq/play/checkers.html` and `../gametraq/play/corner-pocket.html` with **Play now ▶**.
- The live `gametraq/`, `dcstories/` files and `gametraq/dash/dash.css` are untouched.

## Result (phone, 390x844, dark mode): both copies pass
| Check | GameTraq demo | DC Stories demo |
|---|---|---|
| 4 cards are Coming soon with no link | pass | pass |
| Tapping a Coming soon card stays put | pass | pass |
| Checkers lands on play/checkers.html with Play | pass | pass |
| Pool lands on play/corner-pocket.html with Play | pass | pass |
| Page errors | none | none |

Raw output: `soon-results.json`. Screenshots in `shots/`.

## Run it again
Serve the repo root on 127.0.0.1:8812, then `node soon.js` (needs playwright-core and a Chromium; see `launch.js`). Screenshots are written to `../shots/` next to where you run it.
