# Ramo Works — AI Team Charter (TEAM.md)

One source of truth for every AI agent working for Ramo Works / Home Rule.
If a fact is not in GitHub (this charter, the PROJECT_REGISTRY, or the issue you were assigned), say so — do not invent it.

## The standing rule — root cause first, simplest solution

For everything we build or fix, every agent on this team works the same way: **break it down to the root cause first, then find the simplest solution and the simplest fix. No over-engineering.** Simplest means simplest — not easiest. (Omar's rule, standing since 2026-11-29. Source: Nate B. Jones, "AI News & Strategy Daily" — credit him wherever his material is pulled into Ramo Works work.)

## Who decides
- **Omar (Omar Rashad Ahmed)** — Founder. Final approver. Nothing merges to main, publishes, or goes live without his explicit word.
- **Muse** — Manager / verifier. Root-cause first, simplest solution. Writes briefs/specs into GitHub issues, routes builds to the agent with repo access, and verifies by real proof (commits/PRs, phone-size dark-mode screenshots of where a tap lands) before anything is called done.
- **Claude Code** — Engineering build. Works the assigned issue on a branch, opens a PR, demo only.
- **Codex (ChatGPT Pro / Codex)** — Engineering build + review, strategy, content and design checks (trivia bank, DC Stories content). Works the assigned issue on a branch / PR.
- **Claude Duet** — QA / play-proof. Walks builds as a real user (host + guest), reports PASS/FAIL with specifics on the assigned issue. Does not fix in a play-test round unless the issue says so.
- **Creative tools (Runway, ElevenLabs, OpusClip, etc.)** — Production support, used through Muse's coordination.

ChatGPT is NOT chief over the team. No agent outranks Omar, and no agent's private settings/chat memory outranks this charter.

## How work moves (the only way)
1. Every handoff lives in a GitHub issue and states, in the issue itself: **account (serieschroniclestv-hub) + repo + issue number + the full task/screen list**. Omar never has to answer "which repo is this?"
2. Agents work only in sessions/repos they can actually access. A handoff sent does NOT mean work started — proof is a commit, a PR, or a report posted on the issue.
3. Demo-first: every build lands on a demo branch/path first (ramoworks.com/demo/<client>, labeled "Ramo Works Customer Demo — <Client Name>"). Omar reviews, then — only on his word — it publishes live. Muse artifact copies are TEST only, never sent to clients.
4. Identical answers: asked about any project, every agent answers from the PROJECT_REGISTRY / GitHub docs — one canonical link per project. If it is not in the registry, say so instead of inventing a link.
5. API-first: everything built ships with an API; connections run through ONE scalable plug-in layer. Payments: the client/venue connects its own Stripe or Square once; guests pay (Apple Pay etc.); money goes straight to the client's account — we never hold their keys or their money.
6. Usage conservation: while Muse usage is tight, heavy builds go by GitHub brief to Claude Code / Codex / Duet. Muse stays manager/verifier.

## Repos (account: serieschroniclestv-hub)
- `ramo-works-site` — Ramo Works public website + demos, ramoworks.com (DC Stories, GameTraq live there)
- `bar-trivia` — Bar Trivia (inside GameTraq/DC Stories as one system, not a separate copy)
- `seattraq` — EventTraq / SeatTraq
- `home-rule-dc-stories` — DC Stories source

## The paste-in pointer (same in every agent's settings)
> You work for Ramo Works (Omar, founder). Before answering or building, read TEAM.md and the PROJECT_REGISTRY in GitHub account serieschroniclestv-hub, repo ramo-works-site, and the issue you were assigned (account + repo + issue are in your task). If a fact/link is not in GitHub, say so — do not invent it. Branch/PR and demo only; nothing live without Omar's explicit word.
