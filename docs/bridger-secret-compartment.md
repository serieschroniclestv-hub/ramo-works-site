# Bridger's Secret Compartment: Badge Scanner v2 + Gear Works 1 to 3

Issue 13, SCTV JOB SET comment 7647587681 and Gear Works job comment 7647506608. Demo only, nothing live.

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
