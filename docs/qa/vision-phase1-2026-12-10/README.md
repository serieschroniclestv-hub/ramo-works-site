# Vision-first funnel, Phase 1 QA (2026-12-10)

Page: `demo/vision/` (demo only, noindex). Spec: issue #13 comment 7575937818.

- Logic (node): 13 of 13 pass. Ask-backs match the topic, cap at 3, portal and deck questions appear when picked, email check, brief shape.
- Phone taps (390x844, touch), light and dark: 62 of 62 pass. Every step's required-field guard, the back-and-forth with chat history and Back, typed answers, style pick, consent, the confirm screen's 30-minute line, brief JSON, Rush and Make it mine toasts, the RaCaL link, HTML escaping in the preview, 44px buttons, and no page errors.
- Extra path: a barber with a website only gets "How do people book you today?", then the one-thing question, and the hero button reads "Book a time".
- Not proven: a real-phone tap-through.

Known: the shared support strip (`demo/assets/rw-support.js`) still shows the placeholder faces Omar rejected on Dec 9. That's the separate faces queue item, not this page.
