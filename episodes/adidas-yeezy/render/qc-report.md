# QC report — Adidas Sold €1.4 Billion of Kanye’s Leftover Yeezys

- Episode: `adidas-yeezy` · Case 015
- Checked: 2026-12-04T07:55:37.127Z
- Runtime: 0:38.97 (38.97 s)
- Result: **PASSED** — 0 critical (blocking) · 22 recommendations · technical checks 24 pass · 3 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 22/2/0 | 0 | 2 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 4/1/0 | 0 | 4 |
| Retention | ⚠️ WARN | 4/1/0 | 0 | 5 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 10 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.timeline.runtime-target` — Runtime target: 38.97 s (target 40–65 s)
- **major** `technical.inspection.frames-extracted` — Frames extracted: 7 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000144d95d7580] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 10 cited claim(s) await human source review: C04, C05, C06, C07, C08, C09, C10, C11, C12, C16.
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `curiosity.unresolved` (cold-open · 2.5–2.5 s) _judgement_ — Loop never closed: So what happens to a mountain of his shoes?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (burn · 17.6–17.6 s) _judgement_ — Loop never closed: Destroy them all?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (sell · 21.1–21.1 s) _judgement_ — Loop never closed: How can both be true — "Instead, Adidas sold them in batches"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (gone · 26.2–26.2 s) _judgement_ — Loop never closed: By 2025?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `transition.weak` (burn · 17.6–18.5 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.
- **minor** `pacing.wps` (sell · 23.5–25.6 s) — Rushed sentence: 4.69 words/s.
- **minor** `deadzone` (29.4–33.9 s) — 4.5 s without new information (limit 4.5 s for High energy).
  - → Add a new fact, number or reveal inside this stretch, or cut it.
- **minor** `repetition` (payoff · 29.9–33.5 s) _judgement_ — 67% of this sentence's key words were already said.
  - → Replace the repeated idea with a new fact or cut it.
- **minor** `transition.weak` (payoff · 29.9–33.5 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.

### Visual

- **major** `visual.static-span` (cold-open · 0.0–5.2 s) — 5.2 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **major** `visual.slow-scene` (at-risk · 8.9–17.3 s) _judgement_ — Scene "at-risk" holds for 8.4 s (High energy max 5 s); its own animation settles after 1.3 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **major** `visual.slow-scene` (payoff · 29.7–39.0 s) _judgement_ — Scene "payoff" holds for 9.3 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (cold-open · 0.0–5.1 s) _judgement_ — Scene "cold-open" holds for 5.1 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-speed` (statement · 5.3–6.3 s) — Caption page reads at 22.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (sell · 20.8–26.0 s) _judgement_ — Scene "sell" holds for 5.1 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (sell · 21.6–26.1 s) — 4.5 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-speed` (sell · 23.5–24.1 s) — Caption page reads at 21.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-speed` (sell · 24.1–25.1 s) — Caption page reads at 23.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.static-span` (payoff · 32.2–36.3 s) — 4.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | €1.4 billion ← C16 |
| Story | Opening | ✅ PASS | 81/100 · hook ends 2.2 s (high-energy window met) · "Adidas cut ties with Kanye West." |
| Story | Structure | ✅ PASS | investigation · 7 role spans · Investigation: roles follow the investigation order in 83% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 55/100 · 4 loop(s), 4 still open at the end |
| Story | Length | ✅ PASS | 39 s vs recommended 35–45 s (35-45) |
| Retention | Overall retention score | ✅ PASS | 84/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 80/100 |
| Retention | Clarity | ✅ PASS | 96/100 |
| Retention | Pacing | ✅ PASS | 95/100 · 2.75 words/s |
| Retention | Dead zones | ⚠️ WARN | 1 stretch(es) without new information |
| Visual | Visual pacing | ⚠️ WARN | both basis · 1.79 changes / 10 s · longest static 5.2 s · 4 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 3/28 pages above 20 chars/s (max 23.4) |
| Visual | Caption page duration | ✅ PASS | 0 page(s) under 0.5 s · one-word pages 7% |
| Visual | Caption safe zone | ✅ PASS | all 28 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "Adidas Sold €1.4 Billion of Kanye’s Leftover Yeezys" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: adida, kanye · with payoff: sold, €1.4, billion |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (51/100), and none is needed — the story closes on its own (closure 100%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 10 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 10 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C04, C06, C07, C08, C10, C11, C12, C16 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ⚠️ WARN | 38.97 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 88/88 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 28 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 13 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 10.32 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 1.9 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 39.00 s vs timeline 38.97 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 192 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 7 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000144d95d7580] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.35s → `render\frames\01-cold-open.jpg`
- statement @ 7.64s → `render\frames\02-statement.jpg`
- at-risk @ 14.31s → `render\frames\03-at-risk.jpg`
- burn @ 19.69s → `render\frames\04-burn.jpg`
- sell @ 24.2s → `render\frames\05-sell.jpg`
- gone @ 28.47s → `render\frames\06-gone.jpg`
- payoff @ 35.45s → `render\frames\07-payoff.jpg`
