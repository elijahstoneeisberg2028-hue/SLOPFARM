# Episode format (`episode.json`)

The authoritative definition is `src/schema/episode.ts`; the machine-readable version is `schema/episode.schema.json`. Unknown visual types or wrong field types are rejected with a precise path (e.g. `scenes[3].visual.bars[0].value: Expected number`).

## Top level

| Field | Type | Default | Purpose |
|---|---|---|---|
| `id` | string `a-z0-9-` | — | must equal the folder name |
| `caseNumber` | string | `"000"` | shown as CASE 001 |
| `meta` | object | — | `title, description, subject, period, location, hook, tags[], language` |
| `format` | object | 1080×1920 @30 | `width, height, fps` |
| `voice` | object | Chatterbox `gb-male` turbo | `engine (chatterbox|kokoro|import), voice, model, exaggeration, cfgWeight, temperature, seed, verify, speed, pronunciation[], sentencePause, leadIn` — see VOICE.md |
| `audio` | object | | `music {track|null, volume, duckTo}`, `sfx {enabled, volume}`, `narrationVolume`, `targetLufs` |
| `captions` | object | editorial, lower, 68 px | `enabled, position, fontSize, maxWordsPerPage, maxCharsPerPage, minPageSeconds, offsetSeconds, style (editorial|boxed|minimal), uppercase` |
| `research` | object | `research.json`, strict | `file`, `gate` (`strict` blocks unverified claims; `warn` only warns) |
| `branding` | object | all on | `showBug, showCaseFile, showProgress` |
| `scenes` | array | — | see below |
| `thumbnail` | object | — | see below |

Music tracks: `tension`, `investigation`, `elegy` (or `null`). Add your own WAV to `public/audio/music/`.

## Scene

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique |
| `beat` | `cold_open|context|operation|escalation|reveal|consequences|final_line|end_card|other` | descriptive only |
| `narration` | string | spoken text. `*gold*`, `**crimson**` emphasis in subtitles; `[pause 0.6]` inserts silence. Write numbers naturally (`£827 million`, `1995`, `6½ years`) |
| `audioFile` | string | use recorded audio instead of TTS (path in the episode folder) |
| `duration` | `{min?, fixed?, padBefore?, padAfter?}` | seconds; normally derived from narration |
| `visual` | object | one of the visual types below |
| `background` | `{style, accent, grain, vignette, drift}` | styles: `charcoal terminal paper vault spotlight grid ink`; accent `none|crimson|gold`; drift `none|slow|push|pull` |
| `transition` | `{type, duration}` | transition **out** of this scene: `cut fade dip slideUp slideLeft push wipe ledger iris flash shutter` |
| `captions` | `{position, emphasis[]}` | `auto|top|middle|lower|hidden`; extra gold phrases |
| `sfx` | `[{name, at, volume}]` | omit for automatic cues. Names: `whoosh whooshSoft impact impactLow tick typewriter paper riser bell pulse stamp glitch` |
| `claims` | `["C01", …]` | research claim ids backing everything said or shown |
| `notes` | string | not rendered |

## Visual types

Text fields accept inline `*gold*` / `**crimson**` where noted (titles, taglines, kinetic lines).

| type | Required fields | Optional |
|---|---|---|
| `title` | `title` | `kicker, subtitle, date, illustration` |
| `headlines` | `items[{text}]` (1–5) | `items[].date/label`, `reconstruction` (default true) |
| `newspaper` | `date, headline` | `masthead, subhead, illustration, stamp, reconstruction` |
| `document` | `header, title, lines[{text}]` | `docType (memo|ledger|report|telex)`, `lines[].highlight/redact/accent`, `stamp, footer, reconstruction` |
| `evidence` | `title` | `label, body, items[{k,v}], stamp, illustration` |
| `person` | `name, role` | `detail, facts[{k,v}], silhouette (male|female|generic), caseNumber` |
| `company` | `name` | `founded, location, tagline, facts, illustration` |
| `date` | `date` (ISO or text) | `label, sublabel, style (calendar|typewriter|stamp), accent` |
| `map` | `center [lon,lat]` | `zoom, zoomTo, highlight[country names], markers[{label, at, accent, delay}], routes[{from, to, label, accent, delay}], title` |
| `lineChart` | `title` + `data{file,x,y,from,to}` or `points[]` | `subtitle, valuePrefix, valueSuffix, decimals, annotations[{x,label,accent}], showChange, revealSeconds` |
| `barChart` | `title, bars[{label, value}]` | `bars[].display/accent/note, subtitle, note` |
| `pie` | `title, slices[{label,value}]` | `centerLabel` |
| `counter` | `label, to` | `from, prefix, suffix, decimals, accent, sublabel, rollSeconds` |
| `ticker` | `focus{symbol,name,value,change,direction}` | `headline, tape[]` |
| `timeline` | `events[{date,label}]` (1–7) | `title, events[].detail/accent` |
| `balanceSheet` | `title, columns[], rows[{label, values[]}]` | `total` |
| `quote` | `text, attribution, claimId` | `context` — **claimId must be a verified quote claim** |
| `verdict` | `court, date, defendant, outcome` | `charges[], note` |
| `consequences` | `items[{label}]` | `title, items[].value/detail/accent` |
| `kinetic` | `lines[]` | `style (stack|typewriter|impact|reveal), align, kicker` |
| `illustration` | `name` | `kicker, caption, headline` |
| `split` | `left{title,items}, right{title,items}` | `title, center, verdict` |
| `comparison` | `title, a{label,value,display}, b{…}` | `ratioLabel` |
| `image` | `src, credit` | `caption, kicker, treatment (archival|duotone|mono|none), kenBurns (in|out|left|right|none), focus [x,y], frame (print|full)` — your own, licensed or public-domain images in `assets/`; the credit is always shown |
| `endCard` | — | `headline, cta, next` |

**Data honesty fields** on `lineChart, barChart, pie, counter, ticker, balanceSheet, comparison`: `illustrative` (bool), `sourceId` (research source), `sourceLabel` (on-screen credit). A non-illustrative chart **must** have a `sourceId`; illustrative ones are stamped on screen.

Illustrations: `bankFacade tradingPit quoteBoard skyline seismograph ledger banknotes silhouette airplane gavel prisonBars documents`.

Accents: `cream gold crimson muted`. Map country names follow Natural Earth (`United Kingdom`, `United States of America`, `Japan`, `Singapore`, `Germany`, `Malaysia` …); small states such as Singapore and Hong Kong are drawn as discs.

## Thumbnail

| Field | Notes |
|---|---|
| `layout` | `dossier chart portrait headline` |
| `headline` | required |
| `kicker`, `subject`, `date` | small text |
| `figure`, `figureLabel` | big number — **requires `figureClaim`** pointing at a verified claim |
| `illustration` or `image` | `image` is a file in the episode folder (`assets/photo.jpg`) |
| `accent`, `headlineScale` | `crimson|gold`, 0.5–1.5 |

## Data files

CSV with a header row; lines starting with `#` are comments (put provenance there). Empty values (market holidays) are skipped. Reference with `"data": {"file": "data/x.csv", "x": "date", "y": "close", "from": "1995-01-04", "to": "1995-02-24"}` and add the file to `research.json → data[]`.
