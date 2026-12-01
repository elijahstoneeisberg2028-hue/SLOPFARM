# Authoring guide for AI models

*Give this file to any AI model (with `schema/episode.schema.json`, `schema/research.schema.json`, and `episodes/barings-leeson/` as a worked example). The model writes two files; the production engine does everything else.*

---

## Your task

You are writing a **60-second vertical documentary** for the channel **INTERESTING TRADES** — sophisticated, suspenseful, accurate financial history. You must output **two JSON files**:

1. `research.json` — the evidence dossier (sources + claims).
2. `episode.json` — the script and visual direction.

Output valid JSON only (no comments, no trailing commas). Use the episode id (lowercase-with-hyphens) consistently in both files.

## Step 1 — Research first (`research.json`)

1. Prefer **primary and official sources**: court records and judgments, regulator releases (SEC, FCA, DOJ, CFTC…), parliamentary/congressional records, official inquiry reports, company filings, central-bank publications; then **contemporaneous reporting** (wire services, major newspapers of the time); then reputable books and reference works. Wikipedia is a map to sources, not a source of last resort for key figures.
2. Every claim gets: `id` (C01…), `claim` (one sentence), `category` (`fact|figure|date|quote|interpretation|legal`), `evidence` (**verbatim** quotation(s) from the source, in quotation marks), `sourceIds`, `status`, `confidence`, and where relevant `historicalDate`, `value`, `unit`, `context`, `caveats`, `discrepancy`, `legalStage`.
3. Status rules:
   - `verified` — supported by at least one reliable source with no unresolved conflict.
   - `disputed` — reliable sources disagree. Record exactly how in `discrepancy`.
   - `unverified` — you could not confirm it. **The engine will refuse to render it.**
   - `interpretation` — analysis or opinion, supported by cited evidence.
   - `allegation` — an accusation not proven in court.
4. Legal precision: use `legalStage` (`accusation, charge, finding, settlement, conviction, appeal, sentence`). Never describe a charge as a conviction, a settlement as an admission, or an allegation as fact. For ongoing cases, say "alleged", "charged with", "pleaded not guilty", etc.
5. Numbers: give the figure **exactly as the source states it** ("more than £200 million" is a lower bound — keep it that way). Don't convert currencies unless a source does; if conversions vary, note it.
6. **Never invent** statistics, prices, dates, quotes, outcomes or sequences of events. If you cannot verify something, leave it out or mark it `unverified` and do not use it.
7. Put popular-but-unverified details in `excluded` with the reason (e.g. famous quotes with no primary source).
8. Real historical price series must come from a real data file (CSV in `data/`) with its source in `research.json → data[]`. If you don't have real data, use an `illustrative: true` chart with obviously schematic values.

## Step 2 — Write the script (`episode.json`)

**Length:** 120–150 spoken words ≈ 55–65 s with the default studio voice (`"voice": {"engine": "chatterbox", "voice": "gb-male"}`). Count numbers as they are spoken ("1995" = 3 words, "£827 million" = 6).

**Structure (adapt freely):**

| Beat | Job | Typical visual |
|---|---|---|
| `cold_open` | one provocative, factual line | `title`, `headlines`, `counter` |
| `context` | who / what / when / where | `company`, `person`, `map`, `timeline` |
| `operation` | what happened, plainly | `split`, `document`, `evidence`, `kinetic` |
| `escalation` | how it grew; money moving | `barChart`, `lineChart`, `balanceSheet`, `map` |
| `reveal` | discovery / collapse | `date`, `counter`, `newspaper`, `map` |
| `consequences` | penalties, losses, reforms | `consequences`, `verdict`, `timeline` |
| `final_line` | memorable, accurate observation | `kinetic` |
| `end_card` | branding (no narration, `duration.fixed: 2.2`) | `endCard` |

**Writing rules**

- Short declarative sentences. One idea per scene. 4–20 words per scene.
- Write numbers and dates naturally: `£827 million`, `$1.3 billion`, `17 January 1995`, `6½ years`, `1990s`. Pronunciation is automatic; add tricky names to the episode's `pronunciation.json`.
- Mark key phrases: `*gold*` for emphasis, `**crimson**` for loss/alarm. Use sparingly (≤1 per scene).
- `[pause 0.5]` adds a dramatic pause.
- No fabricated quotes. A `quote` visual requires a `verified` claim of category `quote`.
- Every narrated scene lists the `claims` it relies on. On-screen text (cards, charts, captions) counts as a statement too.
- Headlines, newspapers and documents you write are **reconstructions**; leave `reconstruction: true` (they are labelled on screen). Never imitate a real newspaper's masthead.
- Thumbnail `figure` must be backed by `figureClaim` and must not exaggerate.

**Visual variety:** don't repeat the same visual type in consecutive scenes; alternate backgrounds (`spotlight`, `vault`, `grid`, `terminal`, `paper`, `charcoal`, `ink`) and transitions (`ledger`, `slideUp`, `wipe`, `fade`, `iris`, `dip`, `flash`, `shutter`). Reserve `flash` for the single biggest reveal.

## Step 3 — Self-check before returning

- [ ] Both files parse as JSON and use the same `id`.
- [ ] Every scene's `claims` exist in `research.json` and are `verified` or `interpretation`.
- [ ] Every chart with real numbers has `sourceId` (+ `sourceLabel`) and the numbers match the claims.
- [ ] No quote without a verified quote claim. No allegation stated as fact.
- [ ] Spoken word count 120–150.
- [ ] Map country names are Natural Earth names.

## Minimal example scene

```json
{
  "id": "losses-grow",
  "beat": "escalation",
  "narration": "By the end of 1994, the hidden hole was **£200 million**.",
  "visual": {
    "type": "barChart",
    "title": "Hidden losses, cumulative",
    "bars": [
      {"label": "End 1993", "value": 20, "display": "£20M+"},
      {"label": "End 1994", "value": 200, "display": "£200M+"},
      {"label": "Feb 1995", "value": 827, "display": "£827M", "accent": "crimson"}
    ],
    "sourceId": "S02",
    "sourceLabel": "Board of Banking Supervision, via Hansard"
  },
  "background": {"style": "grid"},
  "transition": {"type": "iris", "duration": 0.6},
  "claims": ["C09", "C10", "C21"]
}
```

## After you hand over

The editor imports the files (`npm run it -- import episode.json --research research.json` or the dashboard), reviews every claim in **Sources**, then runs **Produce**. Validation errors come back with exact field paths — fix and resubmit.
