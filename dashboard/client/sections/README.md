# Dashboard sections — conventions for feature authors

Each feature owns its files here (UI) and one module in `dashboard/routes/` (API). Do not edit `main.tsx`, `lib.tsx`, `styles.css`, `server.ts`, `jobs.ts` or `context.ts`; ask the infrastructure owner for changes.

## Files
| Section | Component | CSS prefix | API module |
|---|---|---|---|
| `StudioHome.tsx` (#/home) | `StudioHomePage` | `home-` | `routes/home.ts` (/api/studio…) |
| `StoryRadar.tsx` (#/radar[/storyId]) | `StoryRadarPage` | `radar-` | `routes/radar.ts` (/api/stories…, /api/scoring…) |
| `StoryLabTab.tsx` + `story/*Panel.tsx` (tab `story`) | `StoryLabTab`, `StructurePanel`, `HooksPanel`, `ScriptsPanel`, `RetentionPanel` | `slab-` | `routes/hooks.ts`, `routes/retention.ts`, `routes/scripts.ts` |
| `ShotsTab.tsx` (tab `shots`) | `ShotsTab` | `shots-` | `routes/shots.ts` (/shots…, /pacing…) |
| `PackagingTab.tsx` (tab `package`) | `PackagingTab` | `pkg-` | `routes/packaging.ts` (/packaging…, /publish…) |
| `CompareTab.tsx` (tab `compare`) | `CompareTab` | `cmp-` | `routes/scripts.ts` (/compare…) |
| `QcTab.tsx` (tab `qc`) | `QcTab` | `qc-` | `routes/qc.ts` (/qc…) |
| `PerformancePage.tsx` (#/performance) | `PerformancePage` | `perf-` | `routes/analytics.ts` (/api/analytics…) |
| `ExperimentsPage.tsx` (#/experiments) | `ExperimentsPage` | `exp-` | `routes/analytics.ts` (/api/experiments…) |
| `InsightsPage.tsx` (#/insights) | `InsightsPage` | `ins-` | `routes/analytics.ts` (/api/insights…) |
| `SettingsPage.tsx` (#/settings) | `SettingsPage` | `set-` | `routes/settings.ts`, `routes/ai.ts` (/api/ai…) |
| `LibraryPage.tsx` (#/library) | `LibraryPage` | `lib-` | — |

Keep the exported component names and props exactly as they are: episode tabs and Story Lab panels take `EpisodeTabProps` (`{d, reload, run?, busy?}` where `d` is the `GET /api/episodes/:id` payload); pages take no props. Split large sections into more files next to them (`sections/story/hooks/*.tsx` etc.).

## Imports
- From `sections/*.tsx`: `import {Card, Badge, useApi, …} from '../lib';`
- From `sections/story/*.tsx`: `import … from '../../lib';`
- Isomorphic logic and types: `import type {HookSet} from '../../../intel/schema';` — never import Node-only code (`pipeline/*`, `node:*`) into the client.

`lib.tsx` provides `api`, `ApiError`, `useApi`, `useToast`, `useJob`/`JobPanel`, `EpisodePlayer`, `Issues`, `go`/`useHashSegments`, formatters (`fmtS`, `fmtPct`, `fmtNum`, `fmtSec`, `fmtDate`) and the kit: `Card`, `Badge`, `PageHead`, `Empty`, `ScoreBar`, `SeverityBadge`, `FindingList`, `KV`, `SubTabs`, `TimelineStrip`, `Sparkline`, `BarRows`, `SortableTable`, `WordDiff` (+ `diffWords`, `toneColor`).

## CSS
- Put styles in the `.css` file next to your component; `dashboard/build.ts` concatenates every `sections/**/*.css` (sorted by path) after `styles.css` into `dist/styles.css`. Do not import CSS from TSX.
- Prefix every class with your section prefix (table above). Reuse the global classes (`card`, `grid`, `cols-2`, `row`, `btn`, `btn primary`, `tab`, `badge`, `t`, `mono`, `muted`, `field`, `text`, `code`, `empty`) and the kit's `k-*` classes rather than restyling them.
- Palette tokens: `--bg --panel --panel-2 --line --text --muted --gold --gold-2 --red --green --amber`; fonts `--serif` (Newsreader headings), `--sans` (Archivo condensed labels), `--mono` (IBM Plex Mono numbers). Crimson (`--red`) only for danger, loss or critical; no gradients, no glossy cards.

## Routing
- Hash routes: `#/home` · `#/radar[/<storyId>]` · `#/library` · `#/voice` · `#/performance` · `#/experiments` · `#/insights` · `#/settings` · `#/new` · `#/episode/<id>/<tab>[/<sub>]`.
- Read the route with `useHashSegments()` (e.g. `['radar', storyId]`, `['episode', id, 'story', 'hooks']`) and navigate with `go('#/radar/' + id)`. The Story Lab owns the 4th episode segment (`structure | hooks | scripts | retention`); another tab may use its own 4th segment for a sub-view.
- New top-level pages or tabs are added to `main.tsx` by the infrastructure owner.

## API conventions
- One module per feature in `dashboard/routes/`, exporting `register(app, ctx)`. Wrap every route in `ctx.handler(fn)`: return a JSON-serialisable value (`undefined` → `{ok: true}`); throw `PipelineError(message, details)` (`pipeline/log.ts`) for user-facing failures → `400 {error, details}`.
- Stay inside your namespace (see each module's doc comment): `/api/episodes/:id/<feature>…` for per-episode data, `/api/<feature>…` for channel-wide data. GET reads, POST creates/runs, PUT replaces, DELETE removes.
- Validate request bodies with the Zod schemas in `intel/schema.ts`; never write `episodes/**/episode.json` or `research.json` except through an explicit, user-triggered "apply" action that snapshots first.
- Long or heavy work is a job: `ctx.registerJob('hooks.generate', {scope: 'episode', exclusive: false, run: async ({episodeId, params, force, emit}) => …})` in `register`, then start it from a route with `ctx.startJob(type, {episodeId, params, force})` → `{id}`, or from the client with `api('POST', '/api/episodes/:id/jobs', {type, force, params})` / `api('POST', '/api/jobs', {type, params})` (both return `{jobId}`). Follow it with `useJob().follow(jobId)` and show `<JobPanel job={job} />`. Name job types `<feature>.<action>`; leave `exclusive` at its default (true) only for GPU/CPU-heavy work (narration, rendering). A job's return value arrives in the `done` event as `data.result` and via `GET /api/jobs/:id`.
- `pipeline/log` output written inside a job streams to that job's console automatically.
