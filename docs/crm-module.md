# CRM module (Book of Business): drop-in guide

Issue #13, job comment 7587389474 (size changed to 100 records in 7587440206). Path: `demo/crm/`.

It's built from Garrett's book-of-business pattern, generalized: any customer's contacts, not just tenants.

## Files
- `demo/crm/index.html`: the module. One page, no build step.
- `demo/crm/people.json`: **the only file a customer changes.** Replace it and the page reads it as is.
- `demo/crm/ramo-works-logo.png`: footer lockup. It's the real Ramo Works logo, cut from the approved RaCaL card.
- `demo/crm/og.jpg`: the link preview card.

## people.json
```json
{
  "org": "Book of Business",
  "me": "Omar",
  "today": "2026-12-10",
  "features": { "crm": true, "reports": true, "search": true, "addNotes": true, "export": false },
  "people": [
    { "id": "p001", "name": "Full Name", "email": "", "phone": "", "city": "",
      "tags": ["Customer"], "status": "Active", "owner": "Omar", "created": "2026-03-02",
      "marks": [ { "t": "Call", "d": "2026-11-20", "n": "What happened", "by": "Omar" } ] }
  ]
}
```
- **Status** is one of: Active, Follow up, New lead, Waiting on them, Inactive.
- **Mark kinds** (`t`) are: Call, Email, Text, Meeting, Note.
- **`today`** fixes the date the numbers are counted from. Leave it out and the page uses the real date.
- **`features`** is the plan lock, the same idea as `FEATURES` in the other portals.
  - A locked tool stays visible with "Not in your plan. Ask Mo Sales to unlock."
  - `crm:false` locks the whole module.
- The 100 records shipped here are internal test records: 555 phone numbers and example.com emails. The page itself has no demo wording.

## What's in it
- **Shell:** the Ray Support · Mo Sales strip at the top (initials only, no faces), a collapsible left menu, the dark house look, and the footer lockup with the logo image.
- **Find people:**
  - One people picker: a searchable sheet that finds people by name, email, phone digits or city.
  - Status, Tag and Owner filters, which are also pickers. There are no native selects.
  - The list shows 25 at a time with Show more, so the layout is the same at 25 records or 100 (or more).
- **Record drill-down:**
  - Call and Email buttons, and the full timeline.
  - Add to the timeline: the text is escaped, so markup shows as text.
  - Status can be changed right in the list or on the record.
- **Any stat runs as a report:** on a record, Status, Owner, Last contact, Touches, City, Added and each tag open a report with that value highlighted.
- **Reports:** 11 reports in collapsed groups (People, Activity, Pipeline), plus a person report and a type-your-own box. Each one has a headline, a chart, why it matters, and Print (the print view shows only the report).
- **Activity log:** narrows to one person (picker) and one kind.
- **Search:** "Are you looking for…?" across people, notes, tags, reports and pages, with typo suggestions.
- **Tracking:** the analytics tracker is on the page (`data-product="crm"`).
  - Its footer notice reads "Visit analytics" through the new optional `data-notice` attribute on `rw-analytics.js`.
  - Every other page keeps "Demo analytics" unchanged.

## Proof
`python3 docs/qa/crm-2026-12-10/proof.py http://127.0.0.1:8765 [chrome]` runs from the repo root with a static server. It checks at 390x844 with touch, at 100 records and again at 25.
