# QC report — Saudi Arabia’s $2 Billion Bet on Jared Kushner

- Episode: `kushner-saudi` · Case 013
- Checked: 2026-12-03T18:14:32.431Z
- Runtime: 0:45.63 (45.63 s)
- Result: **PASSED** — 0 critical (blocking) · 31 recommendations · technical checks 26 pass · 1 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ✅ PASS | 6/0/0 | 0 | 0 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 5 |
| Retention | ⚠️ WARN | 4/1/0 | 0 | 6 |
| Visual | ⚠️ WARN | 2/3/0 | 0 | 19 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 9 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000022a5f226580] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Story

- **minor** `hook.slow` (cold-open · 0.0–3.5 s) — The hook sentence ends at 3.5 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (cold-open · 0.2–0.2 s) _judgement_ — Loop never closed: How did it come to this — "Saudi Arabia promised Trump’s son-in-law $2 billion"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (fee · 15.9–15.9 s) _judgement_ — Loop never closed: His fee?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (penny · 33.0–33.0 s) _judgement_ — Loop never closed: Earnings paid back to clients by then?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (payoff · 37.8–37.8 s) _judgement_ — Loop never closed: Kushner’s answer to critics?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 45.6 s against a recommended 55–60 s for 7 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `pacing.wps` (vote · 18.5–20.8 s) — Rushed sentence: 4.9 words/s.
- **minor** `redundancy.visual` (penny · 33.0–35.1 s) _judgement_ — Narration repeats the on-screen text "Earnings paid back to clients:" word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `deadzone` (35.1–39.8 s) — 4.7 s without new information (limit 4.5 s for High energy).
  - → Add a new fact, number or reveal inside this stretch, or cut it.
- **minor** `repetition` (penny · 35.6–37.3 s) _judgement_ — 67% of this sentence's key words were already said.
  - → Replace the repeated idea with a new fact or cut it.
- **minor** `transition.weak` (payoff · 37.8–39.3 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.

### Visual

- **major** `visual.caption-speed` (cold-open · 0.9–1.7 s) — Caption page reads at 20.9 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.static-span` (who · 6.8–11.7 s) — 4.9 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **major** `visual.caption-speed` (panel · 12.9–13.9 s) — Caption page reads at 22.7 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (panel · 13.9–14.7 s) — Caption page reads at 22.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (vote · 18.5–19.0 s) — Caption page reads at 24.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (vote · 19.0–19.8 s) — Caption page reads at 25.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.slow-scene` (payoff · 37.6–45.6 s) _judgement_ — Scene "payoff" holds for 8.0 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **major** `visual.caption-speed` (payoff · 39.8–40.5 s) — Caption page reads at 24 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.static-span` (payoff · 40.6–45.7 s) — 5.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **major** `visual.caption-speed` (payoff · 41.9–42.6 s) — Caption page reads at 22 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.repeat-overall` _judgement_ — The "kinetic" visual is used in 4 of 9 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.slow-scene` (cold-open · 0.0–5.9 s) _judgement_ — Scene "cold-open" holds for 5.9 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (who · 5.9–11.6 s) _judgement_ — Scene "who" holds for 5.7 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-short-page` (vote · 18.5–19.0 s) — Caption page shows for 0.5 s (minimum 0.5 s).
- **minor** `visual.slow-scene` (approved · 21.1–26.6 s) _judgement_ — Scene "approved" holds for 5.5 s (High energy max 5 s); its own animation settles after 0.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (approved · 21.7–26.0 s) — 4.3 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.slow-scene` (fees · 26.6–32.8 s) _judgement_ — Scene "fees" holds for 6.2 s (High energy max 5 s); its own animation settles after 1.3 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (fees · 29.7–32.9 s) — 3.2 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.repeat-adjacent` (penny · 32.8–45.6 s) — 2 consecutive scenes use the "kinetic" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $2B ← C01 |
| Story | Opening | ✅ PASS | 79/100 · hook ends 3.6 s (high-energy window missed) · "Saudi Arabia promised Trump’s son-in-law $2 billion." |
| Story | Structure | ✅ PASS | investigation · 9 role spans · Investigation: roles follow the investigation order in 75% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 55/100 · 4 loop(s), 4 still open at the end |
| Story | Length | ⚠️ WARN | 45.6 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 80/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 93/100 |
| Retention | Pacing | ✅ PASS | 70/100 · 2.93 words/s |
| Retention | Dead zones | ⚠️ WARN | 1 stretch(es) without new information |
| Visual | Visual pacing | ⚠️ WARN | both basis · 3.06 changes / 10 s · longest static 5.1 s · 6 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 7/39 pages above 20 chars/s (max 25.4) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 3% |
| Visual | Caption safe zone | ✅ PASS | all 39 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "Saudi Arabia’s $2 Billion Bet on Jared Kushner" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: saudi, arabia, $2, billion · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 7 claims cited; all verified or labelled interpretation |
| Research | Human source review | ✅ PASS | all cited claims approved |
| Research | Source discrepancies | ℹ️ INFO | C01, C02, C03, C06, C07, C13 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 45.63 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 111/111 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 39 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 14 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 12.65 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.0 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 45.70 s vs timeline 45.63 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 192 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.4 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 9 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000022a5f226580] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.84s → `render\frames\01-cold-open.jpg`
- who @ 9.64s → `render\frames\02-who.jpg`
- panel @ 14.34s → `render\frames\03-panel.jpg`
- fee @ 17.5s → `render\frames\04-fee.jpg`
- vote @ 20.22s → `render\frames\05-vote.jpg`
- approved @ 24.72s → `render\frames\06-approved.jpg`
- fees @ 30.64s → `render\frames\07-fees.jpg`
- penny @ 35.96s → `render\frames\08-penny.jpg`
- payoff @ 42.58s → `render\frames\09-payoff.jpg`
