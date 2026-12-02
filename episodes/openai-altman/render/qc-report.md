# QC report — OpenAI Fired Sam Altman. Four Days Later, It Took Him Back

- Episode: `openai-altman` · Case 008
- Checked: 2026-12-02T17:16:57.306Z
- Runtime: 0:44.07 (44.07 s)
- Result: **PASSED** — 0 critical (blocking) · 18 recommendations · technical checks 25 pass · 2 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 4/1/0 | 0 | 2 |
| Retention | ✅ PASS | 5/0/0 | 0 | 1 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 13 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000244af0657c0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 9 cited claim(s) await human source review: C01, C02, C04, C05, C06, C07, C09, C10, C14.
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `hook.slow` (cold-open · 0.0–3.0 s) — The hook sentence ends at 3 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (cold-open · 5.4–5.4 s) _judgement_ — Loop never closed: How?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `pacing.wps` (payoff · 39.8–41.0 s) — Rushed sentence: 4.39 words/s.

### Visual

- **minor** `visual.slow-scene` (cold-open · 0.0–6.0 s) _judgement_ — Scene "cold-open" holds for 6.0 s (High energy max 5 s); its own animation settles after 3.0 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (cold-open · 2.4–5.5 s) — 3.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-speed` (reason · 13.2–13.9 s) — Caption page reads at 21.5 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-speed` (reason · 13.9–14.3 s) — Caption page reads at 23.9 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-short-page` (reason · 13.9–14.3 s) — Caption page shows for 0.46 s (minimum 0.5 s).
- **minor** `visual.repeat-adjacent` (microsoft · 19.0–30.2 s) — 2 consecutive scenes use the "counter" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.
- **minor** `visual.slow-scene` (microsoft · 19.0–24.8 s) _judgement_ — Scene "microsoft" holds for 5.8 s (High energy max 5 s); its own animation settles after 1.3 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-speed` (microsoft · 20.2–21.0 s) — Caption page reads at 23.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (revolt · 24.8–29.9 s) _judgement_ — Scene "revolt" holds for 5.0 s (High energy max 5 s); its own animation settles after 1.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (regret · 29.9–34.9 s) _judgement_ — Scene "regret" holds for 5.1 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (back · 35.7–38.8 s) — 3.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-speed` (payoff · 39.8–40.2 s) — Caption page reads at 23.3 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-short-page` (payoff · 39.8–40.2 s) — Caption page shows for 0.39 s (minimum 0.5 s).

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | FOUR DAYS ← C10 |
| Story | Opening | ✅ PASS | 72/100 · hook ends 3 s (high-energy window met) · "ChatGPT’s company fired its CEO." |
| Story | Structure | ✅ PASS | investigation · 10 role spans · Investigation: roles follow the investigation order in 78% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 69/100 · 3 loop(s), 2 still open at the end |
| Story | Length | ✅ PASS | 44.1 s vs recommended 35–45 s (35-45) |
| Retention | Overall retention score | ✅ PASS | 86/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 100/100 |
| Retention | Clarity | ✅ PASS | 100/100 |
| Retention | Pacing | ✅ PASS | 85/100 · 2.88 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 2.95 changes / 10 s · longest static 3.1 s · 5 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 4/36 pages above 20 chars/s (max 23.9) |
| Visual | Caption page duration | ⚠️ WARN | 2 page(s) under 0.5 s · one-word pages 6% |
| Visual | Caption safe zone | ✅ PASS | all 36 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | selected: "OpenAI Fired Sam Altman. Then 700 Staff Revolted" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: fir · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (47/100), and none is needed — the story closes on its own (closure 85%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 9 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 9 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C04, C05, C06, C07, C10, C14 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 44.07 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 105/105 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 36 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 14 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 11.94 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.0 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 44.10 s vs timeline 44.07 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000244af0657c0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.89s → `render\frames\01-cold-open.jpg`
- stakes @ 9.03s → `render\frames\02-stakes.jpg`
- fired @ 12.27s → `render\frames\03-fired.jpg`
- reason @ 14.9s → `render\frames\04-reason.jpg`
- quit @ 17.98s → `render\frames\05-quit.jpg`
- microsoft @ 22.82s → `render\frames\06-microsoft.jpg`
- revolt @ 28.14s → `render\frames\07-revolt.jpg`
- regret @ 33.19s → `render\frames\08-regret.jpg`
- back @ 38.01s → `render\frames\09-back.jpg`
- payoff @ 42.37s → `render\frames\10-payoff.jpg`
