# StatTraq fix pass + premium terminal QA (2026-12-10)

Branch `claude/13-stattraq-fix-pass`, built on main with PRs #45 and #46 replayed on top (they were built on an older copy of the page).

Phone taps at 390x844 with touch (`st_tap.py`): 25 of 25 pass.
- 11 unknown names resolve to nobody: Patrick Ewing, Tom Seaver, Ken Griffey Jr., James Harden, Seth Curry, Tom Hanks, Bronny James, Clark Kent, Cal Raleigh, Caitlin Brown, Steph Johnson.
- 14 real names still resolve.
- Search, Compare, Reports and portal Ask all say "Not verified" for an unknown name, and none of them substitutes another athlete.
- No sideways overflow on load, after opening a career, or at the end. The compare charts stay inside 390px.
- The pickers filter by level, sport and men's/women's, and the old button rows are gone.
- The menu opens, the X closes it, and the links land just below the header.
- The sign-in prefill is necole@. All 6 portal chips answer. Every button is at least 44px, including the Connect buttons.
- The footer lockup is present. The injury and projection views render. No page errors.

Also checked: projections say how many seasons they actually averaged (Clark and Whitaker: 2), cross-sport projections read Low, and the career arc for Brady and Messi fits the phone.

Not done: a real phone.
