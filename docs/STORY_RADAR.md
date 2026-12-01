# Story Radar

Story Radar finds candidate stories, measures a few public signals and scores each candidate with a transparent **opportunity model** to help choose the next episode.

**The score supports a decision. It does not predict views or virality.** It is a weighted mean of judgements you can inspect, one per criterion. Each judgement comes from an auto heuristic, an AI or an editor. A candidate with no assessments has no score; nothing is guessed.

- Data: `workspace/stories/<id>.json` (one `StoryCandidate` each, schema in `intel/schema.ts`), `workspace/config/scoring.json` (weights + history; defaults when absent).
- Code: `intel/opportunity.ts` (model, isomorphic), `pipeline/intel/radar.ts` (persistence, discovery, episode creation), `pipeline/intel/discovery/*` (sources), `pipeline/intel/commands/story.ts` (CLI), `dashboard/routes/radar.ts` (API), `dashboard/client/sections/StoryRadar.tsx` (UI, `#/radar`).
- Tests: `npx tsx pipeline/intel/tests/run.ts radar`. They run offline against recorded responses in `pipeline/intel/tests/fixtures/radar/`. To re-record against the live APIs, run `RADAR_RECORD=1 npx tsx pipeline/intel/tests/run.ts radar`.

## Workflow

```bash
npm run it -- story discover --sources wikipedia,newspapers --limit 40   # seed candidates
npm run it -- story list --sort score                                   # ranked dossier
npm run it -- story show <id>                                           # criteria, evidence, sources, signals
npm run it -- story assess <id> hook 4 --rationale "…"                  # editor judgement (wins over auto/AI)
npm run it -- story enrich <id> [--ai]                                  # brief, or AI fill of hook/twist/ending
npm run it -- story compare <a> <b>
npm run it -- story shortlist|approve|reject <id>
npm run it -- story produce <id> --episode <new-episode-id>             # creates episodes/<id>, links both ways
npm run it -- story weights [--set magnitude=0.5 --reason "…"] [--suggest]
npm run it -- story refresh <id>                                        # re-measure signals
npm run it -- story from-episode <episodeId>                            # candidate for an existing episode
```

The dashboard (`#/radar`) has the same functions: a sortable, filterable table; a detail view with criterion bars, evidence and inline editor scoring; a compare view for 2–3 candidates; a weights editor with history; a discovery launcher that runs the `story-discovery` job; and **Create episode**.

## Sources

Every request sends the User-Agent `InterestingTradesStoryRadar/1.0 (local editorial research tool)` and no personal data. Request starts are limited to one per second, and each request has a timeout. A 429 or 5xx response is retried up to three times; `Retry-After` is honoured, otherwise the client backs off exponentially. When one source fails, the error is recorded and the rest of the run continues.

| Source | Role | Endpoint | Notes |
|---|---|---|---|
| **Wikipedia** | generator + page-view signal | MediaWiki Action API (`categoryinfo`, `categorymembers`, `extracts`), Wikimedia REST pageviews (`per-article/…/user/monthly`, last 12 complete months) | **Discovery only.** Each category is checked through the API before use, and missing or empty ones are skipped and reported. Categories (if they exist): Rogue traders, Pyramid and Ponzi schemes, Ponzi schemes, Accounting scandals, Bank failures, Stock market crashes, Economic bubbles, Insider trading, Market manipulation, Securities fraud, Financial scandals, Corporate scandals, Embezzlement. Recursion goes one level deep into at most two sub-categories. The intro is stored as a **quoted, unverified summary**. The article is recorded as a `reference` source with reliability `medium`. |
| **Newspapers** | archive-coverage signal | Library of Congress, *Chronicling America* collection: `https://www.loc.gov/collections/chronicling-america/?q="<phrase>"&fo=json` → `pagination.of` | The legacy `chroniclingamerica.loc.gov` search API has been retired. Coverage is US newspapers from about 1756 to 1963, so modern stories correctly score 0. The service is slow, often 30–40 s per query, so the timeout is 90 s and at most four queries run at once. The archive name is stored with each count. |
| **SEC** | generator | Litigation releases RSS (`https://www.sec.gov/rss/litigation/litreleases.xml`) | Runs **only** when `discovery.secUserAgent` is set in `workspace/config/settings.json`, because the SEC requires a declared contact. Otherwise it is skipped with a message. Releases describe **allegations** unless they report a judgment or settlement, and candidates carry the tag `allegation`. |
| **YouTube** | saturation signal | YouTube Data API v3 `search` (`q=<subject>`, `type=video`, `videoDuration=short`, `publishedAfter` = 24 months ago) | Runs **only** when the env var named in `settings.discovery.youtubeApiKeyEnv` (default `YOUTUBE_API_KEY`) holds a key. The stored value is `pageInfo.totalResults`, which YouTube documents as an approximation, and the method string says so. Without a key, saturation stays `unknown`. It is never estimated. The key is never stored or logged (`key=` is redacted). |

### Building candidates

- Only information the source states is copied: the title (trailing disambiguator removed), a quoted summary of up to about 700 characters with attribution, the first plausible event year in the intro, and the **largest stated money figure** (`basis: nominal`, note "from Wikipedia summary — verify"). Inflation-adjusted restatements found in the text are mentioned in the note but never used as the amount.
- The category comes from rules on the title first, then the text, then the source category. Matched alternatives are kept as `secondaryCategories`.
- These pages are rejected: lists, timelines, disambiguation pages, concept articles ("Ponzi scheme", "Agflation", "A stock market crash is…"), very short intros, undated intros, and pages about officials or commentators (prosecutors, journalists…) that never mention a wrongdoer. Pages whose intro uses fewer than two distinct finance terms are also rejected. Broad categories such as "Corporate scandals" contain food recalls, factory fires and data leaks, and this check keeps them out.
- **Dedupe:** subjects are normalised to their distinctive tokens, so generic words like scandal, bank, collapse, fraud and corp are dropped. Two subjects match when one token set contains the other ("Enron scandal" ≡ "Enron"). Subjects that state different years are different stories ("Chinese stock bubble of 2007" ≠ "2015–2016 Chinese stock market turbulence"). A single short token must match exactly, so "AI winter" ≠ "AI bubble". Candidates that already exist (same id or same Wikipedia page id) and subjects already produced as episodes (for example Barings / Nick Leeson) are skipped.
- `visualMaterial` gets generic hints for the category, such as archive photos, ticker and court documents. These are things to look for, not claims.
- **Judgement fields stay empty** (`centralConflict`, `coreTwist`, `stakes`, `potentialHook`, `potentialEnding`, `humanSignificance`) until an editor or AI fills them. `story enrich <id>` writes a brief by default. `--ai` uses `generateStructured` with the configured provider. AI output may use only the candidate's own material. Any field containing a number that is not in that material is dropped, and AI assessments are stored with `source: 'ai'` and `confidence: 'low'`.

## Scoring model

Every criterion is scored 0–5, where 5 is the strongest opportunity. For saturation, 5 means the subject is the least covered.

```
overall    = 100 × Σ_assessed(w_k × s_k / 5) / Σ_assessed(w_k)
coverage   = Σ_assessed(w_k) / Σ_all(w_k)
confidence = 0.4 × coverage + 0.4 × weighted mean of assessment confidences (low .25, medium .6, high 1)
             + 0.2 × documentation (1 = a high-reliability non-reference source, .4 = any source)
             → high ≥ .75, medium ≥ .45, else low; capped at medium when every assessment is auto
```

Unassessed criteria are **not** treated as zero. They lower coverage and confidence, and they appear in the weaknesses with a concrete next step. Each score comes with these explanations:

- **reasons:** the top three contributors scoring ≥ 3
- **weaknesses:** the lowest-scoring criteria plus the unassessed ones
- **suggestions:** concrete next steps, for example "find a primary source (court filing, regulator report, official inquiry or contemporaneous newspaper)", "measure saturation", "write a one-line factual hook" or "verify the money figure"

**Precedence:** editor > imported > AI > auto. Re-running the heuristics (`autoAssessStory`, every discovery and refresh) replaces only auto entries. An AI result cannot overwrite an editor assessment.

### Default weights and rationale

| Criterion | Weight | Why |
|---|---|---|
| hook | 1.4 | The first second decides the swipe. A story without a one-line factual hook is hard to open. |
| curiosity | 1.3 | An open question ("how did nobody notice?") carries the middle of a Short. |
| twist | 1.2 | A documented reveal pays off the loop and the ending. |
| sourceQuality | 1.2 | Documentation is what lets us tell the story without inventing anything (integrity rule). |
| stakes | 1.1 | Who stood to lose what: savings, jobs, freedom, an institution. |
| simplicity | 1.1 | It must be explainable in about 45 seconds. |
| emotion | 1.0 | Baseline human feeling: greed, fear, shame, betrayal. |
| visual | 0.9 | Archival material helps, but can be designed around. |
| uniqueness | 0.9 | Novelty helps. Lesser-known stories (fewer page views) count as fresher. |
| relevance | 0.8 | A modern echo is a bonus, not a requirement, for history. |
| magnitude | 0.6 | **Deliberately low.** A big number is not a story and must never dominate. Currencies are not converted, and minor-unit currencies are discounted. |
| saturation | 0.6 | Low because it counts only when measured, from approximate search counts. |

### Auto heuristics (transparent, low/medium confidence)

Each auto assessment lists its evidence: matched markers, extracted figures, source counts and types, page views and archive hits.

- **hook:** for a written hook, its pull markers and length. Otherwise the raw material: a figure, contrast or secrecy language, consequences.
- **stakes:** loss and ruin vocabulary, affected people, a documented figure.
- **curiosity:** secrecy, contradiction and question language.
- **simplicity:** Flesch reading ease of the summary, minus financial jargon and crowds of named entities. Overridden by `complexity` when set.
- **twist:** a written `coreTwist`, plus reveal markers.
- **visual:** listed visual hints, plus measured newspaper archive hits.
- **emotion:** emotional vocabulary, victims, legal consequences.
- **magnitude:** log scale of the largest stated nominal figure ($1M → 1 … $10B → 5). Only a documented figure counts.
- **uniqueness:** "first / largest / record" markers, plus lower page views.
- **sourceQuality:** count and type of sources (primary, official, court, regulator and academic weigh most), archive hits and legal-record terms. Reference-only (Wikipedia) candidates are **capped at 2**.
- **relevance:** modern echoes (crypto, meme stocks, AI…), recency and current page views.
- **saturation:** **only** from `signals.saturation.status = 'measured'`, mapped from the approximate Shorts count (≤ 20 → 5, ≤ 100 → 4, ≤ 500 → 3, ≤ 2,000 → 2, ≤ 10,000 → 1, more → 0). Otherwise it stays unassessed.

### Comparison and weight suggestions

- `compareCandidates(a, b)` reports per-criterion deltas (b − a), weighted deltas, a winner (a difference under 2 points is a tie) and a summary that lists criteria that cannot be compared and differences in coverage.
- `suggestWeights(rows)` correlates each criterion's score with a production outcome. Today the outcome is "viewed %" from the latest analytics snapshot of a produced, linked episode. It uses Pearson r with a 95% Fisher-z interval. It returns `insufficient-data` below **n = 8**. A weight moves only when the interval excludes zero, by at most ±50%. It is advisory and **never applied automatically**: you change weights explicitly with a reason, which is kept in the history.

## Limitations

- The heuristics are keyword- and readability-based. They cannot judge narrative quality, so editor assessments should replace them for any story you are seriously considering.
- Wikipedia summaries can be wrong or outdated. They are quoted for discovery and must be verified in primary sources before any fact reaches `research.json`.
- Money figures are taken as stated, in nominal terms and unconverted. "About $20 million in 1920" and "$20 million in 2008" score the same.
- Page views measure current interest in the article, not demand for a Short. Newspaper hits cover US papers before 1963 only. Exact-phrase search misses spelling variants.
- Saturation is `unknown` without a YouTube key. When measured, `totalResults` is approximate and keyword-based.
- Category recursion is shallow (one level, two sub-categories), so discovery is a sample, not a census. Rerun with `--categories` to focus.
- The confidence formula and the weights are editorial choices. Treat the score as a way to structure the conversation, not as an answer.
