# QC report — The $2.3 Billion Secret at UBS

- Episode: `ubs-adoboli` · Case 002
- Checked: 2026-12-01T06:55:13.869Z
- Runtime: 1:00.70 (60.70 s)
- Result: **PASSED** — 0 critical (blocking) · 13 recommendations · technical checks 25 pass · 2 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 4/1/0 | 0 | 2 |
| Retention | ✅ PASS | 5/0/0 | 0 | 0 |
| Visual | ⚠️ WARN | 4/1/0 | 0 | 9 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 14 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 000002966f867e00] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 19 cited claim(s) await human source review: C01, C02, C03, C04, C05, C08, C09, C12, C13, C16….
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `hook.slow` (cold-open · 0.0–3.9 s) — The hook sentence ends at 3.9 s — after the Investigative hook window of 3 s.
  - → Cut the hook to land its key fact within 3 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (cold-open · 0.3–0.3 s) _judgement_ — Loop never closed: How did one trader hide $11.8 billion of risk?
  - → Answer it later in the script, or drop the tease.

### Visual

- **minor** `visual.text-heavy` (the-trader · 4.1–7.8 s) _judgement_ — Scene "the-trader" shows 23 words of on-screen text in 3.7 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.text-heavy` (fake-hedges · 11.0–15.3 s) _judgement_ — Scene "fake-hedges" shows 37 words of on-screen text in 4.4 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.slow-scene` (revenue · 15.3–21.9 s) _judgement_ — Scene "revenue" holds for 6.6 s (Investigative max 6.5 s); its own animation settles after 2.7 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (verdict · 33.4–40.6 s) _judgement_ — Scene "verdict" holds for 7.2 s (Investigative max 6.5 s); its own animation settles after 1.0 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-speed` (verdict · 38.5–39.3 s) — Caption page reads at 20.9 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.text-heavy` (the-judge · 40.6–45.4 s) _judgement_ — Scene "the-judge" shows 32 words of on-screen text in 4.9 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.caption-speed` (the-judge · 40.9–41.7 s) — Caption page reads at 27.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.static-span` (the-judge · 41.5–45.6 s) — 4.1 s without a meaningful visual change (Investigative allows 4 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.text-heavy` (regulators · 45.4–50.1 s) _judgement_ — Scene "regulators" shows 33 words of on-screen text in 4.7 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $2.3BN ← C13 |
| Story | Opening | ✅ PASS | 85/100 · hook ends 3.9 s (investigative window missed) · "How did one trader hide $11.8 billion of risk?" |
| Story | Structure | ✅ PASS | investigation · 14 role spans · Investigation: roles follow the investigation order in 100% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 76/100 · 2 loop(s), 1 still open at the end |
| Story | Length | ✅ PASS | 60.7 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 90/100 (narration basis, investigative) |
| Retention | Momentum | ✅ PASS | 100/100 |
| Retention | Clarity | ✅ PASS | 90/100 |
| Retention | Pacing | ✅ PASS | 90/100 · 2.61 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 3.45 changes / 10 s · longest static 4.1 s · 12 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 2/42 pages above 20 chars/s (max 27.2) |
| Visual | Caption page duration | ✅ PASS | 0 page(s) under 0.5 s · one-word pages 0% |
| Visual | Caption safe zone | ✅ PASS | all 42 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "The $2.3 Billion Secret at UBS" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: billion · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (47/100), and none is needed — the story closes on its own (closure 85%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 19 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 19 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C08, C13, C16, C18, C19, C22 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 60.70 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 129/129 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 42 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 17 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 20.32 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.5 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 60.80 s vs timeline 60.70 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 192 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.4 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 14 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 000002966f867e00] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 2.87s → `render\frames\01-cold-open.jpg`
- the-trader @ 6.74s → `render\frames\02-the-trader.jpg`
- the-limits @ 10.09s → `render\frames\03-the-limits.jpg`
- fake-hedges @ 14.05s → `render\frames\04-fake-hedges.jpg`
- revenue @ 19.8s → `render\frames\05-revenue.jpg`
- the-email @ 24.58s → `render\frames\06-the-email.jpg`
- the-loss @ 28.16s → `render\frames\07-the-loss.jpg`
- ceo-quits @ 32.08s → `render\frames\08-ceo-quits.jpg`
- verdict @ 38.22s → `render\frames\09-verdict.jpg`
- the-judge @ 43.89s → `render\frames\10-the-judge.jpg`
- regulators @ 48.64s → `render\frames\11-regulators.jpg`
- deported @ 53.28s → `render\frames\12-deported.jpg`
- final-line @ 57.53s → `render\frames\13-final-line.jpg`
- end-card @ 59.86s → `render\frames\14-end-card.jpg`
