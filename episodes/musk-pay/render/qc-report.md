# QC report — Nine Tesla Shares vs Elon Musk’s $56 Billion Pay

- Episode: `musk-pay` · Case 014
- Checked: 2026-12-03T21:37:16.219Z
- Runtime: 0:35.43 (35.43 s)
- Result: **PASSED** — 0 critical (blocking) · 19 recommendations · technical checks 24 pass · 3 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 22/2/0 | 0 | 2 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 4/1/0 | 0 | 2 |
| Retention | ✅ PASS | 5/0/0 | 0 | 5 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 9 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.timeline.runtime-target` — Runtime target: 35.43 s (target 40–65 s)
- **major** `technical.inspection.frames-extracted` — Frames extracted: 8 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000023884567bc0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 9 cited claim(s) await human source review: C03, C04, C05, C06, C07, C10, C11, C14, C15.
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **minor** `curiosity.unresolved` (unfathomable · 10.0–10.0 s) _judgement_ — Loop never closed: Her answer?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (delaware · 14.8–14.8 s) _judgement_ — Loop never closed: How can both be true — "Musk fired back: “Never incorporate your company in the sta…"?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `redundancy.visual` (judge · 6.0–9.5 s) _judgement_ — Narration repeats the on-screen text "Was the richest person in the world overpaid?" word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `redundancy.visual` (delaware · 14.8–18.8 s) _judgement_ — Narration repeats the on-screen text "Never incorporate your company in the state of Delaware" word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `redundancy.visual` (trillion · 21.7–23.6 s) _judgement_ — Narration repeats the on-screen text "Up to $1 TRILLION" word for word.
  - → Let the screen show it and the voice add something new.
- **minor** `repetition` (payoff · 31.5–32.9 s) _judgement_ — 67% of this sentence's key words were already said.
  - → Replace the repeated idea with a new fact or cut it.
- **minor** `transition.weak` (payoff · 31.5–32.9 s) _judgement_ — The scene starts without a link to the previous one or anything new.
  - → Open with a time cue, a contrast or a consequence of the previous beat.

### Visual

- **major** `visual.caption-speed` (judge · 7.2–8.2 s) — Caption page reads at 23.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (delaware · 16.3–17.4 s) — Caption page reads at 21.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (delaware · 17.4–18.2 s) — Caption page reads at 24.3 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (twist · 25.4–26.5 s) — Caption page reads at 20.7 chars/s (limit 20).
  - → Split the page or give it more time.
- **major** `visual.caption-speed` (payoff · 31.5–31.9 s) — Caption page reads at 24.8 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.repeat-overall` _judgement_ — The "kinetic" visual is used in 4 of 8 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.slow-scene` (cold-open · 0.0–5.8 s) _judgement_ — Scene "cold-open" holds for 5.8 s (High energy max 5 s); its own animation settles after 3.0 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.narration-mismatch` (twist · 24.1–28.4 s) _judgement_ — Narration in "twist" states figure "$56 billion" that the date visual cannot show.
  - → Show what is said when it is said — see the shot plan’s scene suggestions.
- **minor** `visual.caption-short-page` (payoff · 31.5–31.9 s) — Caption page shows for 0.44 s (minimum 0.5 s).

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $56 billion ← C03 |
| Story | Opening | ✅ PASS | 82/100 · hook ends 1.9 s (high-energy window met) · "He owned just nine Tesla shares." |
| Story | Structure | ✅ PASS | investigation · 8 role spans · Investigation: roles follow the investigation order in 71% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 63/100 · 4 loop(s), 3 still open at the end |
| Story | Length | ✅ PASS | 35.4 s vs recommended 35–45 s (35-45) |
| Retention | Overall retention score | ✅ PASS | 87/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 95/100 |
| Retention | Clarity | ✅ PASS | 87/100 |
| Retention | Pacing | ✅ PASS | 100/100 · 3.15 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 2.82 changes / 10 s · longest static 2.2 s · 4 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 5/27 pages above 20 chars/s (max 24.8) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 0% |
| Visual | Caption safe zone | ✅ PASS | all 27 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "Nine Tesla Shares vs Elon Musk’s $56 Billion Pay" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: nine, tesla, share, elon, musk, $56, billion, pay · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 9 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 9 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C03, C04, C05, C06, C07, C10, C11, C14, C15 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ⚠️ WARN | 35.43 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 88/88 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 27 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 14 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 9.32 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 1.9 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 35.50 s vs timeline 35.43 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 191 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 8 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000023884567bc0] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.76s → `render\frames\01-cold-open.jpg`
- judge @ 8.43s → `render\frames\02-judge.jpg`
- unfathomable @ 12.95s → `render\frames\03-unfathomable.jpg`
- delaware @ 17.6s → `render\frames\04-delaware.jpg`
- trillion @ 22.32s → `render\frames\05-trillion.jpg`
- twist @ 27s → `render\frames\06-twist.jpg`
- exercised @ 30.41s → `render\frames\07-exercised.jpg`
- payoff @ 33.84s → `render\frames\08-payoff.jpg`
