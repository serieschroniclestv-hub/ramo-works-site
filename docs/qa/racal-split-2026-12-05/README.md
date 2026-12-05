# RaCaL: split views + availability editor (proof, 2026-12-05)

Phone 390×844, dark mode, touch taps, Playwright/Chromium, against the files on branch `claude/13-racal-split-views`.

| Check | Result |
|---|---|
| Visitor screen shows any host content (Requests / Accept / "Jamal's view") | No |
| Jamal's screen shows any booking (Book a time / Pick a day / Request this time) | No |
| Support strip collapsed by default, no icon next to "Support" | Yes |
| Visitor MoSales: "Want an account like this?" + Gmail → calendar → done | Yes (button says sign-up isn't open yet) |
| Visitor RaSupport: questions or trouble booking | Yes |
| Jamal MoSales: "How can I help you with any special features or upgrades you would like?" | Yes |
| Jamal RaSupport: help when he's having trouble | Yes |
| Tap Wed on → visitors see Wed with 4 times | Yes |
| Mon set to 12–3 PM → visitors see only Mon 1:00 PM (12 PM busy in demo calendar) | Yes |
| End before start (Fri ends 8 AM) → refused, hours unchanged | Yes |
| Block Thu Dec 10 → visitors see Thu "Off" | Yes |
| Request → Jamal sees it on top → Accept → shows in "Your calendar" | Yes |
| JavaScript errors | None |
| Missing files | `jamal.jpg`, `ray.*`, `mo.*`: not in the repo yet (expected; initials and letter badges show until they are added) |

Screens: `1-visitor` · `2-visitor-mosales` · `3-jamal` · `4-jamal-mosales` · `5-availability-editor` · `6-block-time-off` · `7-visitor-after-edits`
