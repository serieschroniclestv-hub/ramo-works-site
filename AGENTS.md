# Agent rules for ramo-works-site

Read this before doing anything in this repo. It applies to every agent: Claude Code, Muse, Duet, and anyone else.

## 1. Read the boards first

Before starting work, read the **latest comments** on both boards, newest first:

- ramo-works-site issue #4: https://github.com/serieschroniclestv-hub/ramo-works-site/issues/4
- seattraq issue #47: https://github.com/serieschroniclestv-hub/seattraq/issues/47

These boards are the work queue and the record of Omar's decisions.

- The most recent **HANDOVER** comment sets the queue order. Work it top-down.
- When two decisions conflict, the newer one wins. Omar's own words beat anyone's summary of them.
- Don't redo work that a comment says is in flight on another branch. For example, the pause and freeze fixes belong to `claude/gametraq-pause-button`.
- When a job is done, post on the board: commit SHAs, what changed, how it was verified, and what is still owed (for example, the owner's phone play test).

## 2. Who decides and what ships

- **Omar is the only publish button.** Nothing goes live without his word.
- **Work on the demo first.** Build on the demo path (`demo/...`, served at ramoworks.com/demo/...). Play-check it. Change the live path (`gametraq/...`, ramoworks.com/gametraq) only after Omar says yes.
- **Proof means really playing it.** Play or tap-test every fix on a phone-sized screen; reading the code isn't enough. A tile or button that doesn't land where it says doesn't ship.
- **Don't send email on anyone's behalf** unless Omar asks for that specific message. Drafts in Omar's mailboxes stay drafts.
- **Other agents push to main too.** Re-read each file at the current HEAD right before you change it. One push was once based on stale files and silently dropped another commit's work (`5a1ee8f8` over `24d08df`). Check your diff contains only your change.

## 3. Sponsors

- **No sponsor tiers yet.** Don't add tier badges or tier wording ("Preferred", "Premier", and so on) until Omar assigns tiers himself. None are assigned today.
- **Label the sponsor row plainly** "Sponsors", and mark demo placements as demo slots. Partner intent, such as BBB Pickleball, is not a signed sponsor. Home Rule is not its own sponsor.
- **No featured sponsor above the game picker.** An unassigned partner doesn't get top billing over the games.
- **Easy Day:** keep the Easy Day banner and its campaign link exactly as they are. That link runs the free-gummy and dispensary campaign, which is tracked for the discount and the Home Rule fee. Don't reroute it, wrap it in a card, or relabel it.
- **Every other sponsor logo** opens that sponsor's own website, either directly or through a short card first.
- **Logos inside games are expected** (see "Sponsor logos inside every game" on issue #4). Don't remove them.

## 4. GameTraq game standards (every game)

1. **Fits one phone screen.** No black void, no scrolling while playing, and the screen stays still (`touch-action:none`, `overscroll-behavior:none`).
2. **Controls:** one big thumb pad, centered low, only in games that move or steer. Tap-only and turn-based games get no pad, and controls never fight each other. DC Street Racer gets the pad too.
3. **Controls stay clear of the phone's bottom browser bar:** safe-area inset plus about 90px.
4. **Lives:** 3 lives where lives apply.
5. **Score** sits on the game board itself, not in a separate bar above it.
6. **Pause:** no permanent Restart button. Pause by tapping the score area or the screen. The visible pause button merges only with the freeze fixes. Play Again shows only at game over.
7. **Music and sound** sit behind one small toggle.
8. **Resume:** leaving mid-game and coming back resumes exactly where you left off.
9. **How-to:** every start screen shows a short how-to, the goal, and Easy/Hard levels.
10. **Back arrow:** a top-left back arrow on every screen goes to the main GameTraq page (`/gametraq` or `/demo/gametraq`) and saves first.
11. **Sponsor logos** appear inside gameplay.

## 5. GameTraq structure

- **The shared shell** is `gametraq/play/gt.js` and `gt.css` (each has a demo twin). A shell change lands on all of those games at once, so treat it carefully.
- **One full-screen version per game,** under `play/` or `new/`, listed in the `GT_CANON` table. Don't put playable copies inside pages or embed games in frames.
- **Shelf tiles** (the game picker) use GameTraq's illustrated tile art (`gametraq/tiles/`) with the game's DC name on the art and a big Play button. Real photos belong inside the games only.
- **The dashboard** (`#gtdash`, `dash/`) is design-frozen. Don't restyle it. The dashboard redesign hasn't started.
- **Sign-in is shared** between DC Stories and GameTraq through `hr.session`. Don't add a second sign-in.
- **Poker** follows Omar's v5 rulings in the games build handoff.

## 6. Accounts

- This repo and seattraq belong to the **serieschroniclestv** GitHub account (`serieschroniclestv-hub`). Home Rule is the client.
- Before acting, say which account the work needs: **serieschroniclestv** or **Home Rule**.
