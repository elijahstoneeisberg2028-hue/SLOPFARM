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

**Money Mistakes Shorts: "run the video engine" = docs/RETENTION_ENGINE.md** (hook lab, script rules, shot planner, `EngineEpisode` renderer, scout + learning loop; `npm run engine -- status`). Channel format for every Short (owner, 10 Dec 2026): first line "You + the whole premise", then the signature line "Don't worry. Chewbert has a deal for you." by about 6 s (Chewbert pitches to camera), reveal "It's always the goat." with the YOU 0 | GOAT N scoreboard standing in the reveal shot (a real 3D board, N = this Short's number), tagline "Not financial advice. Goat advice." in the description. **On screen: captions only; the money is shown in 3D** (a cash stack from frame 0; no money number, channel label, cards, overlay scoreboard, disclaimer line or white flash; owner, 10 Dec 2026).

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
- Animation library + **Money Mistakes** (4 Dec 2026, docs/MONEY_MISTAKES.md): 3D kit in src/components/three/ (Remotion + three.js; characters, money, buildings, markets, comedy props, day/studio stages), designed Qwen3-TTS narrator voices + tools in tools/qwen-voice/ (separate venv; voices/qwen/), samples in samples/. Owner chose "Money Mistakes" as the new channel name; episode #1 "The Lottery Winner" (fiction comedy, 25.4 s) + logo/banner ready for the owner to upload in YouTube Studio (API can't change name/picture; sign-in is on the owner's PC). Comedy Shorts: generic characters only (owner dropped the on-screen "FICTION · NOT FINANCIAL ADVICE" pill from #9 on, 5 Dec 2026; keep the fiction note in the description), voice tempo 1.28. Phase 1 (1–3 animated moments in documentary episodes) only after the owner says "go Phase 1".
- Look overhaul (6 Dec 2026, owner's Semigenius references): `<Stage3D lowPoly>` turns on faceted shading plus chunky figures (ChunkyCtx in kit/Characters3D: block limbs, short sleeves, tan skin, nose; `HERO` = yellow-tee hero), kit/Style3D (LowPolyPass, Swoosh, poseAt). Set library kit/Rooms3D.tsx: `<RoomSet kind=bedroom|kitchen|living|office|shop|street mood=day|evening|night>`, `ROOMS[kind]` (hero spot + wide/close cameras), `roomStage(kind, mood)` (Stage3D lighting; low envIntensity keeps colours rich). Showcase: compositions/RoomsShowcase.tsx → samples/rooms/showcase-blur.mp4. Variety: Character props hair (long, bob, curly, side, buzz, spiky, ponytail, beanie, bald, short, bun), facial (beard, mustache, goatee), headShape, build, hatColor; `person(seed)` = repeatable random background person (CastShowcase → samples/rooms/cast.mp4); `<RoomSet kind="street" clear>` hides street props. Background blur: `<Stage3D blur={1}>` (DepthBlur in kit/Style3D, three BokehPass; focuses on the camera target, use on close-ups only). Overhauled Vending render: samples/money-mistakes-16-vending-v2.mp4 (not uploaded).
- Pipeline of video ideas: Trump memecoin (early week of 7 Dec 2026), Lutnick (publish 17 Dec 2026, the day he testifies). Judge new Shorts at 24–48 h. Analytics sync fix for zero snapshots is still an open offer.
- Experiment running: "Short and fast vs 60 s documentary" (workspace/experiments/).
- Hook timing (Dec 2026 review): the money word should land by 1.5 s and the offer by 2.5 s; `npm run engine -- check samples/<dir>` warns or fails on this.
- Opener A/B test running: Goat #52-53 open "Chewbert has a deal for you", #54-55 open "You get $X every time..." (engine/playbook.json abTest; `npm run engine -- ab`).

Per-episode history, uploads and results: **docs/EPISODE_LOG.md** (new upload lines are written there by `episode.py post`, which refuses a second upload of the same mp4 unless POST_AGAIN=1).
Kit notes (city, camera FX, polish, physics, motion, episode tooling): **docs/KIT_NOTES.md**.
Retention engine (checks, plan, A/B, scoreboard): **docs/RETENTION_ENGINE.md**.
