# Quality control

`npm run it -- qc <id>` (also the last step of `produce`) writes `render/qc-report.json`, `render/qc-report.md`, `render/frames/*.jpg` (one per scene) and `render/contact-sheet.jpg`.

The report keeps every technical check and field it always had (`passed`, `summary`, `checks`, `frames`, `contactSheet`, `target`) and adds:

- `categories` — `technical · research · story · retention · visual · packaging`, each `{status: pass|warn|fail, checks, findings}`;
- `critical` — the blocking findings;
- `recommendations` — every other finding above `info`, most severe first;
- `notes` — analyzers that could not run (the report is still produced).

## Blocking rule

**`passed` = no finding that is `severity: critical` AND `subjective: false`, in any category.**
Objective, measured problems (a failed technical check, an unsupported fact, legal wording beyond the research's legal stage, a fabricated title or thumbnail figure) block delivery. Editorial judgements (`subjective: true`: weak hook, flat ending, one-word caption flicker …) never block — they are recommendations, however severe.

A category is `fail` when it holds a blocking finding or a failed check, `warn` when it holds a critical/major finding or a warned check, else `pass`.

## Categories

| Category | Source | Main rule ids |
|---|---|---|
| Technical | the legacy checks below; `fail` → critical, `warn` → major, `info` → info (all objective) | `technical.<group>.<check>` e.g. `technical.render.master-video-exists`, `technical.audio.true-peak` |
| Research | `validateEpisode`, research.json, `checkTextSupport` of every narrated scene against verified/interpretation claims | `research.validation` (critical), `research.unsupported-fact` (critical, per scene with time), `research.legal-stage` (critical: "convicted"/"fraud"/"charged" beyond the cited claims' `legalStage`; hedged "accused of" only needs an accusation), `research.thumbnail-figure` (critical), `research.review-rejected` (critical), `research.review-pending` (major, non-blocking), `research.claim-status`, `research.uncited-support`, `research.discrepancy` |
| Story / Retention | `analyzeEpisode(id)` (narration basis when the manifest is current) | the retention engine's own rules (`hook.*`, `deadzone`, `payoff.*` …); checks: opening, structure, payoff, curiosity, length, overall, momentum, clarity, pacing, dead zones |
| Visual | `analyzeVisualPacing(id, {render: true})` when the master exists (plan basis otherwise) + caption pages from `subtitles/captions.json` + `[QC:overflow]` logs in `render-report.json` | `visual.caption-speed` (> 20 chars/s), `visual.caption-short-page` (< 0.5 s), `visual.caption-one-word` (> 30 % one-word pages, judgement), `visual.caption-line-length` (> 32 chars/line), `visual.safe-zone`, `visual.text-overflow`, plus the pacing analyzer's rules |
| Packaging | `lab/packaging.json` (selected title, else recommended, else `meta.title`), rendered thumbnails, selected cover | `packaging.title-unsupported` (critical), `packaging.title-legal-stage` (critical), `packaging.title-promise` (major: "secret", "nobody", "billion", superlatives … not delivered by the script/claims), `packaging.title-length`, `packaging.title-hook-alignment` (judgement), `packaging.no-cover`, `packaging.not-prepared` |

`qc-report.md` opens with a summary table per category, then **CRITICAL**, then **RECOMMENDATIONS** (grouped by category), then the category checks and the technical detail and frames.

## Technical checks (unchanged)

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
| Audio | Narration files | ffprobe | file length ≠ manifest; words beyond audio; ffprobe missing (fail) |
| Render | Output integrity | ffprobe | tiny/corrupt/unreadable file |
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

## Packaging and publishing

`npm run it -- package <id> [--ai] [--no-covers]` writes `lab/packaging.json` and `lab/covers/cover-<sec>.jpg`:

- **Titles** (`intel/titles.ts`): ≥ 8 options across the strategies `curiosity-gap, specific-number, contradiction, character, consequence, question, how, label`, built only from usable claims and known names; each lists its claims. Criteria: curiosity, specificity, clarity, relevance, uniqueness (vs the other options and other episodes' titles), length (ideal 30–50 chars, hard max 70), accuracy. An unsupported fact, unknown/unusable claim, legal overstatement or > 70 chars makes a title **ineligible** (it cannot be selected). Flags: `title.unsupported-fact`, `title.unknown-claim`, `title.unusable-claim`, `title.legal-stage`, `title.promise-unsupported` (misleading clickbait), `title.too-long`, `title.long`, `title.hype`, `title.all-caps`, `title.duplicate-episode`. Surface fit 0..1 for `shortsFeed` (title secondary to the first frames → short + curious), `search` (subject/entity keywords), `browse` / `channelPage` (clarity + intrigue).
- **Cover frames** (`intel/covers.ts`): ≤ 6 moments, one per scene, where a key visual has fully revealed, clear of transitions, with little caption text, preferring the key figure; rendered as stills unless `--no-covers` (skipped with a note when the Remotion bundle cannot render). Evaluated for legibility at feed size, single focal point, figure supported (`cover.figure-unsupported` → ineligible), match with the hook (`cover.caption` when captions compete).
- **Thumbnail concepts**: `CoverOption` kind `thumbnail` holding `episode.thumbnail` overrides (layout, kicker, headline from top titles, figure + figureClaim only from supported claims). They are **not rendered**: `pipeline/render.ts` renders thumbnails only from the episode into `thumbnail/`, and `episode.json` is never written by packaging.
- **Loop** (`intel/loop.ts`, also `npm run it -- loop <id>`): closure, recontextualisation, transition naturalness, irritation risk and strategies (echo, callback, question-return, visual-match, cut-to-open) composed only from existing lines, claims and visuals. A loop is never forced: a closed story without a natural loop is fine.
- `it package <id> select title|cover|thumbnail <optionId> [--reason …]` records a Selection (`override: true` when it differs from the recommendation); `it package <id> add-title --text … --strategy … [--claims …]` adds and evaluates an editor title; `it package <id> import-titles <file>` imports AI-brief titles.

`npm run it -- publish <id>` writes `lab/publish/metadata.json` (title, description with sources from `pipeline/reports.ts`, tags, language, video, SRT, cover time/file, thumbnail, checklist), `description.txt` and `checklist.md` (✓/✗ with the fix for: QC passed, cited claims approved, title selected, title supported, cover selected, thumbnail ready, loop checked, master rendered, captions).

Discovery surfaces: the **Shorts feed** autoplays the video — its first frames are the packaging there, not the thumbnail. The **channel page, search and browse** show the title and cover.

Dashboard: **QC** tab (category scorecards, critical first, recommendations by category with seek, checks, frames/contact sheet) and **Packaging** tab (titles, covers & thumbnails, loop, publish kit). API: `GET /api/episodes/:id/qc`, `GET /api/episodes/:id/packaging`, `POST …/packaging/prepare` (job `packaging`), `POST …/packaging/titles`, `POST …/packaging/select`, `GET /api/episodes/:id/loop`, `POST /api/episodes/:id/publish/prepare`, `GET /api/episodes/:id/publish`.

## Inspection workflow

1. Open `render/contact-sheet.jpg` (or **Dashboard → QC → Frames**) and look at every scene frame.
2. Watch the master in the dashboard at full screen on a phone-sized window.
3. Resolve every CRITICAL finding; read the recommendations.
4. Approve sources in **Sources**, then re-run QC to clear the review recommendation.
5. Prepare packaging, select a title and cover, then `publish` and work through the checklist.

## Sample episode result (barings-leeson)

Technical: PASSED — 25 pass · 1 warn (human source review pending, by design) · 0 fail. 63.8 s, 1080×1920, 30 fps, H.264 High yuv420p, AAC 48 kHz stereo, −14.0 LUFS integrated, −1.5 dBTP, 41 caption pages covering all 129 spoken words, no overflow, no black/frozen frames, no dead air. Categorised checks in memory: no unsupported facts or legal overstatements; 0 blocking findings. Packaging: 20 eligible titles (recommended "Barings lost £827 million. Then ING bought it for £1"), 5 cover frames (recommended 47.51 s, the £827M counter), 3 thumbnail concepts, natural loop 86/100. Publish checklist: not ready until sources are approved and a title and cover are selected.
