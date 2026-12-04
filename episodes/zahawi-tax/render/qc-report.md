# QC report — Nadhim Zahawi’s Nearly £5m Tax Bill

- Episode: `zahawi-tax` · Case 011
- Checked: 2026-12-03T06:41:39.873Z
- Runtime: 0:31.20 (31.20 s)
- Result: **PASSED** — 0 critical (blocking) · 19 recommendations · technical checks 24 pass · 4 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 22/2/0 | 0 | 2 |
| Research | ⚠️ WARN | 5/2/0 | 0 | 2 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 4 |
| Retention | ✅ PASS | 5/0/0 | 0 | 3 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 8 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.timeline.runtime-target` — Runtime target: 31.20 s (target 40–65 s)
- **major** `technical.inspection.frames-extracted` — Frames extracted: 8 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000145ccda70c0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 9 cited claim(s) await human source review: C02, C03, C04, C06, C07, C09, C11, C12, C15.
  - → Approve sources in Dashboard → Sources, then re-run QC.
- **minor** `research.inputs.validation-warning` — Validation warning: Estimated runtime 35 s is short for the 40–65 s target.

### Story

- **minor** `hook.slow` (cold-open · 0.0–2.6 s) — The hook sentence ends at 2.6 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (who · 4.9–4.9 s) _judgement_ — Loop never closed: The twist?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (agreed · 13.7–13.7 s) _judgement_ — Loop never closed: How can both be true — "While he was Chancellor, he agreed to pay up"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (undeclared · 20.4–20.4 s) _judgement_ — Loop never closed: How can both be true — "But when he got his next government jobs, he didn’t declare…"?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 31.2 s against a recommended 45–55 s for 6 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `transition.weak` (who · 4.9–5.4 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.
- **minor** `transition.weak` (payoff · 26.6–27.3 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.

### Visual

- **major** `visual.caption-speed` (cold-open · 3.0–3.5 s) — Caption page reads at 26 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (who · 5.8–6.6 s) — Caption page reads at 20.8 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (investigation · 10.3–11.2 s) — Caption page reads at 22 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (agreed · 13.7–14.8 s) — Caption page reads at 21.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (undeclared · 20.4–21.2 s) — Caption page reads at 24.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (payoff · 27.8–28.2 s) — Caption page reads at 22.7 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (who · 4.7–10.1 s) _judgement_ — Scene "who" holds for 5.4 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-short-page` (payoff · 27.8–28.2 s) — Caption page shows for 0.44 s (minimum 0.5 s).

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | £5M ← C15 |
| Story | Opening | ✅ PASS | 80/100 · hook ends 2.6 s (high-energy window met) · "He paid the taxman nearly £5m." |
| Story | Structure | ✅ PASS | investigation · 8 role spans · Investigation: roles follow the investigation order in 71% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 55/100 · 4 loop(s), 4 still open at the end |
| Story | Length | ⚠️ WARN | 31.2 s vs recommended 45–55 s (45-55) |
| Retention | Overall retention score | ✅ PASS | 83/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 90/100 |
| Retention | Clarity | ✅ PASS | 100/100 |
| Retention | Pacing | ✅ PASS | 75/100 · 3.19 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 4.15 changes / 10 s · longest static 3 s · 5 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 6/26 pages above 20 chars/s (max 26) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 4% |
| Visual | Caption safe zone | ✅ PASS | all 26 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | selected: "Nadhim Zahawi’s Nearly £5m Tax Bill" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: nearly, £5m · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (1 warnings) |
| Inputs | Validation warning | ⚠️ WARN | Estimated runtime 35 s is short for the 40–65 s target. |
| Research | Claims used on screen | ✅ PASS | 9 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 9 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C02, C04, C06, C09, C11, C12, C15 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ⚠️ WARN | 31.20 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 77/77 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 26 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 13 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 8.17 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 1.9 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 31.30 s vs timeline 31.20 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 8 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000145ccda70c0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.1s → `render\frames\01-cold-open.jpg`
- who @ 8.21s → `render\frames\02-who.jpg`
- investigation @ 12.38s → `render\frames\03-investigation.jpg`
- agreed @ 16.27s → `render\frames\04-agreed.jpg`
- careless @ 19.42s → `render\frames\05-careless.jpg`
- undeclared @ 22.7s → `render\frames\06-undeclared.jpg`
- sacked @ 25.61s → `render\frames\07-sacked.jpg`
- payoff @ 29.35s → `render\frames\08-payoff.jpg`
