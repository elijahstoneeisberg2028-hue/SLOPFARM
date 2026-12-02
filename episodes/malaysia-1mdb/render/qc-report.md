# QC report — The Prime Minister’s $681 Million

- Episode: `malaysia-1mdb` · Case 004
- Checked: 2026-12-01T23:41:06.724Z
- Runtime: 0:46.23 (46.23 s)
- Result: **PASSED** — 0 critical (blocking) · 20 recommendations · technical checks 24 pass · 4 warn · 0 fail · 1 info
- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.

## Summary by category

| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |
|---|---|---|---|---|
| Technical | ⚠️ WARN | 23/1/0 | 0 | 1 |
| Research | ⚠️ WARN | 4/3/0 | 0 | 4 |
| Story | ⚠️ WARN | 4/1/0 | 0 | 2 |
| Retention | ✅ PASS | 5/0/0 | 0 | 3 |
| Visual | ⚠️ WARN | 3/2/0 | 0 | 9 |
| Packaging | ⚠️ WARN | 3/1/0 | 0 | 1 |

## CRITICAL

None — nothing blocks delivery.

## RECOMMENDATIONS

### Technical

- **major** `technical.inspection.frames-extracted` — Frames extracted: 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 000001d8aa516d00] Pattern type 'glob' was selected but globbing is not supported by this libavformat build)

### Research

- **major** `research.claim-status` — Cited claims not verified/interpretation: C01 (allegation).
  - → Verify these claims or stop citing them.
- **major** `research.review-pending` — 11 cited claim(s) await human source review: C01, C02, C04, C05, C06, C09, C10, C11, C12, C20….
  - → Approve sources in Dashboard → Sources, then re-run QC.
- **major** `research.uncited-support` (the-total · 10.7–15.0 s) — number "over $4.5 billion" is supported by C11, C16, which this scene does not cite.
  - → Add C11 to the scene's claims.
- **minor** `research.inputs.validation-warning` — Validation warning: scene 4 "the-total": claim C01 is an ALLEGATION — narration must not present it as proven.

### Story

- **minor** `hook.slow` (cold-open · 0.0–3.3 s) — The hook sentence ends at 3.3 s — after the High energy hook window of 2.5 s.
  - → Cut the hook to land its key fact within 2.5 s (try the Hook Lab).
- **minor** `context.exposition` (the-total · 3.5–10.6 s) _judgement_ — 7.1 s of context before the first escalation (about 3.8 s is the share).
  - → Merge the context scenes into one line, or weave the background into the escalation.

### Retention

- **minor** `length.mismatch` _judgement_ — 46.2 s against a recommended 55–60 s for 9 essential beat(s).
  - → There is room for one more documented beat.
- **minor** `sentence.passive` (the-fugitive · 29.4–32.0 s) _judgement_ — Passive voice — say who did what.
- **minor** `pacing.wps` (the-fugitive · 32.4–33.5 s) — Rushed sentence: 4.39 words/s.

### Visual

- **minor** `visual.repeat-overall` _judgement_ — The "counter" visual is used in 4 of 10 scenes.
  - → Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.
- **minor** `visual.caption-speed` (cold-open · 2.1–2.8 s) — Caption page reads at 25.1 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-speed` (the-fund · 6.5–7.2 s) — Caption page reads at 23.5 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.caption-short-page` (the-film · 15.3–15.6 s) — Caption page shows for 0.25 s (minimum 0.5 s).
- **minor** `visual.slow-scene` (the-bank · 21.8–29.2 s) _judgement_ — Scene "the-bank" holds for 7.3 s (High energy max 5 s); its own animation settles after 1.8 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.static-span` (the-bank · 24.2–27.4 s) — 3.2 s without a meaningful visual change (High energy allows 3 s).
  - → Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.
- **minor** `visual.caption-speed` (the-bank · 26.1–27.1 s) — Caption page reads at 20.2 chars/s (limit 20).
  - → Split the page or give it more time.
- **minor** `visual.slow-scene` (the-verdict · 33.8–39.5 s) _judgement_ — Scene "the-verdict" holds for 5.7 s (High energy max 5 s); its own animation settles after 1.0 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).
- **minor** `visual.slow-scene` (payoff · 39.5–46.2 s) _judgement_ — Scene "payoff" holds for 6.7 s (High energy max 5 s); its own animation settles after 1.9 s.
  - → Split the narration across two visuals, or schedule in-scene changes (see the shot plan).

### Packaging

- **minor** `packaging.title-hook-alignment` _judgement_ — The title shares no key word with the hook or the payoff — the viewer may not recognise the promised story.
  - → Echo the hook's key term or figure in the title.

## Category checks

| Category | Check | Result | Detail |
|---|---|---|---|
| Research | Narration facts supported | ✅ PASS | every number, date, name and quote in the narration is backed by a usable claim |
| Research | Legal wording matches legal stage | ✅ PASS | allegation / charge / conviction wording matches the cited claims |
| Research | Thumbnail figure backed | ✅ PASS | $681M ← C09 |
| Story | Opening | ✅ PASS | 79/100 · hook ends 3.3 s (high-energy window missed) · "$681 million hit a prime minister’s bank account." |
| Story | Structure | ✅ PASS | investigation · 10 role spans · Investigation: roles follow the investigation order in 100% of transitions. |
| Story | Payoff | ✅ PASS | 100/100 |
| Story | Curiosity | ✅ PASS | 93/100 · 1 loop(s), 0 still open at the end |
| Story | Length | ⚠️ WARN | 46.2 s vs recommended 55–60 s (55-60) |
| Retention | Overall retention score | ✅ PASS | 85/100 (narration basis, high-energy) |
| Retention | Momentum | ✅ PASS | 85/100 |
| Retention | Clarity | ✅ PASS | 86/100 |
| Retention | Pacing | ✅ PASS | 70/100 · 2.89 words/s |
| Retention | Dead zones | ✅ PASS | new information throughout |
| Visual | Visual pacing | ✅ PASS | both basis · 3.02 changes / 10 s · longest static 3.2 s · 6 visual types |
| Visual | Caption reading speed | ⚠️ WARN | 3/34 pages above 20 chars/s (max 25.1) |
| Visual | Caption page duration | ⚠️ WARN | 1 page(s) under 0.5 s · one-word pages 3% |
| Visual | Caption safe zone | ✅ PASS | all 34 pages inside 190–1540 px, x ≤ 960 |
| Visual | Text overflow | ✅ PASS | no [QC:overflow] logs in the render report |
| Packaging | Title accuracy | ✅ PASS | selected: "The Prime Minister’s $681 Million" — every fact supported |
| Packaging | Title ↔ hook ↔ payoff | ⚠️ WARN | shared with hook: — · with payoff: — |
| Packaging | Cover / thumbnail | ✅ PASS | thumbnails: thumbnail.jpg, thumbnail-wide.jpg · no cover frame selected |
| Packaging | Loop ending | ✅ PASS | No natural loop (51/100), and none is needed — the story closes on its own (closure 100%). Do not force one. |

## Technical detail

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (1 warnings) |
| Inputs | Validation warning | ⚠️ WARN | scene 4 "the-total": claim C01 is an ALLEGATION — narration must not present it as proven. |
| Research | Claims used on screen | ⚠️ WARN | 11 claims cited; not fully verified: C01 (allegation) |
| Research | Human source review | ⚠️ WARN | 11 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C01, C02, C04, C06, C10, C11, C12, C20, C24 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 46.23 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 111/111 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 34 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 13 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 12.91 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 2.0 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 46.30 s vs timeline 46.23 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 192 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.3 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ⚠️ WARN | 10 frame(s) extracted; FFmpeg analysis unavailable: ffmpeg failed ([in#0 @ 000001d8aa516d00] Pattern type 'glob' was selected but globbing is not supported by this libavformat build) |

## Inspection frames

- cold-open @ 2.42s → `render\frames\01-cold-open.jpg`
- the-gift @ 5.44s → `render\frames\02-the-gift.jpg`
- the-fund @ 9.12s → `render\frames\03-the-fund.jpg`
- the-total @ 13.56s → `render\frames\04-the-total.jpg`
- the-film @ 17.1s → `render\frames\05-the-film.jpg`
- the-yacht @ 20.58s → `render\frames\06-the-yacht.jpg`
- the-bank @ 26.57s → `render\frames\07-the-bank.jpg`
- the-fugitive @ 32.25s → `render\frames\08-the-fugitive.jpg`
- the-verdict @ 37.55s → `render\frames\09-the-verdict.jpg`
- payoff @ 43.69s → `render\frames\10-payoff.jpg`
