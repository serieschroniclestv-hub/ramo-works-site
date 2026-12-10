# StatTraq legal drafts: review packet for Necole

**Status:** DRAFT for review. Not legal advice from Ramo Works. Not published, not linked from any page, not sent to anyone.
**Issue:** serieschroniclestv-hub / ramo-works-site #13 (Terms and billing research item, addendum comment 7579001664).
**Drafted:** December 10, 2026, by Claude (Ramo Works build team) for Omar and Necole.

## What is in this folder

| File | What it is |
|---|---|
| `terms-of-service.md` | Terms of Service, including subscriptions, the free 60 day newsletter trial, auto renewal, refunds, group licenses and discounts |
| `privacy-policy.md` | Privacy Policy, written to match how StatTraq actually handles data today and what is planned |
| `acceptable-use-policy.md` | Acceptable Use Policy, including the Integrity Watch rules ("For integrity research only. Not to be used for gambling.") |

All three are written in our own words from the features on the board. Nothing was copied from Sports Reference, Stathead, StatMuse, Spotrac or any other site. Omar's competitor screenshots were never in GitHub, so these drafts are built from the descriptions in issue #13, not from those pages.

## Placeholders (not on file, not invented)

Every `[BRACKETED]` item must be filled before anything goes live.

1. `[OPERATOR LEGAL NAME]`: the legal entity that sells StatTraq (see decision 1 below).
2. `[NECOLE LAST NAME]`: not on file.
3. `[CONTACT EMAIL]` and `[MAILING ADDRESS]`.
4. `[GOVERNING STATE]`: drafts suggest the District of Columbia since the team is DC based. Necole to confirm.
5. `[PRICE]` for each plan, and the student and military discount amounts.
6. `[PAYMENT PROCESSOR]`: TEAM.md says the client connects her own Stripe or Square, so the money goes straight to her account. Which one is not yet decided.
7. `[ANALYTICS ENDPOINT HOST]`: the collector for the shared analytics snippet is still a configurable constant.
8. `[EFFECTIVE DATE]`.

## Decisions only Omar and Necole can make

1. **Who is the seller and who owns StatTraq.** Issue #13 (comment "Omar's full direction", Dec 10) says StatTraq is becoming Necole's product, sold under her name, built by Ramo Works. Omar's standing rule is that Series Chronicles owns the tools it builds. These drafts name Necole's business as the operator and Ramo Works as the service provider that builds and hosts it. Ownership of the code itself belongs in a separate build and license agreement between Ramo Works and Necole, not in customer terms. Please confirm.
2. **"Built by an NBA lawyer."** Necole should confirm that using her role in marketing, and running a paid product in this space, fits her employer's outside activity and conflict policies. The drafts include a "not affiliated with or endorsed by any league" line regardless.
3. **Refund window.** Drafts use: cancel any time, no refund for a period already started, full refund if asked within 7 days of a first paid charge. Change to taste.
4. **Renewal notice timing.** Drafts use 7 days before the first paid charge after the trial, and 7 days before each annual renewal.
5. **Age.** Drafts set accounts at 18 and over and keep high school and other minor athlete data out until a separate safeguard review.

## Things the drafts describe that are not built yet

The drafts promise only what is true today or clearly marked as planned. Before launch, each of these needs to exist or the sentence comes out:

- Server side accounts (today the demo saves research in the browser; server accounts are gated on Omar's sign in decision).
- Renewal warning emails and a self serve cancel button.
- Usage monitoring and alerts to Omar for Integrity Watch.
- Account deletion and data export on request.
- A data rights review of every source StatTraq shows (issue #13 says to assess data rights, coverage, cost and API terms before production ingestion).

## Review questions for Necole

1. Is the "not legal advice, not betting advice, not medical advice" language strong enough for how you plan to market it?
2. Integrity Watch: is the line between a documented signal and an accusation drawn where you want it?
3. Are you comfortable with the limitation of liability cap (the greater of what the customer paid in the last 12 months or USD 100)?
4. Any state specific consumer subscription rules you want added beyond the renewal notice and easy cancel?
