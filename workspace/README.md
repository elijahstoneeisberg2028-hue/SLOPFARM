# workspace/ — the channel's own data

Everything the retention engine learns or decides at **channel level** lives here: story candidates, analytics, experiments and settings. Keep this folder under version control — it is the channel's memory and is small JSON only. (Per-episode artefacts — hooks, script versions, reports, shot plan, packaging — live in `episodes/<id>/lab/`.)

| Path | Contents | Schema (`intel/schema.ts`) |
|---|---|---|
| `config/settings.json` | studio settings: default pacing profile and format, AI provider (`none` / `manual` / `anthropic`), model and effort, discovery options | `StudioSettings` |
| `config/scoring.json` | Story Radar opportunity weights + change history | `ScoringWeights` |
| `stories/<id>.json` | one story candidate each: summary, sources, measured signals, criterion assessments, status | `StoryCandidate` |
| `analytics/videos/<videoId>.json` | one published (or local) video each: metric snapshots, audience retention, linked episode | `VideoRecord` |
| `analytics/imports/` | YouTube Studio CSV exports as imported (`*.tmp` partial imports are git-ignored) | — |
| `experiments/<id>.json` | hypotheses with control / treatment episodes and the decision taken | `Experiment` |
| `briefs/` | channel-wide AI prompt briefs (Markdown) and their imported responses | — |

## Rules

- Files are written only through `pipeline/intel/store.ts`, which validates against the schema, applies defaults and replaces files atomically. Hand edits are fine; an invalid file is reported with the exact field path.
- Every model has a `version` field (1 today). Incompatible shape changes bump it and add an upgrade function to `MIGRATIONS` in `pipeline/intel/store.ts`; older files are upgraded on read.
- Nothing here is guessed: external signals (page views, saturation …) are recorded only when measured, with the method and date.
- No secrets: API keys stay in environment variables (`settings.discovery.youtubeApiKeyEnv` names the variable; the Claude API uses `ANTHROPIC_API_KEY`).

Paths are defined once in `pipeline/intel/paths.ts` (`workspacePaths`, `labPaths`).
