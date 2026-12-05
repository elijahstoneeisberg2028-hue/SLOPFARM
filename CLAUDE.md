# INTERESTING TRADES — project guide for Claude

Automated documentary studio for the faceless YouTube Shorts channel **INTERESTING TRADES** (true financial-scandal stories; documentary, not investment advice). A researched `research.json` + `episode.json` become a finished 1080×1920 video with one command.

## Setup (a fresh checkout has no models or Python envs)
```bash
npm install && npm run setup     # ~6 GB: PyTorch + Chatterbox studio voice, Kokoro draft voice, assets
npm test                         # self-tests
npm run doctor                   # environment check
```
Needs Node 20+, Python 3.10–3.13 (3.11 best), FFmpeg. Setup is slow; skip it unless the task needs narration or rendering.

## "Make a new video" — the playbook (the owner is not technical; explain in plain English)
When asked to make a new video/Short, do this without asking for permission at each step:
0. **Read docs/HOOK_PLAYBOOK.md first**: a famous name in the title, a WHO + $ hook in ≤ 3 s, frame 0 already showing the hook, re-hooks, an ironic last line that answers the hook and loops back.
1. **Pick the story.** `npm run it -- story list --sort score` (Story Radar, `workspace/stories/`). Skip stories that already have an episode (`npm run it -- list`). Prefer high score, a twist, clean official sources. Say which and why in one line.
2. **Create the episode.** `npm run it -- story produce <storyId> --episode <episode-id>`; next case number = highest existing `caseNumber` + 1.
3. **Research** `research.json` per docs/RESEARCH_STANDARDS.md: primary/official sources first (regulators, courts, Hansard, company filings, wire services), verbatim evidence quotes, exact `legalStage`, discrepancies recorded, unverifiable details in `excluded`; `preparedBy` says it needs human review. Leave every `review.status` pending.
4. **Independent fact-check** by a separate subagent (fresh eyes): reopen every source, confirm each quote and number, fix or downgrade. Never skip this step.
5. **Script** `episode.json` per docs/AI_AUTHORING_GUIDE.md, using only verified/interpretation claims, modelled on `episodes/ubs-adoboli` and `episodes/barings-leeson-v2`. Use `npm run it -- hooks <id> generate` / `select <hookId> --reason …` (prefer a hook spoken in ≤ 3 s whose question the final line answers), then iterate `npm run it -- validate <id>` (must pass) and `npm run it -- analyze <id> --estimate` (no critical/major except possibly hook.slow; overall ≥ 80). Aim for 30–45 s unless the story needs more. No photos of real people (silhouettes labelled), reconstructions labelled.
6. **Produce:** `npm run produce -- <id>` (GPU voice + render + packaging + QC, ~6 min; run in the background). QC must pass; look at a few frames (`ffmpeg -ss <t> … -frames:v 1`) before handing over.
7. **Hand over:** tell the owner to approve the facts in the dashboard (episode → **Sources** → approve). Never approve claims yourself.
8. **Upload** only after the owner approves: `npm run it -- youtube upload <id> --dry-run --use-recommended-title`, then without `--dry-run` as **private**. The owner makes it public in YouTube Studio.
9. Report time taken and roughly how much work it took; suggest committing (`git` branch `retention-engine`).
Routine videos don't need multi-agent workflows beyond the step-4 fact-check subagent (keeps usage down).

## Everyday commands
- `npm run produce -- <id>` — validate → documents → story → narrate → subtitles → retention → render → thumbnail → package → QC
- Story intelligence: `it hooks|analyze|structure|script|shots|pacing|package|loop|publish <id>`, `it story …`, `it analytics …`, `it insights`, `it youtube status|connect|upload|sync`
- `npm run it -- new <id> --title "…"` · `validate <id>` · `narrate <id>` · `render <id> [--preview]` · `qc <id>` · `frame <id> --seconds 12`
- `npm run dashboard` → http://localhost:4400

## Layout
- `episodes/<id>/` — episode.json, research.json, pronunciation.json, data/, audio/, subtitles/, thumbnail/, render/ (video + qc-report.md)
- `src/` — Remotion compositions: schema (Zod, source of truth), visuals (25 types), transitions, design tokens
- `pipeline/` — CLI steps (narrate, render, qc, validate, reports, setup)
- `tts/it_tts/` — narration: text.py (shared), studio.py (Chatterbox + forced alignment + ASR verification), synth.py (Kokoro)
- `voices/` — synthetic house voices (gb-male default, gb-female, us-male, us-female)
- `docs/` — ARCHITECTURE, EPISODE_FORMAT, AI_AUTHORING_GUIDE, RESEARCH_STANDARDS, DESIGN_SYSTEM, ANIMATION_LIBRARY, VOICE, QUALITY_CONTROL
- After changing the schema: `npm run schema`.

## Non-negotiable rules
- Never invent facts, figures, dates, quotes, outcomes or price data. Every narrated scene cites verified claims in research.json; quotes need a verified quote claim; real charts need a sourceId, otherwise `illustrative: true`.
- Distinguish allegation / charge / conviction / settlement. Record source disagreements in `discrepancy`.
- Reconstructed headlines/documents stay labelled as reconstructions. Never clone a real person's voice without their permission.
- Inspect rendered frames (render/contact-sheet.jpg) after visual changes; QC must pass before delivery.

## Status (Dec 2026)
- Retention engine built (see docs/TRANSFORMATION_PROGRESS.md): Story Lab, Shots, Packaging, six-category QC, Story Radar, analytics/insights, YouTube connection. Code on branch `retention-engine`.
- RTX 5080 setup: torch 2.7.1 cu128; chatterbox-tts installed with `--no-deps` (it pins torch 2.6) — don't "fix" that.
- YouTube channel connected (INTrades, @interesting.trades); OAuth client + token in `workspace/config/` (git-ignored, never print or commit). Google app in Testing mode expires the connection weekly until published.
- Public 4 Dec 2026: Case 014 `musk-pay` (https://www.youtube.com/shorts/vINgWacRFh8, went public 4 Dec 2026 01:00 PST as scheduled; "nine shares vs $56 billion" hook; never say Musk was "paid" $56bn/$1tn; Supreme Court ruled on remedy only). New kinetic option `instant: true` shows every cold-open line from frame 0. Narration manifests now record `textRules`, so text-rule changes re-voice scenes on the next narrate. Case 015 `adidas-yeezy` made public early on 4 Dec 2026 at the owner's request (https://www.youtube.com/shorts/boNVbsAvTJ4; €1.2bn = sales at risk, $1.3bn only as a conversion; adidas "cut ties", never "fired"; never quote Ye; owner pre-approved). Case 016 = `knight-capital` (draft). Voice: say "Kanye West" and "Yeezy shoes" (bare "Kanye"/"Yeezys" are garbled by the studio voice).
- Uploaded 3 Dec 2026 (public): Case 012 `huang-senate` (same-day breaking news; "lied" only as Warren's accusation paired with his denial, the woman unnamed, no spy/crime implication) and Case 013 `kushner-saudi` ($2bn is a commitment; $87m / "not a penny" are Wyden's 2024 figures). Narration fixes that day: "said no." no longer becomes "number", "Mr."/"U.S." no longer split sentences, and the studio voice retries any sentence misheard > 8% (tts/it_tts). Check `audio/cache/*.json` "heard" vs "text" when the owner reports bad pronunciation.
- Uploaded (all public as of 2 Dec 2026): Case 001 `barings-leeson-v2`, Case 002 `ubs-adoboli`, Case 003 `moldova-bank-theft`, Case 007 `bitcoin-faucet`, Case 004 `malaysia-1mdb`, Case 005 `stratton-oakmont`, Case 008 `openai-altman` (first video built to docs/HOOK_PLAYBOOK.md), Case 009 `covid-senators` (Sen. Richard Burr; living politician — every allegation attributed, his defence and the exact outcome stated), Case 010 `qatar-jet` (Qatar 747 for Air Force One; sitting President — donated to DoD, $400M is new list price, refit "up to"), Case 011 `zahawi-tax` (first video built to reports/Shorts niche and retention playbook.md: UK lane, money-first hook, kinetic `scale: 1.6` cold-open card) and Case 006 `bitcoin-pizza` (public; the uploaded pizza video keeps the old odometer glitch in its $596M counter — owner chose to leave it; the local render is fixed) — the owner may ask for public uploads directly). The owner likes simple, fast (~40 s), famous stories. `barings-leeson` (v1) is the original render — leave it untouched.
- Animation library + **Money Mistakes** (4 Dec 2026, docs/MONEY_MISTAKES.md): 3D kit in src/components/three/ (Remotion + three.js; characters, money, buildings, markets, comedy props, day/studio stages), designed Qwen3-TTS narrator voices + tools in tools/qwen-voice/ (separate venv; voices/qwen/), samples in samples/. Owner chose "Money Mistakes" as the new channel name; episode #1 "The Lottery Winner" (fiction comedy, 25.4 s) + logo/banner ready for the owner to upload in YouTube Studio (API can't change name/picture; sign-in is on the owner's PC). Comedy Shorts: fiction tag always on, generic characters only, voice tempo 1.28. Phase 1 (1–3 animated moments in documentary episodes) only after the owner says "go Phase 1".
- Money Mistakes #2 "You Gave AI Your Life Savings" is LIVE (public, 4 Dec 2026): https://www.youtube.com/shorts/l5CDH7CDLb0 — 23.6 s, samples/money-mistakes-2-ai-trader.mp4, built from samples/ai-trader/ (script.json now carries sfx + musicStop; scene "robot": true = chatbot voice) with src/components/three/scenes/AiTrader3D.tsx + src/compositions/AiTrader.tsx and new kit pieces in kit/Robot3D.tsx (Robot, TradingDesk, BigButton). Qwen voice venv is on this PC (tools/qwen-voice/.venv, torch cu128, GPU); UTMOS model absent, so takes are ranked by word accuracy only.
- Money Mistakes #3 "Broke in 2010" is LIVE (public, 4 Dec 2026): https://www.youtube.com/shorts/NqkUJz0g36M — samples/money-mistakes-3-broke-2010.mp4 (28.1 s; extra lines recorded via samples/broke-2010/extra.json → takes2, merged into takes/best-all.json) from samples/broke-2010/ + scenes/Broke2010_3D.tsx + compositions/Broke2010.tsx; new kit file kit/Retro3D.tsx (TimeMachine, Lightning, LemonadeStand with topSign, PriceBoard, Laptop, Moth, EmptyPockets, Puff). build_comedy.py scene "fx": nerd | shout | robot.
- Money Mistakes #4 "The Penny" was public 4 Dec 2026, then the owner made it PRIVATE (didn't like it): https://www.youtube.com/shorts/-ongz1GoBZE — samples/money-mistakes-4-penny.mp4 (27.5 s) from samples/penny/ (best-all.json merges re-recorded lines from takes2/takes3) + scenes/Penny3D.tsx + compositions/Penny.tsx; new kit file kit/Penny3D.tsx (Penny, Pedestal, JetSki, Pond, CoinMountain). Owner rules for comedy: you + money in the first ~1.5 s, 3–4 filler gags, 27 s+. #3 got 58% stayed / 1.1k views in hour 1.
- Money Mistakes #5 "You Bought a Bank With Its Own Loan" is LIVE (public, 4 Dec 2026): https://www.youtube.com/shorts/ONDOCxWND1Y — samples/money-mistakes-5-bank.mp4 (28.7 s) from samples/bank/ (best-all.json merges the extra 'cow' line from takes2) + scenes/BankLoan3D.tsx + compositions/BankLoan.tsx; new kit file kit/Bank3D.tsx (BankLobby, TellerCounter, LoanForm, RingingPhone, WallPortrait with painted hero bust). One real fact: leveraged buyout = buying a company with debt the company repays.
- Money Mistakes #6 "You Bought a Mansion on a Credit Card" is LIVE (https://www.youtube.com/shorts/jlvk4Fhq-lw; public 4 Dec 2026 22:34 PST, made public early at the owner's request): samples/money-mistakes-6-mansion.mp4 (29.0 s) from samples/mansion/ (timeline hand-fixed for 'Card twenty' and 'Card forty-seven') + scenes/Mansion3D.tsx + compositions/MansionCard.tsx; new kit file kit/Cards3D.tsx (NumCard with googly eyes/sunglasses, CardHeap with jumbled-card core texture, FilingCabinet, CardRoom, CardGarage, CardWarehouse, CardReader). Owner asked for no finance fact in this one; $10M mansion. Stage3D floor is 60 m by default — pass floor={320} for sets past x = 30.
- Money Mistakes #1 is LIVE (uploaded public via the API on 4 Dec 2026 at the owner’s request): https://www.youtube.com/shorts/vDGtpLISqeM, title “You Won $1 Million. Then You Met a Crypto “Expert” | Money Mistakes #1”, category Entertainment, no captions. Fast start: ~360 views in the first hour, 57% stayed to watch (best on the channel). Channel name/logo/banner still need the owner in YouTube Studio (docs/MONEY_MISTAKES.md).
- Pipeline of video ideas: Trump memecoin (early week of 7 Dec 2026), Lutnick (publish 17 Dec 2026, the day he testifies). Judge new Shorts at 24–48 h. Analytics sync fix for zero snapshots is still an open offer.
- Experiment running: "Short and fast vs 60 s documentary" (workspace/experiments/).
- Known open item: hooks often end at ~4.6–5 s (target 3 s) — prefer shorter hooks.
