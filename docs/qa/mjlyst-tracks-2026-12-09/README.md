# GameTraq: MJLYST tracks (issue 13, 2026-12-09)

Claude Code. Demo only, nothing merged or live.

## What changed
- **Two new MJLYST tracks:** "Bah, Humbug" and "December Different". These are the original MP3s from Omar's Series Chronicles Drive (~205 kbps), not re-encoded. They're now in `demo/gametraq/play/assets/music/`.
- **Playlist order:** the playlist goes from 9 to 11 tracks, with Bah, Humbug **1st** and December Different **2nd**. The first two games on the shelf open on them: Memory Match on Bah, Humbug and Tic-Tac-DMV on December Different.
- **Credit:** these two tracks only show **MJLYST**. Every other track still says **Various Artists**.
- **Album link:** the ♪ sound panel shows "Velvet Curfew on Apple Music ↗", which links to https://music.apple.com/us/album/velvet-curfew/6807357832 and opens in a new tab so the game stays put. On an iPhone, that link normally opens the Apple Music app. The Now Playing card that floats over the game shows "MJLYST" but has no link, so a tap mid-game can't leave the game.

## Listen check: 18 pass, 0 fail (`listen.js`, phone 390x844, dark, touch taps)
An analyser is tapped onto the speaker output, so "audible" means real signal, not just a flag. The check confirmed:
- The page is silent before Play.
- After Play, Memory Match plays Bah, Humbug and Tic-Tac-DMV plays December Different, both audible.
- The card and the panel both credit MJLYST.
- The link has the exact album URL and opens in a new tab.
- Music 0 + Effects 0 gives total silence.
- Word Hunt still says Various Artists with no link.
- There are no page errors.

**Not proven here:**
- music.apple.com is blocked from the build container, so the check stubbed that page. The real hand-off to the Apple Music app needs a real iPhone.
- The audio was checked in headless Chromium, not by ear on a phone.

**Found, not caused by this change:** in Tic-Tac-DMV, the "Did you know?" tip covers the Now Playing card.
