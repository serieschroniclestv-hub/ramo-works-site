## Claude Code fix pass: PR #55, Badge Scanner v2 + Gear Works (Codex 7649610116 + Duet 7649513244)

Pushed to `claude/13-bridger-scanner-gearworks` (the branch PR #55 was already on). Draft. Nothing merged, nothing live, nothing sent to Julie. All locked decisions in 7647587681 and 7647506608 unchanged.

Retest: 92 of 92 checks pass, 0 page errors. Chromium, controllable fake camera, at 844x390, 390x844, 375x667, 820x1180, 1180x820. Gear Works levels 1 to 3 also dragged and run with the phone sideways.

### Codex fails
| Fail | Fix | Retest |
|---|---|---|
| Badge left in view reopened a checkout review ~4 s after CLEARED | A badge just handled is ignored until out of view 1.5 s in a row; one missed frame doesn't count. Door says "Take the badge away, then show it again" | PASS: held 12 s, no review; 0.3 s dropout no retrigger; away 2 s then shown = "is heading OUT" |
| Events don't reach Julie's portal | `demo/julie-portal` (same site) has a Bridger section reading the door log live: waiting on you, stars, inside now, events today, activity, members | PASS, incl. live update without reload |
| No red light in Julie's portal | Red dot on her Menu button and the Bridger menu item; Mark seen clears door and portal both ways | PASS |
| Second finger mid-drag hid the part, RUN stuck | One part at a time, second touch ignored; cancelled touch or leaving the app slides the part back | PASS |
| Level 3 ended with PLAY AGAIN | Screen comes down to "Next puzzle is ready" + NEXT PUZZLE. Levels 1 to 3 unchanged; level 4 on = same machines, new gear sizes and angles | PASS: 1, 2, 3, 4, 5 |
| Doesn't fit a sideways phone | See Duet 1 to 3 | PASS |

### Duet fails
1. Home sideways: tiles side by side. PASS
2. Scanner sideways: lamp in its own column, two-column screens, 4 name tiles in one row, lamp clear of "Who is here?". PASS on all door screens
3. Gear Works sideways: board 306x374 (was ~75x95), tray and RUN on the right. PASS
4. Grown-up panel: tabs, activity pages Newer/Older, no scrolling; slider 48 px. PASS at all 5 sizes; badge card fits sideways too

Polish: red 0 bubble gone; L3 rope stays on the board; log shows the real wait time; SE size phones fit.

### Still open
* Portal sees the door only on the same browser/device (shared storage). Door on Bridger's iPad + portal on Julie's phone needs a small server link. Not built.
* Emulated Chromium only. Real iPhone camera and Safari audio unproven.
* Full Bridger section job (7649233683) not built here; this adds the door feed and red light it builds on.
* No TEAM.md in ramo-works-site; worked from issue 13 comments.

NEXT: Duet — recheck PR #55 at the fix-pass head on phone upright/sideways and iPad upright/sideways: your 4 fails, Codex's 6, and Julie's portal → Bridger (red dot on Menu, clears both ways). Keep Julie's review pack with Omar. Codex review 2 of 2 can run alongside.
