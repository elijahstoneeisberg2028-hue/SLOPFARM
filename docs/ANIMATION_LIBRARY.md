# Animation library

Preview everything with **Dashboard → Animation library**, or `npm run it -- library` (renders `out/library-reel.mp4`). Field details are in `EPISODE_FORMAT.md`.

## Financial visualisation

| Visual | What it does |
|---|---|
| `lineChart` | Real price series from CSV (or inline points), left-to-right reveal, glowing head, live value and % change, gridlines with mono labels, event annotations that appear as the line arrives, source credit. Crimson tint when falling. |
| `barChart` | Sequential bars growing with counting labels, custom display strings (e.g. `£200M+`), per-bar accents. |
| `counter` | Odometer roll to a figure (digits roll independently, thousands separators), riser + impact sound, flash on landing, progress rule, sublabel. |
| `comparison` | Two proportional bars (e.g. capital vs losses) with a verdict line. |
| `pie` | Donut with animated sweep and legend. |
| `ticker` | Terminal quote panel with scrolling tape. |
| `balanceSheet` | Ledger table (reported vs actual), rows rising in, double-ruled total. |
| `timeline` | Vertical timeline with drawing spine and staggered events. |

Every data visual supports `illustrative`, `sourceId`, `sourceLabel`.

## Storytelling

| Visual | What it does |
|---|---|
| `title` | Kicker, drawing rule, auto-fit serif title, subtitle, date, optional illustration. |
| `headlines` | Stack of paper clippings dropping in with rotation; marked as reconstructions. |
| `newspaper` | Full front page with masthead, edition rule, headline, column greeking, duotone illustration, stamp, slow zoom. |
| `document` | Typed archival document: lines typewritten in, marker highlights, redactions, stamp. |
| `evidence` | Exhibit card with gold label tab, details table, stamp. |
| `person` | Subject file: silhouette with scanning line and corner brackets, name, role, facts. |
| `company` | Company card with illustration, founding year, location, tagline, facts. |
| `date` | Tear-off calendar page, typewriter date or rubber stamp. |
| `map` | Natural Earth map with country highlights, pulsing markers, animated great-circle routes, zoom. |
| `split` | Two-box diagram joined by a central element (separation-of-duties style), verdict stamp. |
| `quote` | Verified quotes only, large serif italics, attribution. |
| `verdict` | Court, date, defendant, slammed sentence, charges, gavel strike. |
| `consequences` | Aftermath list with accent bars and values. |
| `kinetic` | Kinetic typography: `stack`, `typewriter`, `impact`, `reveal`, with gold/crimson emphasis. |
| `illustration` | Full-stage illustration with kicker/headline. |
| `image` | Archival photograph or user asset: sepia/duotone/mono treatment, photographic print border, Ken Burns move toward a focus point, mandatory credit line. |
| `endCard` | Logo draws on, wordmark, tagline, CTA, optional next case. |

## Illustrations (original vector art, `src/components/Illustrations.tsx`)

`bankFacade` (columns draw up, lit windows) · `tradingPit` (pit rings, waving traders, live board) · `quoteBoard` (flickering futures grid) · `skyline` (parallax towers, lit windows) · `seismograph` (scrolling trace, shock + camera shake) · `ledger` (open ledger, entries in red) · `banknotes` (generic notes fanning) · `silhouette` (faceless subject with rim light) · `airplane` (flight arc) · `gavel` (strike + ring) · `prisonBars` · `documents` (redacted stack).

## Motion primitives

`rise`, `slideIn`, `stampIn`, `typed`, `prog`, `jitter` (`src/design/motion.ts`); `Headline` (auto-fit), `Marked` (inline emphasis), `Label`, `Rule`, `Stamp`, `HonestyTag`, `SourceCredit`, `Odometer`.

## Backgrounds & atmosphere

Seven grounds, accent floor glows, vignette, 12 fps film grain, dust motes, light sweep, camera drift.

## Transitions

`cut fade dip slideUp slideLeft push wipe ledger iris flash shutter` (see DESIGN_SYSTEM.md).

## Automatic sound design

Each visual brings its own cues unless a scene sets `sfx`: counters get a riser + impact, documents paper + typewriter + stamp, newspapers paper, dates an impact or stamp, verdicts an impact, charts a pulse or ticks, maps a soft whoosh, the end card a bell; transitions add whooshes, the flash an impact, the shutter a stamp. Music beds (`tension`, `investigation`, `elegy`) duck under narration.
