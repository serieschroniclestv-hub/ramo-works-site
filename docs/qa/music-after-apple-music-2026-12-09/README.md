# GameTraq: music after the Apple Music link (issue 13)

Omar's real-phone bug, 2026-12-09, after PR #37: tap the Velvet Curfew link, Apple Music opens, come back, tap Play, and the song is gone.

## Root cause

The link already opened in a new tab, so the game page was never unloaded. The song runs through the page's audio engine. On iPhone, when another app takes the sound, Safari puts that engine in an `interrupted` state. `gt.js` only woke the engine when it was `suspended`, so after Omar came back the song "played" into a frozen engine and made no sound. It also had no way to reload the same song if the phone emptied the song player or dropped the page.

## Fix (demo/gametraq/play/gt.js)

1. Wake the engine on any state other than `running`, inside the player's tap, which iOS requires. This is the one-line root fix.
2. If the phone emptied the song player, KEEP PLAYING reloads the same song and seeks to where it was.
3. The song and its position are kept in sessionStorage. If the phone drops the page and reloads it, RESUME picks the same song back up at the same spot.
4. If the engine was closed for good, a new one is built and the same song carries on.
5. Also from issue 13 (Omar's call, "Lead with Bah, Humbug"): no game opens on December Different. Tic-Tac-DMV and Monument Skies now open on Bah, Humbug, with December Different second.

## Proof (`node proof.js <repo-root> [away|openers|all]`)

Phone 390x844, dark, touch taps, and an analyser on the speaker output. The test browser loads the site straight from disk, with no web server. Chromium has no `interrupted` state, so the script copies Safari's: the page goes hidden, the engine freezes and reports `interrupted` until the page resumes it, and the song player is paused.

Three cases, in Memory Match and Tic-Tac-DMV, each starting with a real tap on the Velvet Curfew link:
- A: engine interrupted
- B: engine interrupted and song player emptied
- C: page dropped and reloaded

**Before (main 8f86cae): 6 of 6 fail.** Engine stuck on `interrupted`, the song skipped, or it restarted from 0.

**After: 12 pass, 0 fail.** The same song plays again at the same spot, the engine is `running`, and the level is about 0.08.

**First songs:** 19 of 21 games are unchanged from main. Only Tic-Tac-DMV and Monument Skies changed, from December Different to Bah, Humbug, with December Different next. No game opens on December Different. In the Pocket has no music, same as before.

See `results.txt` and `shots/`.

**Not proven:** a real iPhone with the real Apple Music app. That needs a tap on Omar's phone.
