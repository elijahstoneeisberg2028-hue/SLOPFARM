# QC report — A Senator Sold Up to $1.7 Million in Stock. Then COVID Crashed the Market

- Episode: `covid-senators` · Case 009
- Checked: 2026-12-02T19:30:30.892Z
- Runtime: 0:35.37 (35.37 s)
- Result: **PASSED** — 0 critical (blocking) · 19 recommendations · technical checks 24 pass · 3 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 22/2/0 | 0 | 2 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 2 |
| Retention | ⚠️ WARN | 4/1/0 | 0 | 5 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 8 |
| Packaging | ⚠️ WARN | 3/1/0 | 0 | 1 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.timeline.runtime-target` — Runtime target: 35.37 s (target 40–65 s)
- **major** `technical.inspection.frames-extracted` — Frames extracted: 9 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000024366036480] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 11 cited claim(s) await human source review: C01, C02, C03, C04, C06, C07, C08, C09, C10, C11….
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **major** `hook.slow` (cold-open · 0.0–3.9 s) — The hook sentence ends at 3.9 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (who · 11.2–11.2 s) _judgement_ — Loop never closed: His name?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 35.4 s against a recommended 55–60 s for 7 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `deadzone` (7.4–12.1 s) — 4.7 s without new information (limit 4.5 s for High energy).
  - → Add a new fact, number or reveal inside this stretch, or cut it.
- **minor** `pacing.wps` (crash · 9.5–10.6 s) — Rushed sentence: 4.55 words/s.
- **minor** `transition.weak` (payoff · 32.4–33.0 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.
- **minor** `sentence.passive` (payoff · 33.5–34.4 s) _judgement_ — Passive voice — say who did what.

### Visual

- **minor** `visual.text-heavy` (ready · 4.2–7.7 s) _judgement_ — Scene "ready" shows 25 words of on-screen text in 3.5 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.narration-mismatch` (ready · 4.4–7.6 s) _judgement_ — Narration in "ready" states place "America" that the quote visual cannot show.
  - → Show what is said when it is said — see the shot plan’s scene suggestions.
- **minor** `visual.text-heavy` (crash · 7.7–11.0 s) _judgement_ — Scene "crash" shows 23 words of on-screen text in 3.2 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.caption-speed` (who · 13.1–14.0 s) — Caption page reads at 23 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (private · 18.8–24.1 s) _judgement_ — Scene "private" holds for 5.3 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (fbi · 24.9–29.0 s) — 4.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-speed` (fbi · 27.1–27.6 s) — Caption page reads at 22.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-short-page` (fbi · 27.1–27.6 s) — Caption page shows for 0.44 s (minimum 0.5 s).

### Packaging

- **minor** `packaging.title-hook-alignment` _judgement_ — The title shares no key word with the hook or the payoff — the viewer may not recognise the promised story.
  - → Echo the hook's key term or figure in the title.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $1.7M ← C03 |
| Story | Opening | ✅ PASS | 73/100 · hook ends 3.9 s (high-energy window missed) · "This senator sold up to $1.7 million in stock." |
| Story | Structure | ✅ PASS | investigation · 9 role spans · Investigation: roles follow the investigation order in 75% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 63/100 · 4 loop(s), 3 still open at the end |
| Story | Length | ⚠️ WARN | 35.4 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 80/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 96/100 |
| Retention | Pacing | ✅ PASS | 70/100 · 3.11 words/s |
| Retention | Dead zones | ⚠️ WARN | 1 stretch(es) without new information |
| Visual | Visual pacing | ✅ PASS | both basis · 3.39 changes / 10 s · longest static 4.1 s · 5 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 2/27 pages above 20 chars/s (max 23) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 0% |
| Visual | Caption safe zone | ✅ PASS | all 27 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | selected: "Senator Richard Burr Sold Up to $1.7M Before the COVID Crash" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ⚠️ WARN | shared with hook: — · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (47/100), and none is needed — the story closes on its own (closure 85%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 11 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 11 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C03, C04, C06, C07, C09, C10, C11 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ⚠️ WARN | 35.37 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 86/86 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 27 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 14 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 9.52 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.0 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 35.40 s vs timeline 35.37 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 9 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000024366036480] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 2.79s → `render\frames\01-cold-open.jpg`
- ready @ 6.58s → `render\frames\02-ready.jpg`
- crash @ 9.92s → `render\frames\03-crash.jpg`
- who @ 13.84s → `render\frames\04-who.jpg`
- sale @ 17.68s → `render\frames\05-sale.jpg`
- private @ 22.28s → `render\frames\06-private.jpg`
- fbi @ 27.28s → `render\frames\07-fbi.jpg`
- defence @ 31.12s → `render\frames\08-defence.jpg`
- payoff @ 34.15s → `render\frames\09-payoff.jpg`
