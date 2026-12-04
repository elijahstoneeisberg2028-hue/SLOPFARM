# QC report — The $400 Million Jet Qatar Offered Trump

- Episode: `qatar-jet` · Case 010
- Checked: 2026-12-02T20:19:06.566Z
- Runtime: 0:37.43 (37.43 s)
- Result: **PASSED** — 0 critical (blocking) · 34 recommendations · technical checks 24 pass · 3 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 22/2/0 | 0 | 2 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 4 |
| Retention | ⚠️ WARN | 3/2/0 | 0 | 8 |
| Visual | ⚠️ WARN | 2/3/0 | 0 | 19 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.timeline.runtime-target` — Runtime target: 37.43 s (target 40–65 s)
- **major** `technical.inspection.frames-extracted` — Frames extracted: 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000273cb3d8180] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 12 cited claim(s) await human source review: C01, C02, C04, C05, C06, C08, C11, C12, C13, C14….
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `hook.slow` (cold-open · 0.0–3.2 s) — The hook sentence ends at 3.2 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (cold-open · 0.2–0.2 s) _judgement_ — Loop never closed: How did it come to this — "Qatar’s royals offered Trump a $400 million jet"?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (library · 10.3–10.3 s) _judgement_ — Loop never closed: And after his presidency?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (cost · 20.2–20.2 s) _judgement_ — Loop never closed: The catch?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 37.4 s against a recommended 55–60 s for 8 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `pacing.wps` (gift · 3.8–5.5 s) — Rushed sentence: 4.57 words/s.
- **minor** `pacing.wps` (library · 12.0–13.2 s) — Rushed sentence: 4.39 words/s.
- **minor** `redundancy.visual` (library · 12.0–13.2 s) _judgement_ — Narration repeats the on-screen text "It’ll go to my library." word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `deadzone` (19.6–24.7 s) — 5.1 s without new information (limit 4.5 s for High energy).
  - → Add a new fact, number or reveal inside this stretch, or cut it.
- **minor** `transition.weak` (cost · 20.2–20.6 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.
- **minor** `repetition` (cost · 21.0–24.1 s) _judgement_ — 80% of this sentence's key words were already said.
  - → Replace the repeated idea with a new fact or cut it.
- **minor** `pacing.wps` (missiles · 24.7–26.8 s) — Rushed sentence: 4.65 words/s.

### Visual

- **major** `visual.caption-speed` (cold-open · 1.3–1.9 s) — Caption page reads at 22.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.repeat-adjacent` (gift · 3.5–18.3 s) — 4 consecutive scenes use the "quote" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.
- **major** `visual.caption-speed` (stupid · 8.4–8.9 s) — Caption page reads at 28.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (library · 10.3–10.7 s) — Caption page reads at 22.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (library · 12.0–12.4 s) — Caption page reads at 27.4 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (accepted · 18.2–18.8 s) — Caption page reads at 21.5 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (missiles · 24.7–25.3 s) — Caption page reads at 26.8 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (missiles · 25.3–26.2 s) — Caption page reads at 22.5 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (payoff · 32.9–33.1 s) — Caption page reads at 34.8 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.repeat-overall` _judgement_ — The "quote" visual is used in 4 of 10 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.text-heavy` (stupid · 6.9–10.1 s) _judgement_ — Scene "stupid" shows 25 words of on-screen text in 3.2 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.caption-short-page` (stupid · 8.4–8.9 s) — Caption page shows for 0.5 s (minimum 0.5 s).
- **minor** `visual.caption-short-page` (library · 10.3–10.7 s) — Caption page shows for 0.4 s (minimum 0.5 s).
- **minor** `visual.caption-short-page` (library · 12.0–12.4 s) — Caption page shows for 0.33 s (minimum 0.5 s).
- **minor** `visual.static-span` (flight · 28.2–31.8 s) — 3.6 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.slow-scene` (payoff · 31.6–37.4 s) _judgement_ — Scene "payoff" holds for 5.8 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.narration-mismatch` (payoff · 31.8–36.7 s) _judgement_ — Narration in "payoff" states figure "747" that the kinetic visual cannot show.
  - → Show what is said when it is said — see the shot plan’s scene suggestions.
- **minor** `visual.caption-short-page` (payoff · 32.9–33.1 s) — Caption page shows for 0.29 s (minimum 0.5 s).
- **minor** `visual.static-span` (payoff · 33.4–37.5 s) — 4.1 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $400M ← C02 |
| Story | Opening | ✅ PASS | 80/100 · hook ends 3.2 s (high-energy window missed) · "Qatar’s royals offered Trump a $400 million jet." |
| Story | Structure | ✅ PASS | investigation · 10 role spans · Investigation: roles follow the investigation order in 78% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 55/100 · 4 loop(s), 4 still open at the end |
| Story | Length | ⚠️ WARN | 37.4 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 79/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 93/100 |
| Retention | Pacing | ⚠️ WARN | 60/100 · 3.34 words/s |
| Retention | Dead zones | ⚠️ WARN | 1 stretch(es) without new information |
| Visual | Visual pacing | ⚠️ WARN | both basis · 3.2 changes / 10 s · longest static 4.1 s · 4 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 8/34 pages above 20 chars/s (max 34.8) |
| Visual | Caption page duration | ⚠️ WARN | 4 page(s) under 0.5 s · one-word pages 3% |
| Visual | Caption safe zone | ✅ PASS | all 34 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "The $400 Million Jet Qatar Offered Trump" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: qatar, offer, trump, $400, million, jet · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 12 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 12 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C02, C04, C05, C06, C11, C12, C13, C15, C17 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ⚠️ WARN | 37.43 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 97/97 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 34 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 15 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 9.94 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 1.9 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 37.50 s vs timeline 37.43 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 00000273cb3d8180] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 2.38s → `render\frames\01-cold-open.jpg`
- gift @ 5.79s → `render\frames\02-gift.jpg`
- stupid @ 9.06s → `render\frames\03-stupid.jpg`
- library @ 12.39s → `render\frames\04-library.jpg`
- critics @ 16.48s → `render\frames\05-critics.jpg`
- accepted @ 19.41s → `render\frames\06-accepted.jpg`
- cost @ 22.94s → `render\frames\07-cost.jpg`
- missiles @ 26.33s → `render\frames\08-missiles.jpg`
- flight @ 30.12s → `render\frames\09-flight.jpg`
- payoff @ 35.23s → `render\frames\10-payoff.jpg`
