# Research standards and the publication gate

Historical accuracy is the channel's product. The engine enforces it mechanically where it can and makes human review explicit where it cannot.

## What the engine enforces

| Rule | Enforcement |
|---|---|
| Every narrated scene cites research claims | error (strict) / warning (warn gate) |
| Cited claims must exist | error |
| Cited claims must not be `unverified` | error (strict) |
| Claims rejected in human review | error |
| `disputed` / `allegation` claims | warning — the narration must reflect the uncertainty |
| Quotes require a `verified` claim of category `quote` | error |
| Charts/counters with real numbers need a `sourceId` that exists | error |
| Illustrative charts | stamped **ILLUSTRATIVE · NOT REAL DATA** on screen |
| Line charts from data must load ≥ 2 points from a real CSV | error |
| Reconstructed headlines/newspapers/documents | labelled **RECONSTRUCTION** on screen |
| Silhouettes | labelled **SILHOUETTE · NOT A LIKENESS** |
| Thumbnail figures need a verified `figureClaim` | error (strict) |
| Every claim's sources must exist | error |

QC repeats the research checks and reports how many cited claims still await human approval.

## Human review workflow

1. Open **Dashboard → Sources** (or `sources.html`, a printable page).
2. For each claim used on screen, open the source link and confirm the quoted evidence and the date/figure.
3. Approve (✓) or reject (✗). Your name and the date are recorded in `research.json → claims[].review`.
4. Read `research.md` → *Deliberately excluded* to see which popular details were left out and why.

CLI equivalent: `npm run it -- review barings-leeson --claim C01,C02 --status approved --reviewer "Name"`.

## Claim checklist

- Is the source primary/official or contemporaneous? Is the figure quoted exactly, including "more than"/"about"?
- Is the legal stage precise (charged ≠ convicted; settled ≠ admitted)?
- If two good sources disagree, is the discrepancy recorded, and does the script avoid the contested detail or flag it?
- For a commonly repeated number, can you find its origin? If not: `disputed` or excluded.
- Is any "interpretation" clearly supported by the cited evidence?

## Barings episode — documented discrepancies

| Claim | Discrepancy | Script choice |
|---|---|---|
| Founding year | 1762 (Baring Archive, ING) vs 1763 (1996 book review) | 1762 |
| Collapse date | administration announced late 26 Feb (Hansard) vs "declared bankrupt 27 Feb" (AP) | "three days later" after 23 Feb |
| Total loss | £827m (inquiry) vs £600m+, £625m, £860m (early estimates) vs £927m incl. close-out | £827m, sterling only |
| USD conversion | $1bn–$1.4bn | not used |
| Extradition date | 23 Nov (AP) vs 20 Nov (one Wikipedia article) | not in narration |
| Sentencing date | 2 Dec vs 1 Dec | on screen: 2 December 1995 |
| Prison | Tanah Merah (AP) vs Changi (Wikipedia) | prison not named |

## Sources the research environment could not reach

BBC and New York Times archive pages were blocked from the build environment, so no claim relies on them. Before publishing, an editor may wish to confirm C07 (account 88888) against the Board of Banking Supervision report itself.
