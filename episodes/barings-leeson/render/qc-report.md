# QC report — The Trader Who Broke Barings

- Episode: `barings-leeson` · Case 001
- Checked: 2026-11-30T23:53:24.893Z
- Runtime: 0:59.90 (59.90 s)
- Result: **PASSED** — 25 pass · 1 warn · 0 fail · 2 info

| Group | Check | Result | Detail |
|---|---|---|---|
| Inputs | Episode JSON valid | ✅ PASS | schema + editorial rules OK (0 warnings) |
| Research | Claims used on screen | ✅ PASS | 29 claims cited; all verified or labelled interpretation |
| Research | Human source review | ⚠️ WARN | 29 cited claim(s) not yet approved by a human reviewer (dashboard → Sources). |
| Research | Source discrepancies | ℹ️ INFO | C01, C10, C20, C21, C27, C28, C29 carry documented discrepancies — see research.md. |
| Assets | Required assets present | ✅ PASS | narration, music, sound effects and fonts found |
| Assets | Thumbnails | ✅ PASS | vertical 1080×1920 and wide 1280×720 present |
| Timeline | Narration never overlaps | ✅ PASS | minimum gap between scenes 0.27 s |
| Timeline | Runtime target | ✅ PASS | 59.90 s (target 40–65 s) |
| Subtitles | Coverage | ✅ PASS | 129/129 spoken words appear in subtitles (scenes with hidden captions excluded) |
| Subtitles | Sync to narration | ✅ PASS | 41 pages, all within scene bounds, no overlaps |
| Subtitles | Readability | ✅ PASS | ≤ 4 words / 24 chars per page |
| Subtitles | Timing source | ✅ PASS | word timings from forced alignment to the final audio (exact) |
| Audio | Narration verified by speech recognition | ✅ PASS | 17 sentences transcribed back and matched the script (no skipped or repeated words) |
| Render | Output file integrity | ✅ PASS | 29.52 MB, container mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Resolution | ✅ PASS | 1080×1920 (expected 1080×1920) |
| Video | Frame rate | ✅ PASS | 30.000 fps (expected 30) |
| Video | Encoding | ✅ PASS | h264 High · yuv420p · 3.7 Mb/s |
| Video | Duration matches timeline | ✅ PASS | 60.00 s vs timeline 59.90 s |
| Audio | Audio stream | ✅ PASS | aac · 48000 Hz · 2 ch · 195 kb/s |
| Render | Decode without errors | ✅ PASS | every frame decodes cleanly |
| Audio | Integrated loudness | ✅ PASS | -14 LUFS (target -14) |
| Audio | True peak | ✅ PASS | -1.3 dBFS (limit −1.0) |
| Video | No black frames | ✅ PASS | none detected |
| Video | No frozen picture | ✅ PASS | motion throughout |
| Audio | No dead air | ✅ PASS | no silence longer than 2.5 s |
| Layout | Text overflow | ✅ PASS | no text box overflowed during render |
| Render | Browser errors | ✅ PASS | none |
| Inspection | Frames extracted | ℹ️ INFO | 13 frames → render/frames/, contact sheet → render/contact-sheet.jpg |

## Inspection frames

![contact sheet](render/contact-sheet.jpg)

- cold-open @ 3.58s → `render/frames/01-cold-open.jpg`
- the-bank @ 7.27s → `render/frames/02-the-bank.jpg`
- the-trader @ 11.21s → `render/frames/03-the-trader.jpg`
- two-jobs @ 17.35s → `render/frames/04-two-jobs.jpg`
- account-88888 @ 23.99s → `render/frames/05-account-88888.jpg`
- losses-grow @ 29.51s → `render/frames/06-losses-grow.jpg`
- kobe @ 35.14s → `render/frames/07-kobe.jpg`
- flight @ 39.74s → `render/frames/08-flight.jpg`
- collapse @ 45.88s → `render/frames/09-collapse.jpg`
- one-pound @ 50.54s → `render/frames/10-one-pound.jpg`
- verdict @ 53.62s → `render/frames/11-verdict.jpg`
- final-line @ 56.94s → `render/frames/12-final-line.jpg`
- end-card @ 59.06s → `render/frames/13-end-card.jpg`
