# QC report — Nvidia’s CEO Under Oath: “Do You Think Elvis Is Still Alive?”

- Episode: `huang-senate` · Case 012
- Checked: 2026-12-03T18:14:26.757Z
- Runtime: 0:46.80 (46.80 s)
- Result: **PASSED** — 0 critical (blocking) · 42 recommendations · technical checks 25 pass · 3 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/2/0 | 0 | 2 |
| Story | ⚠️ WARN | 2/3/0 | 0 | 8 |
| Retention | ⚠️ WARN | 4/1/0 | 0 | 8 |
| Visual | ⚠️ WARN | 2/3/0 | 0 | 23 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000025333707080] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.claim-status` — Cited claims not verified/interpretation: C02 (allegation).
  - → Verify these claims or stop citing them.
- **minor** `research.inputs.validation-warning` — Validation warning: scene 3 "woman": claim C02 is an ALLEGATION — narration must not present it as proven.

### Story

- **major** `curiosity.none` (0.0–8.0 s) _judgement_ — No open question in the first 8 s — nothing makes the viewer wait for an answer.
  - → Withhold the how/why: state the outcome, not the mechanism.
- **minor** `hook.slow` (cold-open · 0.0–2.8 s) — The hook sentence ends at 2.8 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (who · 9.7–9.7 s) _judgement_ — Loop never closed: So why was he there?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (never · 17.1–17.1 s) _judgement_ — Loop never closed: How can both be true — "He says: “I never provided sensitive or confidential inform…"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (denial · 25.6–25.6 s) _judgement_ — Loop never closed: His answer?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (denial · 26.6–26.6 s) _judgement_ — Loop never closed: What happens after "“It was not a lie.”"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (smuggled · 28.0–28.0 s) _judgement_ — Loop never closed: How can both be true — "But he did concede that computers containing Nvidia chips a…"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (scott · 34.2–34.2 s) _judgement_ — Loop never closed: What lies behind "“The cleanup crew, or the cover-up crew.”"?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 46.8 s against a recommended 55–60 s for 7 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `pacing.wps` (who · 9.7–10.7 s) — Rushed sentence: 5.28 words/s.
- **minor** `redundancy.visual` (never · 17.1–20.7 s) _judgement_ — Narration repeats the on-screen text "I never provided sensitive or confidential information to her." word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `pacing.wps` (denial · 26.6–27.5 s) — Rushed sentence: 5.62 words/s.
- **minor** `redundancy.visual` (denial · 26.6–27.5 s) _judgement_ — Narration repeats the on-screen text "It was not a lie." word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `sentence.passive` (smuggled · 28.0–31.5 s) _judgement_ — Passive voice — say who did what.
- **minor** `transition.weak` (scott · 32.1–33.8 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.
- **minor** `redundancy.visual` (elvis · 37.1–40.2 s) _judgement_ — Narration repeats the on-screen text "Elvis is still alive?”" word for word.
  - → Let the screen show it and the voice add something new.

### Visual

- **major** `visual.static-span` (woman · 11.8–17.0 s) — 5.2 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **major** `visual.repeat-adjacent` (never · 16.9–37.2 s) — 5 consecutive scenes use the "quote" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.
- **minor** `visual.repeat-overall` _judgement_ — The "quote" visual is used in 5 of 10 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.slow-scene` (cold-open · 0.0–5.5 s) _judgement_ — Scene "cold-open" holds for 5.5 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (cold-open · 1.2–4.3 s) — 3.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.slow-scene` (who · 5.5–11.0 s) _judgement_ — Scene "who" holds for 5.5 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (woman · 11.0–16.9 s) _judgement_ — Scene "woman" holds for 5.9 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.narration-mismatch` (woman · 11.2–16.7 s) _judgement_ — Narration in "woman" states place "U.S." that the evidence visual cannot show.
  - → Show what is said when it is said — see the shot plan’s scene suggestions.
- **minor** `visual.caption-speed` (woman · 11.2–11.9 s) — Caption page reads at 23.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-short-page` (never · 17.1–17.5 s) — Caption page shows for 0.44 s (minimum 0.5 s).
- **minor** `visual.caption-speed` (never · 17.5–17.9 s) — Caption page reads at 24.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-short-page` (never · 17.5–17.9 s) — Caption page shows for 0.33 s (minimum 0.5 s).
- **minor** `visual.text-heavy` (warren · 21.0–25.3 s) _judgement_ — Scene "warren" shows 28 words of on-screen text in 4.3 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.caption-short-page` (warren · 22.3–22.6 s) — Caption page shows for 0.31 s (minimum 0.5 s).
- **minor** `visual.caption-speed` (smuggled · 28.0–28.9 s) — Caption page reads at 20 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-speed` (smuggled · 28.9–29.6 s) — Caption page reads at 22.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (scott · 31.8–36.9 s) _judgement_ — Scene "scott" holds for 5.1 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.text-heavy` (scott · 31.8–36.9 s) _judgement_ — Scene "scott" shows 31 words of on-screen text in 5.1 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.repeat-adjacent` (elvis · 36.9–46.8 s) — 2 consecutive scenes use the "kinetic" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.
- **minor** `visual.caption-speed` (elvis · 38.5–39.3 s) — Caption page reads at 24.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (payoff · 40.5–46.8 s) _judgement_ — Scene "payoff" holds for 6.3 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-speed` (payoff · 41.5–42.6 s) — Caption page reads at 21.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.static-span` (payoff · 42.3–45.5 s) — 3.2 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $4 trillion ← C12 |
| Story | Opening | ⚠️ WARN | 64/100 · hook ends 2.8 s (high-energy window met) · "Nvidia’s CEO just got grilled under oath." |
| Story | Structure | ✅ PASS | investigation · 10 role spans · Investigation: roles follow the investigation order in 67% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 35/100 · 6 loop(s), 6 still open at the end |
| Story | Length | ⚠️ WARN | 46.8 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 73/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 95/100 |
| Retention | Clarity | ✅ PASS | 87/100 |
| Retention | Pacing | ⚠️ WARN | 65/100 · 3.08 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ⚠️ WARN | both basis · 2.99 changes / 10 s · longest static 5.2 s · 4 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 6/41 pages above 20 chars/s (max 24.6) |
| Visual | Caption page duration | ⚠️ WARN | 3 page(s) under 0.5 s · one-word pages 2% |
| Visual | Caption safe zone | ✅ PASS | all 41 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "Nvidia’s CEO Under Oath: “Do You Think Elvis Is Still Alive?”" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: nvidia, ceo, oath · with payoff: oath |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (51/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (1 warnings) |
| Inputs | Validation warning | ⚠️ WARN | scene 3 "woman": claim C02 is an ALLEGATION — narration must not present it as proven. |
| Research | Claims used on screen | ⚠️ WARN | 8 claims cited; not fully verified: C02 (allegation) |
| Research | Human source review | ✅ PASS | all cited claims approved |
| Research | Source discrepancies | ℹ️ INFO | C02, C07, C08, C09 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 46.80 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 119/119 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 41 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 15 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 13.15 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.0 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 46.90 s vs timeline 46.80 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000025333707080] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.62s → `render\frames\01-cold-open.jpg`
- who @ 9.11s → `render\frames\02-who.jpg`
- woman @ 14.82s → `render\frames\03-woman.jpg`
- never @ 19.62s → `render\frames\04-never.jpg`
- warren @ 23.87s → `render\frames\05-warren.jpg`
- denial @ 27.05s → `render\frames\06-denial.jpg`
- smuggled @ 30.49s → `render\frames\07-smuggled.jpg`
- scott @ 35.16s → `render\frames\08-scott.jpg`
- elvis @ 39.34s → `render\frames\09-elvis.jpg`
- payoff @ 44.42s → `render\frames\10-payoff.jpg`
