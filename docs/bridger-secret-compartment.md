# Bridger's Secret Compartment: Badge Scanner v2 + Gear Works 1 to 3

Issue 13, SCTV JOB SET comment 7647587681 and Gear Works job comment 7647506608. Demo only, nothing live.

## Mission One · In Space

Open `/demo/bridger/` and choose **Builder**. Mission One starts at Water Pipe Puzzle, runs through the three original Gear Works levels, then continues to Element Mixer Lab, Potion Lab, Bridge Test, Morse Code Signaler, and Symbol Code Maker. The map also lets you replay any station. Mission progress and the games' notebooks are stored in that browser.

The launch order and game designs follow [the seven-game brief](https://github.com/serieschroniclestv-hub/ramo-works-site/issues/13#issuecomment-7649003946). The first connection slice addresses [the scanner-to-portal recheck](https://github.com/serieschroniclestv-hub/ramo-works-site/issues/13#issuecomment-7650653514).

### Try the scanner connection

Run `node services/bridger-demo/server.js` from the repository root. Open `http://127.0.0.1:3000/demo/bridger/scanner/` and `http://127.0.0.1:3000/demo/julie-portal/#bridger` in separate browser profiles. Use a demo name at the door, then choose **Cleared** or **Not Cleared**. The portal receives the activity. A **Not Cleared** event lights the portal indicator until Julie marks it seen.

The relay holds synthetic events in memory for the preview session. Game progress, badge verification, and the Family Radio practice inbox use browser storage.

## Original scanner and Gear Works demo

Pages:
* `demo/bridger/` compartment home with two tiles: DOOR and BUILDER
* `demo/bridger/scanner/` Badge Scanner v2 (the door)
* `demo/bridger/gearworks/` Gear Works levels 1 to 3

No analytics script on any of these pages (child privacy). Everything is stored on the device in `localStorage` under `bsc.v1.*`. No network calls.

## Scanner: locked decisions

| Locked decision | How it is built | Proof |
|---|---|---|
| Badge made before arrival | Julie's panel, Club members, Badge: prints or shows the badge card | 08 |
| Club ID + secret symbol inside the QR, no personal details | QR text is `BSC1|HQ|<member no>|<symbol>|<signature>`. No name, no photo. The signature is ECDSA P-256 over the first four fields | 02, 08 |
| Camera auto-detects, no SCAN NOW button | Camera runs on open and checks a frame every 140 ms (BarcodeDetector if the browser has it, else bundled jsQR) | 01 to 02 |
| No scan in/out toggle | Door keeps who is inside; screen says "wants to come IN" or "is heading OUT" | 02, 05 |
| Machine checks symbol, Bridger taps CLEARED / NOT CLEARED | Signature + symbol checked on device, then two big buttons | 02 |
| ~30 s no answer = PLEASE WAIT | Timer 30 s (`?wait=4` shortens it for testing only), door shows PLEASE WAIT, red light for Julie, buttons stay usable | 03 |
| Wrong badge = short LOW tone, never a buzzer | 196 Hz sine, 0.35 s. Calm amber screen | 06 |
| Julie controls volume | Grown up panel slider and Mute; shared with Gear Works | 07 |
| Door lamp glows the member's color | Lamp takes the member color on detect and on CLEARED | 02, 04 |
| Every cleared scan earns a star | Star count in the corner, chime, shared with Gear Works | 04 |
| Manual fallback | "No badge? Pick a name" grid, and automatic when there is no camera. Marked "Picked by hand" | 09 |
| Offline verification on device | Member list and public key on device; verification is local | 02, 06 |
| Every event in Julie's portal Bridger area, red light when needed | Grown up panel (hold the lock 2 s) lists every event; PLEASE WAIT, NOT CLEARED and wrong badge get a red light and a red dot on the lock | 07 |

## Gear Works: spec

| Spec | Built |
|---|---|
| Wooden board, own art and own layouts | Yes, nothing taken from Crazy Gears |
| Parts tray, drag and drop, snap to peg with soft click | Yes |
| Wrong spot slides back gently, no penalty sound | Yes; test confirms 0 sounds on a wrong drop |
| RUN lights up only when the train is right | Yes |
| L1 two gears + rod opens a zipper | Yes |
| L2 gears + chain rings a bell | Yes |
| L3 gears + chain + hooks pull the screen down | Yes |
| No timer, no score, no losing | Yes |
| Star + happy chime, volume control | Yes |
| One screen, no scrolling, fat targets | Phone 390x844, iPad upright and sideways: no scroll |

## Not done / limits (say so plainly)

* Demo signing key lives on the same device as the door. For live, the key stays on Julie's phone and the door only gets the public key.
* One device: door view and Bridger's buttons share a screen. If Bridger answers from his own device, that needs a small server link.
* Julie's real portal (private repo `julie-command-center-`) does not read this log yet. The events sit on this device under `bsc.v1.log`.
* Tested in Chromium at phone and iPad sizes with a fake camera feed of real signed badges. Not yet tested on a real iPhone, real camera, or Safari audio.
* "Bridger's Secret Compartment artifact" and Ray's `GEARS-GAME-DESIGN.md` / SPEC were not reachable from GitHub; built from the issue comments.

## Fix pass 1 (2026-12-12): Codex review 1 of 2 (7649610116) and Duet proof (7649513244)

Locked decisions unchanged. Retest: 92 of 92 checks pass in Chromium at 844x390, 390x844, 375x667, 820x1180 and 1180x820, fake camera, 0 page errors. Screenshots: `docs/qa/bridger-2026-12-12/fix/` when pushed.

| Fail | Fix |
|---|---|
| Badge held in view reopened a checkout review ~4 s after CLEARED | A badge just handled is ignored until it has been out of view 1.5 s in a row (one missed camera frame doesn't count). Door says "Take the badge away, then show it again". A wrong badge held in view now plays its low tone once, not every 4 s |
| Events never reached Julie's portal | Julie's portal (`demo/julie-portal`, same site) has a Bridger section that reads the door log live: waiting count, stars, who is inside, today's events, full activity, club members |
| No red light in Julie's portal | Red dot on her Menu button and the Bridger menu item while anything needs her. "Mark red lights seen" in the portal clears the door's red dot too, and the other way round |
| Second finger mid-drag hid the first part | One part at a time; a second touch is ignored. A cancelled touch, or leaving the app mid-drag, slides the part back |
| Level 3 ended with PLAY AGAIN | The screen comes down to "Next puzzle is ready" and NEXT PUZZLE. Levels 1 to 3 are unchanged; level 4 on brings the same three machines back with new gear sizes and angles |
| Phone sideways: home scrolled, BUILDER cut | Tiles side by side |
| Phone sideways: scanner scrolled, tiles hidden, lamp on the title | Lamp gets its own column; each screen is two columns; 4 name tiles in one row |
| Phone sideways: Gear Works board ~75x95 | Board takes the full height on the left (306x374), tray and RUN on the right |
| Grown-up panel scrolled; slider 40 px | Tabs (Activity, Members, Sound, How); activity pages Newer/Older sized to the screen; slider 48 px with a big thumb |
| Polish | Red "0" bubble gone; L3 rope stays on the board; log says the real wait time; short phones (SE) fit |

Still open: Julie's portal sees the door only on the same browser/device (shared storage). Door on Bridger's iPad and portal on Julie's phone needs a small server link. Real iPhone camera, Safari audio still unproven.
