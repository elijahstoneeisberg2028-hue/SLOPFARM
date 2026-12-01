# Analytics, insights and experiments

How the studio learns from published Shorts: import what YouTube reports, join it with what we produced, and say only what the sample supports.

**Integrity rule.** No metric is ever estimated, interpolated or filled in. A number is stored only when a YouTube Studio export, the editor (manual snapshot) or the YouTube Data API states it. Missing cells stay missing and reduce `n`.

Code: `intel/stats.ts`, `intel/insights.ts`, `intel/experiments.ts` (isomorphic) · `pipeline/intel/analytics.ts`, `features.ts`, `insights.ts`, `experiments.ts`, `studio.ts` · CLI `pipeline/intel/commands/{analytics,studio}.ts` · API `dashboard/routes/{analytics,settings,home}.ts` · UI Performance / Experiments / Insights / Studio home / Settings.

## Storage

| Path | Contents |
|---|---|
| `workspace/analytics/videos/<videoId>.json` | `VideoRecord`: title, publishedAt, durationSeconds, url, `episodeId` link, `snapshots[]`, `retention` curve |
| `workspace/analytics/imports/<timestamp>-<hash>-<name>` | byte-for-byte copy of every imported file (audit trail) |
| `workspace/analytics/experiments/<id>.json` | `Experiment` |
| `episodes/<id>/lab/features.json` | `EpisodeFeatures` (production features, regenerated on demand) |
| `workspace/config/settings.json` | `StudioSettings` (pacing default, AI provider, SEC user agent, YouTube key env-var name) |

## Import formats

Both are the CSVs YouTube Studio produces under **Analytics → Advanced mode → Export → Comma-separated values** (the `Table data.csv` and chart files inside the zip). Parsing: UTF-8 with or without BOM, delimiter auto-detected (`,` `;` tab), quoted fields with doubled quotes and embedded newlines, CRLF. Header matching is case-insensitive and ignores punctuation, so `Impressions click-through rate (%)` matches `impressions click through rate`.

### 1. Table export (`kind: table`)

One row per video. The `Total` row (first cell `Total`, or an empty id and title) is skipped.

| Field | Accepted headers | Stored as |
|---|---|---|
| id (required) | Content, Video, Video ID, Content ID, ID | `videoId` |
| title | Video title, Title, Content title | record title (needed for a new record) |
| publishedAt | Video publish time, Publish time, Published, Publish date | ISO date |
| duration | Duration, Video duration, Length | seconds |
| views | Views | count |
| engagedViews | Engaged views | count |
| watchTimeHours | Watch time (hours) | hours |
| avgViewDuration | Average view duration | seconds — `H:MM:SS`, `M:SS`, ISO `PT1M5S` or plain seconds |
| avgPctViewed | Average percentage viewed (%) | percent (may exceed 100 for looping Shorts) |
| viewedPct | Stayed to watch (%), Viewed (%), Viewed vs. swiped away | percent 0–100 |
| swipedAwayPct | Swiped away (%) | percent 0–100 |
| likes / shares / comments | Likes · Shares · Comments added | counts |
| subscribersGained / Lost | Subscribers gained · Subscribers lost | counts |
| impressions / impressionsCtr | Impressions · Impressions click-through rate (%) | count · percent |

Numbers accept thousands separators and `%`; `—`, `-`, `n/a` and empty cells are treated as missing. A net `Subscribers` column alone is ignored with a warning (gained and lost cannot be recovered from it). Values that fail validation (negative counts, percentages above 100) are rejected with a warning — no snapshot is written for that row.

### 2. Audience-retention export (`kind: retention`)

One row per position point, optionally several videos in one file (a `Content`/`Video` column), else `--video <id>`.

| Column | Accepted headers | Normalisation |
|---|---|---|
| position | Video position (%), Elapsed video time (%) / ratio, Position | `t` in 0..1 (percent when the header says % or any value > 1) |
| absolute (required) | Audience retention (%), Absolute audience retention, Audience watch ratio | `ratio` (percent when header says % or any value > 3; can exceed 1 with rewatches) |
| relative (optional) | Relative audience retention, Relative retention performance | `relative` (0..1 scale, 0.5 = typical) |

The latest retention import replaces the stored curve (it is a curve, not a time series).

### Re-imports, linking, manual data

- **Idempotent.** A table row whose metrics equal an existing CSV snapshot for the same video is counted as a duplicate and not stored again. A changed export (later period, more views) adds a new snapshot.
- **Auto-link.** A new or unlinked video is linked to an episode when its title equals — exactly, then after normalisation (accents, case, hashtags, punctuation, `&`/`and`) — exactly one episode's `meta.title` or its selected packaging title. Ambiguous or no matches stay unlinked and are listed in the import result. `--episode <id>` links a single-video export directly; `it analytics link <videoId> <episodeId>` links manually.
- **Manual snapshots** (`it analytics add`, dashboard form) are stored with `source: manual`; they go through the same validation.
- **Public statistics** (`it analytics fetch --video <id>`) call YouTube Data API v3 `videos.list?part=statistics,snippet,contentDetails` only when the environment variable named in Settings (`discovery.youtubeApiKeyEnv`, default `YOUTUBE_API_KEY`) is set. It stores views, likes and comments as a `source: api` snapshot (plus publish date/duration when missing). The key is never stored, logged or returned by the API (`youtubeKeySet` is a boolean).

### What the YouTube Analytics API (OAuth) would add — not implemented

The Data API key gives only public counters. The owner-only **YouTube Analytics API v2** (`youtubeAnalytics.reports.query`, OAuth 2.0 scope `yt-analytics.readonly` for the channel owner) would provide, without manual exports:
- per-video `averageViewDuration`, `averageViewPercentage`, `estimatedMinutesWatched`, `subscribersGained/Lost`, `shares`, `engagedViews` on a daily grain (dimension `day`), so snapshots would have true `periodStart`/`periodEnd`;
- audience retention via dimension `elapsedVideoTimeRatio` with metrics `audienceWatchRatio` and `relativeRetentionPerformance` (100 points per video);
- traffic sources (`insightTrafficSourceType`, which would fill `trafficSources`, including the Shorts feed share).
It needs a Google Cloud OAuth client, a consent flow and refresh-token storage; Shorts "Stayed to watch / Swiped away" is not exposed by the API as of this writing and would still come from Studio exports. Until then, imports are manual by design.

## Production features (`extractFeatures`)

Reads `episode.json` and the lab files and writes `lab/features.json`: selected hook (strategy, text, word count, seconds), story structure, retention score / wps / duration / duration format, visual pacing (changes per 10 s), visual type histogram, caption style, pacing profile, selected title strategy, loop strategy, narration engine and speed, story id, category and opportunity score. Fields whose source file does not exist are left undefined — never guessed.

## Metric definitions (analysis)

For each linked video the analysis value of a metric is taken from the **most recent snapshot that reports it**. Count metrics are converted to rates **within one snapshot** so periods never mix:

| Metric | Definition |
|---|---|
| `viewedPct` | Shorts "Stayed to watch" share of feed views, % |
| `avgPctViewed` | Average percentage viewed, % (looping can exceed 100) |
| `avgViewDuration` | Average view duration, seconds |
| `subscribersGained` | subscribers gained per 1 000 views |
| `shares` | shares per 1 000 views |

When several videos are linked to the same episode, the one with the most views represents it, so the unit of analysis is the **episode** and `n` counts episodes.

## Methodology (`intel/stats.ts`, `intel/insights.ts`)

- **Determinism.** All resampling uses `mulberry32` seeded from an FNV hash of the data, so the same data always gives the same intervals.
- **Group means** — 90 % percentile bootstrap CI (2 000 resamples). Groups are compared only when **n ≥ 3** episodes; smaller groups are listed as suppressed, never reported.
- **Shrinkage** — empirical-Bayes (normal–normal) shrinkage of group means toward the grand mean: σ² = pooled within-group variance, τ² = max(0, var(group means) − mean(σ²/nᵢ)), weight wᵢ = τ²/(τ² + σ²/nᵢ). Rankings use shrunk means, so a lucky 3-episode group does not top the table.
- **Differences** — Welch t interval (Welch–Satterthwaite df, t quantile approximation) for small arms; bootstrap difference CI when both arms have n ≥ 8.
- **Correlations** — Spearman ρ (and Pearson r) with bootstrap 90 % CI, reported only when **n ≥ 8**.
- **Trend** — Spearman ρ between publication order and the metric (n ≥ 8; with 3–7 dated episodes only the mean is reported).
- **Confidence** — `low` when n < 10, when CIs overlap, or when an interval includes zero; `high` needs n ≥ 20 (groups) / n ≥ 30 and |ρ| ≥ 0.5 (correlations) with intervals excluding zero; otherwise `medium`.
- **Statements** always state the sample size and interval, e.g. "…in the current sample of 12 episodes (90 % CI …)", and every insight carries the caveat that **correlation is not causation**.
- **Recommended experiments** target controllable variables (hook strategy, structure, duration format, pacing profile, caption style, title strategy, …) where the evidence is weakest (low confidence or overlapping intervals).

## Experiments (`intel/experiments.ts`)

An experiment names one variable, a control and a treatment arm (episode ids), a hypothesis and metrics. Lifecycle: `planned → running → concluded | abandoned` (running ↔ planned, concluded → running to reopen, abandoned → planned); concluding requires a decision (`adopt | reject | inconclusive | extend`). An episode may not sit in both arms.

`evaluateExperiment` returns one `ExperimentResult` per metric: arm means, n and CIs, the treatment − control difference and its 90 % CI (Welch below n = 8 per arm, bootstrap above), or `insufficient-data` when an arm has fewer than 2 episodes with the metric. **Confounds** are the other production features (from `features.json`) that differ between arms — sets of categorical values that differ, numeric arm means that differ by more than 15 % — excluding the tested variable; more than one confound triggers a warning that the result cannot be attributed to the variable. Confounded or overlapping results are always `low` confidence.

## Commands and API

CLI: `it analytics import <file> [--kind auto|table|retention] [--episode <id>] [--video <id>]` · `it analytics list` · `it analytics show <videoId>` · `it analytics link <videoId> <episodeId>` · `it analytics add <videoId> --views … --viewed-pct …` · `it analytics fetch --video <id>` · `it experiment list|create|show|evaluate|conclude` · `it insights` · `it studio`.

API: `GET /api/analytics/videos`, `GET /api/analytics/videos/:videoId`, `POST /api/analytics/import {name, content}`, `POST /api/analytics/videos/:videoId/snapshots`, `POST /api/analytics/videos/:videoId/link {episodeId}`, `GET /api/insights`, `GET|POST /api/experiments`, `GET|PATCH /api/experiments/:id`, `GET /api/experiments/:id/results`, `GET /api/episodes/:id/features`, `GET|PUT /api/settings`, `GET /api/studio/status`.

## Limitations

- Small channels have small samples: with fewer than 10 episodes every insight is low confidence, and most comparisons are suppressed. That is the intended behaviour.
- Observational comparisons are confounded by story, topic, publish timing, platform changes and video age (older videos have had longer to accumulate views). Use experiments to test a choice.
- Experiments are not randomised A/B tests on the platform; arms are sequential uploads, so time effects remain a confound.
- Imports reflect whatever period the export covered; snapshot periods are not inferred. Compare videos at similar ages where possible.
- Title auto-linking requires the published title to match the episode or selected packaging title; renamed videos must be linked manually.
- The YouTube Analytics API (OAuth) is not implemented (see above).
