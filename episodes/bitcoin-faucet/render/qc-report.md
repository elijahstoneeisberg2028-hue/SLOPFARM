# QC report — This Website Gave Away Free Bitcoin

- Episode: `bitcoin-faucet` · Case 007
- Checked: 2026-12-02T08:00:00.838Z
- Runtime: 0:40.87 (40.87 s)
- Result: **PASSED** — 0 critical (blocking) · 22 recommendations · technical checks 25 pass · 2 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 3/2/0 | 0 | 4 |
| Retention | ⚠️ WARN | 4/1/0 | 0 | 5 |
| Visual | ⚠️ WARN | 4/1/0 | 0 | 11 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 7 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000021465397240] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 8 cited claim(s) await human source review: C01, C05, C06, C07, C08, C10, C12, C13.
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **major** `context.exposition` (then · 4.3–11.4 s) _judgement_ — 7 s of context before the first escalation (about 3.4 s is the share).
  - → Merge the context scenes into one line, or weave the background into the escalation.
- **minor** `hook.slow` (cold-open · 0.0–2.8 s) — The hook sentence ends at 2.8 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `curiosity.unresolved` (cold-open · 3.2–3.2 s) _judgement_ — Loop never closed: What are they worth now?
  - → Answer it later in the script, or drop the tease.
- **minor** `curiosity.unresolved` (shrink · 21.1–21.1 s) _judgement_ — Loop never closed: How can both be true — "It came back, but the gift shrank — to 0.002 bitcoin"?
  - → Answer it later in the script, or drop the tease.

### Retention

- **minor** `length.mismatch` _judgement_ — 40.9 s against a recommended 45–55 s for 6 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `pacing.wps` — Speech rate 2.53 words/s is outside the High energy range 2.7–3.5.
  - → Tighten the script or raise the voice tempo.
- **minor** `pacing.wps` (cold-open · 3.2–4.1 s) — Rushed sentence: 5.51 words/s.
- **minor** `sentence.long` (who · 4.7–11.1 s) — 15 words / 6.4 s in one sentence — split it (limit 20 words or 6 s).
- **minor** `sentence.long` (peak · 28.6–34.9 s) — 10 words / 6.3 s in one sentence — split it (limit 20 words or 6 s).

### Visual

- **minor** `visual.repeat-overall` _judgement_ — The "counter" visual is used in 4 of 7 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.slow-scene` (who · 4.5–11.4 s) _judgement_ — Scene "who" holds for 6.9 s (High energy max 5 s); its own animation settles after 0.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-speed` (who · 9.4–10.1 s) — Caption page reads at 22.6 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-speed` (then · 12.1–13.3 s) — Caption page reads at 20.9 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (the-cheat · 14.7–20.9 s) _judgement_ — Scene "the-cheat" holds for 6.2 s (High energy max 5 s); its own animation settles after 0.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.narration-mismatch` (the-cheat · 14.8–20.7 s) _judgement_ — Narration in "the-cheat" states place "Spain" that the date visual cannot show.
  - → Show what is said when it is said — see the shot plan’s scene suggestions.
- **minor** `visual.slow-scene` (shrink · 20.9–28.4 s) _judgement_ — Scene "shrink" holds for 7.5 s (High energy max 5 s); its own animation settles after 4.4 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.caption-speed` (shrink · 22.1–23.0 s) — Caption page reads at 20.7 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.repeat-adjacent` (peak · 28.4–40.9 s) — 2 consecutive scenes use the "counter" visual (High energy allows 1).
  - → Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.
- **minor** `visual.slow-scene` (peak · 28.4–35.2 s) _judgement_ — Scene "peak" holds for 6.8 s (High energy max 5 s); its own animation settles after 1.6 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (payoff · 35.2–40.9 s) _judgement_ — Scene "payoff" holds for 5.7 s (High energy max 5 s); its own animation settles after 1.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | 5 BTC ← C01 |
| Story | Opening | ✅ PASS | 83/100 · hook ends 2.8 s (high-energy window met) · "This website gave away 5 bitcoin for free." |
| Story | Structure | ✅ PASS | investigation · 7 role spans · Investigation: roles follow the investigation order in 83% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ⚠️ WARN | 54/100 · 3 loop(s), 3 still open at the end |
| Story | Length | ⚠️ WARN | 40.9 s vs recommended 45–55 s (45-55) |
| Retention | Overall retention score | ✅ PASS | 77/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 78/100 |
| Retention | Pacing | ⚠️ WARN | 55/100 · 2.53 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 1.96 changes / 10 s · longest static 2.9 s · 4 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 3/26 pages above 20 chars/s (max 22.6) |
| Visual | Caption page duration | ✅ PASS | 0 page(s) under 0.5 s · one-word pages 0% |
| Visual | Caption safe zone | ✅ PASS | all 26 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | selected: "This Website Gave Away 5 Free Bitcoin" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: website, gave, away, 5, bitcoin, free · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (42/100), and none is needed — the story closes on its own (closure 70%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 8 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 8 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C01, C05, C07, C08, C10, C12 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 40.87 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 88/88 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 26 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 11 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 11.01 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.0 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 40.90 s vs timeline 40.87 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 192 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 7 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000021465397240] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 2.98s → `render\frames\01-cold-open.jpg`
- who @ 8.96s → `render\frames\02-who.jpg`
- then @ 13.61s → `render\frames\03-then.jpg`
- the-cheat @ 18.7s → `render\frames\04-the-cheat.jpg`
- shrink @ 25.7s → `render\frames\05-shrink.jpg`
- peak @ 32.79s → `render\frames\06-peak.jpg`
- payoff @ 38.71s → `render\frames\07-payoff.jpg`
