# Quality control

`npm run it -- qc <id>` (also the last step of `produce`) writes `render/qc-report.json`, `render/qc-report.md`, `render/frames/*.jpg` (one per scene) and `render/contact-sheet.jpg`. A report **passes** when no check fails; warnings need a human look.

| Group | Check | Method | Fails / warns when |
|---|---|---|---|
| Inputs | Episode JSON valid | schema + editorial rules | any validation error (warnings listed individually) |
| Research | Claims used on screen | cross-reference | cited claims not verified/interpretation (warn) |
| Research | Human source review | `review.status` | cited claims not approved (warn) |
| Research | Discrepancies | `discrepancy` fields | info |
| Assets | Required assets | file checks | missing narration, music, SFX or fonts |
| Assets | Thumbnails | file checks | missing (warn) |
| Timeline | Scene lengths | timeline | < 1.2 s or > 12 s (warn) |
| Timeline | Narration never overlaps | timeline | two scenes' speech overlap |
| Timeline | Runtime target | timeline | outside 40–65 s (`--min/--max`) (warn) |
| Subtitles | Coverage | words vs pages | words missing from subtitles |
| Subtitles | Sync | page bounds | pages outside their scene or overlapping |
| Subtitles | Readability | limits | pages over the character budget (warn) |
| Subtitles | Timing source | manifest | estimated timings (imported audio) (warn) |
| Audio | Narration files | ffprobe | file length ≠ manifest; words beyond audio |
| Render | Output integrity | ffprobe | tiny/corrupt file |
| Video | Resolution, frame rate, encoding | ffprobe | not 1080×1920, not 30 fps, not H.264 yuv420p |
| Video | Duration matches timeline | ffprobe | difference > 0.15 s |
| Audio | Audio stream | ffprobe | missing / not AAC |
| Render | Decode without errors | full `ffmpeg -v error` decode | any decode error |
| Audio | Integrated loudness / true peak | `ebur128` | not within ±1 LU of target / peak above −1 dBTP (warn) |
| Video | Black frames | `blackdetect` | black ≥ 0.4 s (warn) |
| Video | Frozen picture | `freezedetect` | static ≥ 2.5 s (warn) |
| Audio | Dead air | `silencedetect` | silence ≥ 2.5 s (warn) |
| Layout | Text overflow | browser logs during render | any text box overflowed (warn) |
| Render | Browser errors | browser logs | errors during render (warn) |

## Inspection workflow

1. Open `render/contact-sheet.jpg` (or **Dashboard → QC**) and look at every scene frame.
2. Watch the master in the dashboard at full screen on a phone-sized window.
3. Approve sources in **Sources**, then re-run QC to clear the review warning.

## Sample episode result (barings-leeson)

PASSED — 24 pass · 1 warn (human source review pending, by design) · 0 fail. 63.8 s, 1080×1920, 30 fps, H.264 High yuv420p, AAC 48 kHz stereo, −14.0 LUFS integrated, −1.5 dBTP, 41 caption pages covering all 129 spoken words, no overflow, no black/frozen frames, no dead air.
