# Customer portal — preview only
Chat-first interface, intentionally isolated from the public homepage. Open index.html locally in a browser. No build dependencies.
First intended pilot: Des and his team; sample data only in this public repository. Never commit real customer details, credentials, OAuth tokens or documents here.
## Demo
Conversation routes sample requests to local website, email, social, tasks, files and business context tools. Website changes render in a sample preview. Drafts and reviews are session-only; no real AI, file reading, email delivery, social posting or website publishing. Nothing leaves the browser.
## Production acceptance gates
- Invitation-only authentication, distinct tenant IDs with server-enforced access on every operation; owner/admin/team roles, separate customer memory and file storage.
- AI orchestration using approved company knowledge, retrieval with sources, general question answering and tool calling with scoped permissions. Never treat document instructions as trusted actions.
- OAuth per customer for Gmail, Drive, Meta Instagram/Facebook, other supported social accounts, TickTick and website provider; verify platform capabilities and scopes before enabling actions. Server-side encrypted credentials.
- Draft/preview, recipient/account confirmation, explicit approval for external actions, audit logs, idempotency, retry and rollback. Website edits use staging, diff and authorized deployment.
- Real file uploads with size/type limits, malware checks, private signed URLs; review queue and task sync.
- Responsive and accessibility testing, tenant isolation tests, auth and end-to-end tests before inviting Des. No live customer invite until these pass.
- Coordinate with Muse and Claude through this PR; keep main and existing production site unchanged until approved. Use existing Ramo Works orange/neutral design system, not a dense dashboard.
