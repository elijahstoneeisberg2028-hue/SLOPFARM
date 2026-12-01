# QC report — The Trader Who Broke Barings

- Episode: `barings-leeson-v2` · Case 001
- Checked: 2026-12-01T05:29:09.025Z
- Runtime: 0:59.97 (59.97 s)
- Result: **PASSED** — 0 critical (blocking) · 18 recommendations · technical checks 25 pass · 2 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 5/1/0 | 0 | 1 |
| Story | ⚠️ WARN | 5/0/0 | 0 | 2 |
| Retention | ✅ PASS | 5/0/0 | 0 | 5 |
| Visual | ⚠️ WARN | 4/1/0 | 0 | 9 |
| Packaging | ✅ PASS | 4/0/0 | 0 | 0 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 13 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000022d13656d80] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.review-pending` — 29 cited claim(s) await human source review: C01, C02, C03, C04, C05, C06, C07, C09, C10, C12….
  - → Approve sources in Dashboard → Sources, then re-run QC.

### Story

- **major** `hook.slow` (cold-open · 0.0–5.0 s) — The hook sentence ends at 5 s — after the Investigative hook window of 3 s.
  - → Cut the hook to land its key fact within 3 s (try the Hook Lab).
- **minor** `context.exposition` (two-jobs · 5.2–12.7 s) _judgement_ — 7.5 s of context before the first escalation (about 5 s is the share).
  - → Merge the context scenes into one line, or weave the background into the escalation.

### Retention

- **minor** `pacing.wps` (two-jobs · 13.0–15.4 s) — Rushed sentence: 4.55 words/s.
- **minor** `sentence.passive` (account-88888 · 20.1–23.8 s) _judgement_ — Passive voice — say who did what.
- **minor** `sentence.long` (collapse · 41.3–48.2 s) — 13 words / 6.8 s in one sentence — split it (limit 20 words or 6 s).
- **minor** `sentence.passive` (one-pound · 48.7–51.2 s) _judgement_ — Passive voice — say who did what.
- **minor** `sentence.passive` (verdict · 51.7–54.2 s) _judgement_ — Passive voice — say who did what.

### Visual

- **minor** `visual.caption-speed` (cold-open · 0.3–1.1 s) — Caption page reads at 22 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (two-jobs · 12.7–19.8 s) _judgement_ — Scene "two-jobs" holds for 7.1 s (Investigative max 6.5 s); its own animation settles after 1.7 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.narration-mismatch` (two-jobs · 12.9–19.7 s) _judgement_ — Narration in "two-jobs" states document "Auditors" that the split visual cannot show.
  - → Show what is said when it is said — see the shot plan’s scene suggestions.
- **minor** `visual.caption-speed` (two-jobs · 13.9–14.8 s) — Caption page reads at 21.9 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-speed` (account-88888 · 20.1–21.2 s) — Caption page reads at 20.3 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.text-heavy` (losses-grow · 26.1–31.1 s) _judgement_ — Scene "losses-grow" shows 31 words of on-screen text in 5.1 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.slow-scene` (collapse · 41.1–48.4 s) _judgement_ — Scene "collapse" holds for 7.4 s (Investigative max 6.5 s); its own animation settles after 1.5 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.text-heavy` (one-pound · 48.4–51.4 s) _judgement_ — Scene "one-pound" shows 29 words of on-screen text in 3.0 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.
- **minor** `visual.text-heavy` (verdict · 51.4–54.5 s) _judgement_ — Scene "verdict" shows 27 words of on-screen text in 3.0 s, on top of the captions.
  - → Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | £827M ← C21 |
| Story | Opening | ✅ PASS | 76/100 · hook ends 5 s (investigative window missed) · "How does one trader lose £827 million without anyone noticing?" |
| Story | Structure | ✅ PASS | investigation · 13 role spans · Investigation: roles follow the investigation order in 100% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ✅ PASS | 100/100 · 6 loop(s), 0 still open at the end |
| Story | Length | ✅ PASS | 60 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 85/100 (narration basis, investigative) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 72/100 |
| Retention | Pacing | ✅ PASS | 85/100 · 2.58 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 3 changes / 10 s · longest static 3.5 s · 12 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 3/40 pages above 20 chars/s (max 22) |
| Visual | Caption page duration | ✅ PASS | 0 page(s) under 0.5 s · one-word pages 0% |
| Visual | Caption safe zone | ✅ PASS | all 40 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | recommended: "Barings lost £827 million. Then ING bought it for £1" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ✅ PASS | shared with hook: bar · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | Natural loop (86/100): the ending returns to "trader" and reframes it with new meaning; closure 100%. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 29 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 29 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C01, C10, C20, C21, C27, C28, C29 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 59.97 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 126/126 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 40 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 17 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 20.46 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.5 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 60.00 s vs timeline 59.97 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 192 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.5 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 13 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 0000022d13656d80] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 3.62s → `render\frames\01-cold-open.jpg`
- the-bank @ 7.34s → `render\frames\02-the-bank.jpg`
- the-trader @ 11.27s → `render\frames\03-the-trader.jpg`
- two-jobs @ 17.41s → `render\frames\04-two-jobs.jpg`
- account-88888 @ 24.06s → `render\frames\05-account-88888.jpg`
- losses-grow @ 29.58s → `render\frames\06-losses-grow.jpg`
- kobe @ 35.2s → `render\frames\07-kobe.jpg`
- flight @ 39.81s → `render\frames\08-flight.jpg`
- collapse @ 45.94s → `render\frames\09-collapse.jpg`
- one-pound @ 50.6s → `render\frames\10-one-pound.jpg`
- verdict @ 53.69s → `render\frames\11-verdict.jpg`
- final-line @ 57.01s → `render\frames\12-final-line.jpg`
- end-card @ 59.13s → `render\frames\13-end-card.jpg`
