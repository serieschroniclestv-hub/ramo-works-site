# GameTraq nav fix + shared tracker: local proof (issue #13)

Run 2026-12-06 with Playwright at 390x844, dark mode, against this branch served locally, with the collector running locally (services/rw-analytics, test key). Tags claude-test, claude-test-2 and claude-test-direct are TEST DATA.

```
PASS play link hops to home games, tag kept: http://127.0.0.1:8000/demo/gametraq/?to=claude-test#games
PASS ?to= tag picked up by tracker
PASS no cookie banner on demo
PASS footer disclosure line present
PASS Events collapsed by default
PASS Play a game strip is above Events and on the first screen (top 306px)
PASS one tap opens Events
PASS second tap closes Events
PASS Back returns to same list spot (before 5873, after 5873)
PASS Back from a directly opened game goes to the games list: http://127.0.0.1:8000/demo/gametraq/#games
PASS report page is noindex
PASS report shows claude-test rows marked TEST DATA
PASS report shows breakout opened + played
PASS report shows RaCaL funnel steps
PASS report.json without key is refused (401)
```

Engine regression (demo/gametraq/play/tests/engine-phase1.js): 29 pass, 0 fail. Main before this change: 29 pass, 0 fail.

Collector unit tests: node --test services/rw-analytics/test.js, 2 pass, 0 fail.
