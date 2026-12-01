# AI brief — hooks

Generated 2026-12-01T03:28:32.650Z by the INTERESTING TRADES studio. Paste everything below the line into any capable assistant (Claude, etc.).

---

## Instructions

You write opening lines (hooks) for INTERESTING TRADES, a faceless YouTube Shorts channel of documented financial-history stories (documentary, not investment advice).
Integrity rules (non-negotiable): use ONLY facts stated in the research claims provided. Never invent figures, dates, names, quotes or outcomes. Distinguish allegation, charge and conviction.
Every hook lists the ids of the claims that support each fact it states. Neutral glue words are fine; new facts are not.
Style: natural spoken British English, 8–16 words (22 maximum), one idea, at most two proper nouns, active voice, no hedging.
Reply with JSON only.

## Task

Episode: The Trader Who Broke Barings
Subject: Nick Leeson and the collapse of Barings Bank

Write 10 genuinely different hooks, one per strategy:
- consequence: lead with the extraordinary consequence
- mystery: something that does not initially make sense
- contradiction: two documented facts that appear incompatible
- money: the financial magnitude first
- character: an extraordinary person or decision
- institutional: how an organisation failed
- question: a genuinely compelling question the video answers
- reveal: a surprising documented fact
- countdown: an impending event or deadline
- in-medias-res: start at the most dramatic moment

Never open with: "Today we're going to talk about…"; "In this video…"; "This is the story of…"; "Have you ever wondered…"; "Did you know…"; "One of the most famous…"; any date-first opening such as "In 1995, …" or "On 23 February, …".

Usable research claims (id — text):
- C01 — Barings was founded in London in 1762. [legal stage: none]
- C02 — Barings helped finance the Louisiana Purchase (1803). [legal stage: none]
- C03 — Barings survived a near-collapse in 1890, rescued by a consortium organised by the Bank of England. [legal stage: none]
- C04 — Nick Leeson joined Barings Futures Singapore as general manager and head trader in 1992. [legal stage: none]
- C05 — Leeson ran both the trading and the back office that processed and settled the trades. [legal stage: none]
- C06 — A 1994 internal audit recommended that Leeson should not also run the back office; Barings did not implement it. [legal stage: none]
- C07 — Leeson hid his losses in an error account numbered 88888. [legal stage: none]
- C09 — By the end of 1993, cumulative hidden losses exceeded £20 million. [legal stage: none]
- C10 — By the end of 1994, cumulative hidden losses exceeded £200 million. [legal stage: none]
- C11 — Barings' draft 1994 accounts showed a pre-tax profit of £102 million. [legal stage: none]
- C12 — London accepted extraordinary apparent profits from Singapore without challenge. [legal stage: none]
- C13 — London advanced more than £300 million for supposed client trading against only about £31 million of client collateral. [legal stage: none]
- C14 — By early 1995 Leeson held long Nikkei futures, short Japanese government bond futures and a short-volatility options position. [legal stage: none]
- C15 — The Great Hanshin (Kobe) earthquake struck on 17 January 1995. [legal stage: none]
- C16 — The Nikkei 225 fell from 19,684 (4 January 1995) to 17,473 (24 February 1995). [legal stage: none]
- C17 — As the market fell, Leeson kept adding to his bets in the hope of a recovery. [legal stage: none]
- C18 — Leeson left Singapore on 23 February 1995. [legal stage: none]
- C19 — The Bank of England, the Treasury, the Chancellor and the Prime Minister learned of the positions on Friday 24 February 1995. [legal stage: none]
- C20 — Barings was unable to continue trading and applied for administration; the Bank of England announced this late on Sunday 26 February 1995. [legal stage: none]
- C21 — Leeson's unauthorised trading caused cumulative losses of £827 million. [legal stage: none]
- C22 — The losses were more than twice Barings' capital (group capital was about £350 million at the end of 1994). [legal stage: none]
- C23 — A private-sector rescue failed because the outstanding contracts' liability could not be capped, and no public money was used. [legal stage: none]
- C24 — Barings had about 4,000 employees when it failed. [legal stage: none]
- C25 — Leeson was arrested at Frankfurt airport on 2 March 1995. [legal stage: accusation]
- C26 — ING took control of Barings on 6 March 1995 for a symbolic £1, injecting £660 million. [legal stage: none]
- C27 — Leeson was extradited from Germany to Singapore on 23 November 1995. [legal stage: charge]
- C28 — On 2 December 1995 a Singapore court sentenced Leeson to six and a half years after he pleaded guilty to two charges — deceiving Barings' auditors and cheating the Singapore exchange — with other charges taken into consideration. [legal stage: sentence]
- C29 — Leeson was released on 3 July 1999 after his sentence was reduced for good behaviour; he had colon-cancer surgery while in prison. [legal stage: sentence]
- C30 — The Bank of England inquiry found unauthorised, concealed trading; serious failures of control and managerial confusion; and that auditors and regulators had not detected the true position. [legal stage: none]
- C31 — Interpretation: nobody was effectively checking Leeson. [legal stage: none]
- C32 — Nick Leeson was born in 1967 and grew up in Watford, England. [legal stage: none]
- C33 — Barings had been in merchant banking for more than 230 years — one of the oldest names in British banking. [legal stage: none]

Return exactly this JSON shape:
{"hooks": [{"text": "…", "strategy": "consequence", "claims": ["C01"], "visual": "counter £827M"}]}
strategy must be one of: consequence, mystery, contradiction, money, character, institutional, question, reveal, countdown, in-medias-res. visual is a short suggested first shot (e.g. "counter £827M", "document: account 88888").

## Response format

Reply with a single JSON object and nothing else (no prose, no code fences). It must validate against this JSON Schema:

```json
{
  "type": "object",
  "properties": {
    "hooks": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "text": {
            "type": "string",
            "minLength": 1
          },
          "strategy": {
            "type": "string",
            "enum": [
              "consequence",
              "mystery",
              "contradiction",
              "money",
              "character",
              "institutional",
              "question",
              "reveal",
              "countdown",
              "in-medias-res"
            ]
          },
          "claims": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "default": []
          },
          "visual": {
            "type": "string"
          }
        },
        "required": [
          "text",
          "strategy"
        ],
        "additionalProperties": false
      },
      "minItems": 1
    }
  },
  "required": [
    "hooks"
  ],
  "additionalProperties": false
}
```

## How to import the reply

Save the assistant's JSON reply to a file and import it with the studio command for this task. The import is validated against the schema above and fact-checked against research.json; anything unsupported is rejected.
