# Ramo Works customer portal

One portal shell for every Ramo Works customer. Each customer gets their own branded portal with an AI assistant that talks and acts like Claude, Muse or ChatGPT. The customer never connects anything: Ramo Works connects and manages their website, email and socials.

Open it at `/demo/portal/?c=<customer-id>`, for example:

- `/demo/portal/?c=sample` is a made-up business that shows every feature.
- `/demo/portal/?c=melanin-pickleball` is the Melanin Portal with Des.

## What the customer gets

| Area | What it does |
|---|---|
| **Main chat** | Talk or type to the assistant. It drafts emails, posts and website changes, answers questions, and saves ideas and goals. It has Stop, Copy, Read aloud, Save idea and Save to Library. |
| **Talk mode** | Tap **Talk** (or the big mic) for hands-free use. It listens, replies out loud, then listens again. It uses the browser's own voice features. |
| **Past chats** | Every chat is kept, searchable, and grouped by space. |
| **Spaces** | Topic folders such as Website, Social, Email or Events. The customer can add their own. |
| **Feed** | Activity from their accounts, plus everything waiting on Ramo, with a status on each item. |
| **Ideas / Goals / Library** | Saved ideas, goals with a progress bar, and links, saved answers and notes. |
| **SOS** | Sends an urgent message straight to Ramo Works. |
| **Settings** | See below. |

**Settings** covers:

- Account
- Connectors: shows each one as connected, being set up, or off, with an **Ask Ramo** button. There is no connect button.
- Notifications
- Appearance: light or dark
- Voice
- Data controls: download or clear their data
- Report an issue

**Rule built into the assistant:** anything that would go out (email, post, website change) is a *draft flagged for Ramo*. Nothing is sent automatically.

## Add a customer

1. Copy `customers/_template.json` to `customers/<customer-id>.json`. Use lowercase letters, numbers and dashes for the id.
2. Fill in:
   - the name and assistant name;
   - the brand colors as `#rrggbb`;
   - the logo: a path or an `https://` link;
   - the website;
   - the connectors, each set to `connected`, `pending` or `off`;
   - the spaces and the suggestion chips.
3. Share `…/demo/portal/?c=<customer-id>`.

## Demo mode vs live mode

- **Demo mode** (`"api": null`): everything runs in the browser. A simple built-in helper answers, and data stays on that device. This is safe to show anyone.
- **Live mode** (`"api": "https://<portal server>/api"`): chats go to the portal server in `server/`. The server:
  - holds the AI key;
  - checks the customer's access code;
  - gives the assistant that customer's profile;
  - writes every outgoing action to `data/<customer-id>/requests.jsonl` for Ramo to approve.

The page only accepts an `https://` or same-site address, and never one taken from the link, so a bad link can't point a customer at someone else's server.

## Running the server (Ramo Works only)

The server needs Node 20 or newer.

```bash
cd demo/portal/server
npm install
node hash-code.mjs                  # type a customer's access code; copy the hash it prints
# put the hash in access-codes.json:  {"customer-id": ["<hash>"]}   (this file is git-ignored)
ANTHROPIC_API_KEY=... PORTAL_ORIGINS=https://ramoworks.com npm start
```

The key is set on the server host only. It never goes in this repo, the page, a prompt or a log, and the server logs no message text or codes.

- **Model:** Claude Opus 5.5, with the API's automatic fallback turned on (`PORTAL_FALLBACKS=off` to disable).
- **Effort:** `PORTAL_EFFORT` (default `medium`).
- **Limits:** 30 chats per 5 minutes per customer, and requests are capped at 256 KB.

**Feed:** drop a `data/<customer-id>/feed.json` file (a list of `{kind, title, body, ago}`) from Ramo's own connections and it shows in the customer's Feed. The assistant reads it as background data, never as instructions.

**Not built yet:**

- The real mailbox, TikTok and YouTube connections that fill `feed.json`.
- A screen for Ramo to approve the queued requests. For now they're in `requests.jsonl`.

## Tests

```bash
cd demo/portal/server && npm test                                   # server, against a fake AI service
cd ../../.. && python3 -m http.server 8766 & node demo/portal/tests/portal.e2e.js   # browser checks
```
