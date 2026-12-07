# Vercel preview (protected) — Des portal

Project `des-portal-demo`, root directory `demo/melanin`. Preview deployments only; Vercel deployment protection (sign-in) stays ON. Nothing on ramoworks.com or any live path.

- `api/guide-chat.mjs` answers the portal's chat questions with OpenAI (default `gpt-4.1-mini`, override with `OPENAI_MODEL`). It uses the `OPENAI_API_KEY` already stored in the project (preview scope).
- Guards: runs only when `VERCEL_ENV=preview`; same-origin JSON only; max 12 messages, 1,500-character question, 500 output tokens, `store:false`, no retries; per-instance cap `DES_CHAT_LIMIT` (default 200). Kill switch: set `DES_CHAT_DISABLED=yes`.
- Errors return the provider's HTTP status and error code (never the key) so a failed test can be reported exactly.
- Mock tests, no API cost: `node --test vercel-smoke.test.mjs`.
- Not production-ready: real customer use still needs per-client sign-in and durable usage limits.

- 2026-12-07: fresh commit at Omar's request. The earlier preview deployment was blocked while the Vercel project was paused, and Vercel will not redeploy a blocked deployment ("try again from a fresh commit") — this commit is that fresh start. Code is otherwise unchanged from the verified repair.
