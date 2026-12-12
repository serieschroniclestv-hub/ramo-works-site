# Compartment trivia: ages 9 to 10 (US grades 4 and 5)

Data only. Nothing here is wired into a game yet. `questions-grade4-5.json` holds 42 sourced questions in 9 categories.

Each question has: the grade and standard it comes from, 2 or 3 short choices, the answer, a one-line story shown after the right tap, the source that confirms the answer (`src`, `srcUrl`), a picture idea (`pic`) and the station it fits (`station`).

Field names follow `dc-stories/venues-research/new-trivia.json` (id, q, choices, ans, a, story, src, diff, status) so one quiz card can read both sets.

Play rules for any screen that uses it: one question per screen, no timer, no score, no losing. A wrong tap fades that choice quietly and the others stay. A Show me button highlights the right choice. The story line shows after the right tap.

Every distractor is plainly wrong; only the right answers are sourced. A parent should look over the America and DC items before they go to the player.
