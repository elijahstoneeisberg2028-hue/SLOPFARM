# QC report — He Paid 10,000 Bitcoin for Two Pizzas

- Episode: `bitcoin-pizza` · Case 006
- Checked: 2026-12-02T06:45:21.603Z
- Runtime: 0:41.77 (41.77 s)
- Result: **PASSED** — 0 critical (blocking) · 24 recommendations · technical checks 25 pass · 2 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 3 |
| Retention | ✅ PASS | 5/0/0 | 0 | 4 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 15 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 9 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 000001f103df7280] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 10 cited claim(s) await human source review: C01, C02, C03, C05, C07, C08, C09, C10, C11, C12.
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `hook.slow` (cold-open · 0.0–2.6 s) — The hook sentence ends at 2.6 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (cold-open · 3.0–3.0 s) _judgement_ — Loop never closed: What are those coins worth now?
  - → Answer it later in the script, or drop the tease.
- **minor** `context.exposition` (then · 4.4–9.7 s) _judgement_ — 5.3 s of context before the first escalation (about 3.5 s is the share).
  - → Merge the context scenes into one line, or weave the background into the escalation.

### Retention

- **minor** `length.mismatch` _judgement_ — 41.8 s against a recommended 55–60 s for 7 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `pacing.wps` (cold-open · 3.0–4.2 s) — Rushed sentence: 4.72 words/s.
- **minor** `transition.weak` (more · 21.5–22.3 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.
- **minor** `transition.weak` (payoff · 38.7–39.5 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.

### Visual

- **major** `visual.caption-speed` (cold-open · 3.0–3.4 s) — Caption page reads at 31.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (the-offer · 6.1–7.1 s) — Caption page reads at 20.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (then · 10.8–11.6 s) — Caption page reads at 23.7 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (first · 18.8–19.8 s) — Caption page reads at 20.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (now · 35.1–35.7 s) — Caption page reads at 26.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.repeat-overall` _judgement_ — The "counter" visual is used in 4 of 9 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.static-span` (cold-open · 1.1–4.7 s) — 3.6 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-short-page` (cold-open · 3.0–3.4 s) — Caption page shows for 0.44 s (minimum 0.5 s).
- **minor** `visual.slow-scene` (the-offer · 4.6–9.7 s) _judgement_ — Scene "the-offer" holds for 5.2 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (the-offer · 6.3–9.8 s) — 3.5 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.static-span` (the-deal · 13.8–17.6 s) — 3.8 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.slow-scene` (more · 21.2–26.7 s) _judgement_ — Scene "more" holds for 5.5 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.repeat-adjacent` (peak · 26.7–38.7 s) — 2 consecutive scenes use the "counter" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.
- **minor** `visual.slow-scene` (peak · 26.7–32.5 s) _judgement_ — Scene "peak" holds for 5.7 s (High energy max 5 s); its own animation settles after 1.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (now · 32.5–38.4 s) _judgement_ — Scene "now" holds for 6.0 s (High energy max 5 s); its own animation settles after 1.7 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $596M ← C09 |
| Story | Opening | ✅ PASS | 82/100 · hook ends 2.6 s (high-energy window met) · "Someone paid 10,000 bitcoin for two pizzas." |
| Story | Structure | ✅ PASS | investigation · 9 role spans · Investigation: roles follow the investigation order in 88% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 56/100 · 2 loop(s), 2 still open at the end |
| Story | Length | ⚠️ WARN | 41.8 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 81/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 75/100 |
| Retention | Clarity | ✅ PASS | 100/100 |
| Retention | Pacing | ✅ PASS | 70/100 · 2.8 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 2.39 changes / 10 s · longest static 3.8 s · 5 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 5/30 pages above 20 chars/s (max 31.6) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 3% |
| Visual | Caption safe zone | ✅ PASS | all 30 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | selected: "He Paid 10,000 Bitcoin for Two Pizzas" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: paid, 10,000, bitcoin, two, pizza · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 10 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 10 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C02, C03, C09, C10, C12 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 41.77 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 98/98 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 30 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 12 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 10.59 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 1.8 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 41.80 s vs timeline 41.77 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 9 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 000001f103df7280] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.02s → `render\frames\01-cold-open.jpg`
- the-offer @ 7.96s → `render\frames\02-the-offer.jpg`
- then @ 11.99s → `render\frames\03-then.jpg`
- the-deal @ 15.96s → `render\frames\04-the-deal.jpg`
- first @ 19.98s → `render\frames\05-first.jpg`
- more @ 24.83s → `render\frames\06-more.jpg`
- peak @ 30.47s → `render\frames\07-peak.jpg`
- now @ 36.35s → `render\frames\08-now.jpg`
- payoff @ 40.5s → `render\frames\09-payoff.jpg`
