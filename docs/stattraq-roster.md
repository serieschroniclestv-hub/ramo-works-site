# StatTraq roster drop-in (for Codex's roster expansion)

Issue #13. Necole's StatTraq page (`demo/nicole/`) loads `demo/nicole/roster.json` on open, if the file exists. No code change is needed to add athletes: commit the file on a branch, open a draft PR, and Duet proofs it.

## Rules the loader enforces
- Every record needs `id`, `name`, `sport`, `source`, `tier`, `cols` and at least one season. A record missing any of these is **skipped**, never guessed.
- `tier` is one of `verified`, `sourced`, `community` (Omar, Dec 10):
  - **verified**: official league feed, or two agreeing sources (MLB Stats API, NHL API, league-published tables).
  - **sourced**: one named public source, cited on the card (API-Football, football-data.org, balldontlie, Sackmann datasets).
  - **community**: crowdsourced (TheSportsDB, Wikidata). The page tells Necole to check before citing.
- An `id` that already exists on the page is skipped (no duplicates, no overwrites).
- New sports appear in the Sport picker automatically (Tennis, Hockey and so on).
- No invented or SAMPLE athletes. A number that can't be sourced is left out.

## Shape

```json
{
  "athletes": [
    {
      "id": "unique-lowercase-id",
      "name": "Full Name",
      "g": "W",
      "sport": "Soccer",
      "level": "pro",
      "tier": "sourced",
      "source": "football-data.org (free tier)",
      "sourceUrl": "https://www.football-data.org/",
      "pulled": "December 10, 2026",
      "meta": "Forward · Club name",
      "cols": ["Goals", "Assists", "Shots"],
      "prod": "Goals per season",
      "seasons": [
        ["NWSL", "2024", 24, null, 11, 4, 52, false]
      ]
    }
  ]
}
```

`prod` is optional: when it's missing the page uses the first stat column plus " per season" (fix for Duet's PR 52 crash, Dec 10).

Each season row is `[level, year, games played, possible games (or null), stat 1, stat 2, stat 3, injury-shortened true/false]`. The three stats line up with `cols`. The first stat drives the career chart and the peak, so put the main production number first. `g` is `"W"` for women's competition and can be left out for men's. `possible games` feeds Durability. For basketball, football, baseball and soccer it can be `null` (the page uses the league's season length). **For any other sport it is required**, and a record without it is skipped. Tennis has no fixed season length, so tennis durability needs a definition first (for example, matches played out of matches in events entered). That's Omar's call; until then, flag tennis in the report rather than inventing a denominator.

## Depth tiers (Omar, Dec 10)
- Top ~100 to 150 athletes: full season-by-season rows.
- Everyone else: roster-level records are fine (one row per season with the career totals the source gives), still with a source and a label.

## First roster load (Claude Code, Dec 10)
`demo/nicole/roster.json` now holds **150 women's soccer players**, all labeled **Sourced**, from StatsBomb Open Data (https://github.com/statsbomb/open-data): FA WSL 2018–19, 2019–20, 2020–21, 2023–24 and NWSL 2023.
- Goals = shots with outcome Goal (no shootouts, no own goals). Assists = passes marked goal assist. Shots on target = Goal, Saved, Saved To Post. Games = matches where she's in the lineup with a position.
- Possible games = matches her club played in that data. Coverage: 2018–19 has 107 of 110 matches and 2020–21 has 131 of 132, so a few totals can be one short of the official record (Miedema 2018–19 shows 21, the official count is 22). That's why these are Sourced, not Verified.
- Goalkeepers are left out (goals and assists say nothing about them). Players need 15+ games across these seasons. Top 150 by goals x2 + assists.
- Injury flags aren't in this source. Each record carries `"injuryData": false`, so the page shows a dash and "not in this source" instead of a zero.
- StatsBomb's terms ask for attribution with their logo on public use. The source line names them; their logo is not on the page yet. Omar's call before Necole sells it.
- Build script: `docs/stattraq-roster-build.py` (rerun it against a StatsBomb checkout to regenerate).
- Still for Codex: NBA, WNBA, MLB, NHL feeds (not reachable from this session), and tennis once Omar defines tennis durability.
