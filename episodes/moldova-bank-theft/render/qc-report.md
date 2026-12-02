# QC report — The Theft of the Century

- Episode: `moldova-bank-theft` · Case 003
- Checked: 2026-12-01T16:35:28.574Z
- Runtime: 0:40.10 (40.10 s)
- Result: **PASSED** — 0 critical (blocking) · 24 recommendations · technical checks 25 pass · 2 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 3 |
| Retention | ✅ PASS | 5/0/0 | 0 | 4 |
| Visual | ⚠️ WARN | 2/3/0 | 0 | 14 |
| Packaging | ⚠️ WARN | 3/1/0 | 0 | 1 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000026434e383c0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 12 cited claim(s) await human source review: C01, C03, C04, C06, C07, C08, C09, C11, C12, C18….
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `curiosity.unresolved` (cold-open · 0.2–0.2 s) _judgement_ — Loop never closed: What was vanished from three banks?
  - → Answer it later in the script, or drop the tease.
- **minor** `context.exposition` (the-loans · 2.4–8.3 s) _judgement_ — 5.9 s of context before the first escalation (about 3.3 s is the share).
  - → Merge the context scenes into one line, or weave the background into the escalation.
- **minor** `curiosity.unresolved` (the-switch · 17.1–17.1 s) _judgement_ — Loop never closed: What lies behind "Then, in two days, one bank’s entire loan book was moved —…"?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 40.1 s against a recommended 55–60 s for 8 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `redundancy.visual` (nickname · 5.9–8.0 s) _judgement_ — Narration repeats the on-screen text "“The theft of the century”" word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `sentence.passive` (the-switch · 17.1–21.9 s) _judgement_ — Passive voice — say who did what.
- **minor** `sentence.passive` (the-van · 22.5–26.0 s) _judgement_ — Passive voice — say who did what.

### Visual

- **major** `visual.caption-speed` (cold-open · 0.1–0.7 s) — Caption page reads at 26.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (cold-open · 0.7–1.5 s) — Caption page reads at 20.7 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (scale · 2.8–3.6 s) — Caption page reads at 20.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (the-loans · 8.5–9.3 s) — Caption page reads at 22 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (the-loans · 9.3–10.0 s) — Caption page reads at 26.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (the-algorithm · 11.8–12.4 s) — Caption page reads at 29.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.static-span` (the-algorithm · 12.3–17.0 s) — 4.7 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **major** `visual.caption-speed` (the-algorithm · 12.4–13.3 s) — Caption page reads at 21.8 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (the-algorithm · 14.4–15.3 s) — Caption page reads at 21.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (the-algorithm · 11.6–16.9 s) _judgement_ — Scene "the-algorithm" holds for 5.3 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (the-switch · 16.9–22.2 s) _judgement_ — Scene "the-switch" holds for 5.4 s (High energy max 5 s); its own animation settles after 0.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (the-switch · 17.6–21.2 s) — 3.6 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.static-span` (the-van · 23.0–26.4 s) — 3.4 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-short-page` (the-bailout · 26.5–27.0 s) — Caption page shows for 0.45 s (minimum 0.5 s).

### Packaging

- **minor** `packaging.title-hook-alignment` _judgement_ — The title shares no key word with the hook or the payoff — the viewer may not recognise the promised story.
  - → Echo the hook's key term or figure in the title.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $1BN ← C01 |
| Story | Opening | ✅ PASS | 82/100 · hook ends 2.3 s (high-energy window met) · "About a billion dollars vanished from three banks." |
| Story | Structure | ✅ PASS | investigation · 10 role spans · Investigation: roles follow the investigation order in 100% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 56/100 · 2 loop(s), 2 still open at the end |
| Story | Length | ⚠️ WARN | 40.1 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 83/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 89/100 |
| Retention | Pacing | ✅ PASS | 85/100 · 3.35 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ⚠️ WARN | both basis · 2.74 changes / 10 s · longest static 4.7 s · 8 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 11/37 pages above 20 chars/s (max 29.4) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 5% |
| Visual | Caption safe zone | ✅ PASS | all 37 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "The Theft of the Century" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ⚠️ WARN | shared with hook: — · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 12 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 12 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C01, C04, C06, C11, C18, C19 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 40.10 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 112/112 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 37 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 12 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 9.87 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 1.8 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 40.20 s vs timeline 40.10 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.4 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000026434e383c0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 1.8s → `render\frames\01-cold-open.jpg`
- scale @ 4.67s → `render\frames\02-scale.jpg`
- nickname @ 7.47s → `render\frames\03-nickname.jpg`
- the-loans @ 10.51s → `render\frames\04-the-loans.jpg`
- the-algorithm @ 15.04s → `render\frames\05-the-algorithm.jpg`
- the-switch @ 20.38s → `render\frames\06-the-switch.jpg`
- the-van @ 24.94s → `render\frames\07-the-van.jpg`
- the-bailout @ 29.23s → `render\frames\08-the-bailout.jpg`
- the-verdict @ 33.94s → `render\frames\09-the-verdict.jpg`
- payoff @ 38.39s → `render\frames\10-payoff.jpg`
