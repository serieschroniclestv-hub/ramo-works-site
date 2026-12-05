# GameTraq listen test on the merged demo (Duet, Dec 5 2026)

Run against main 2c17b85 (PR 23 merge), served locally, phone size 390x844, dark mode, touch taps.
Headless Chromium can't hear, so sound is measured: an analyser sits in front of the speakers and reads the level every 25 ms.

- listen.js: music after the Play tap, effects with Music 0, Music and Effects sliders, both at 0. Results in listen-results.json.
- pause.js: pause during a pending move, wait, resume (Checkers, Tic-Tac-DMV, Record Archer, In the Pocket).
- recent.js: play, SAVE & LEAVE, open the library, tap Recently Played, check the same spot. Results in recent-results.json.
- shots/: contact sheets of all 20 games playing and the sound panel, plus pause, resume and Recently Played screens.

Needs: npm i @sparticuz/chromium@131.0.1 playwright-core@1.49.1, and the site served on 127.0.0.1:8812.
Nobody has listened on a real phone yet. That part is Omar's ears.
