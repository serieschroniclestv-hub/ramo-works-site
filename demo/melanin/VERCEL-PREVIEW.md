# Vercel preview gate

Stacked on draft PR #25; no change to main or live DNS. The project root for a future deployment is demo/melanin. Existing static UI remains unchanged. This first server-side bridge supports an operator-only, fixed sample prompt; it does not yet enable customer chat or publish anything.

- Vercel preview already has OPENAI_API_KEY stored as a sensitive variable.
- DES_SMOKE_ENABLED defaults to off. Before a paid test, review the exact commit and private deployment protection; configure a separate strong DES_SMOKE_TOKEN as sensitive, preview-only. Never commit or expose that token.
- Run exactly one operator POST to /api/guide-chat using the bearer token, application/json and {"confirm":"RW-PILOT"}. Never auto-retry. Disable the gate after the attempt, including failures. Per-invocation bounds are not a global quota; this is not a customer-facing or durable one-use gate.
- Real client chat requires verified authentication, durable per-client quota/rate limits, and an origin/CSRF strategy before using the existing browser route.
- Run node --test vercel-smoke.test.mjs for mock tests; no API expense. Review provider model access and billing before the authorized live smoke test.
- TEAM.md and project registry were not located; do not merge or publish until coordination is resolved.
