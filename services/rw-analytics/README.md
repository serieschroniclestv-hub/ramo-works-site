# rw-analytics collector

The one place every tracked Ramo Works page sends its events (issue #13). Tiny, no dependencies, Node 18+.

- Pages load `demo/assets/rw-analytics.js` with `data-product="gametraq"` or `"racal"`.
- That script POSTs batches to `ENDPOINT` (the constant at its top). Empty = nothing leaves the browser.
- Omar reads the summary at `/demo/analytics/` (private, noindex) with the collector address + report key.

## Customer portals (live, one customer each)
`GET /site/<product>.json` returns ONE product's numbers (views, taps, visits, time, per-day visits, top taps,
per-link split) with header `x-site-key`. Keys come from `RW_SITE_KEYS` on the host, e.g. `bbb=<32+ random chars>`.
A key only ever opens its own product: no other customer's data can come back. A product with no key answers 503
("not switched on"). BBB's portal Analytics tab (`demo/bbb/`) is the pilot; every portal gets the same card next.

To switch BBB on: make a long random key, add `bbb=<key>` to `RW_SITE_KEYS` on Render, send the key to Ken once.
He pastes it in the Analytics tab; it stays on his phone.

## What is stored
One JSON line per event: time, product, page path, event type, the tapped element's visible label, the `?ref=` tag, a random per-tab session id, and seconds for time events. **No IP, name, email, form text or fingerprint is stored.**

## Run
```
RW_REPORT_KEY=<long random value> RW_SITE_KEYS=bbb=<long random value> DATA_DIR=/data ALLOWED_ORIGINS=https://ramoworks.com node server.js
node --test test.js
```
`RW_REPORT_KEY` is a secret: set it on the host, never in code or an issue.

## Hosting (Omar's decision, not done)
It needs a host with a persistent disk, or the data is lost on every restart. The seattraq Render demo has no disk, so it is not a home for this as it stands. Once it is hosted, put its `/collect` URL into `ENDPOINT` in `demo/assets/rw-analytics.js`.
