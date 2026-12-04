# Retention-engine transformation — roadmap & progress checkpoint

Persistent checkpoint for the "retention-first Shorts studio" upgrade. Update after every wave.
Last updated: 2026-11-30 (all four waves done).

## Audit summary (from reading the code; no separate audit artefacts exist)

**Keep — already excellent**
- `src/schema/episode.ts` / `research.ts`: Zod single source of truth → JSON Schema; claim-level research with statuses, legal stages, discrepancies; strict factual gate in `pipeline/validate.ts`.
- Narration: Chatterbox + wav2vec2 forced alignment + ASR verification → exact word timings (`audio/narration.json`).
- `src/lib/timeline.ts`: one timeline shared by renderer, dashboard and QC. `src/lib/captions.ts`: balanced, pause-aware caption pages.
- Cached Remotion bundling, loudness mastering, technical QC (ffprobe/ffmpeg), dashboard with SSE job progress.

**Unsuitable for retention optimisation**
- No analysis of hooks, structure, pacing or curiosity; scripts are judged by humans only.
- Sample opener is date-first ("In 1995, one trader…"); branding (bug + case file) fades in during the hook (0.4–1.0 s).
- Visual change happens only at scene cuts; within a scene only a constant slow `CameraDrift` → static stretches.
- QC is purely technical; no story/retention/packaging checks. No title/cover evaluation, no analytics feedback loop.
- Dashboard is a per-episode production console only (773-line `main.tsx`, hard-coded job switch).

**Baseline — `barings-leeson`**: 13 scenes, 59.9 s, studio voice; hook = "In 1995, one trader brought down a bank that had stood since 1762." (date-first); 2.2 s end card; QC passed (technical only).

## Architecture decisions
- `intel/` — isomorphic TypeScript (no Node APIs; used by CLI, server and dashboard client). `intel/schema.ts` is the data contract for every artefact.
- `pipeline/intel/` — Node side: storage, loaders, CLI commands (`commands/*`), feature modules, tests (`tests/*`, run by `npm test`).
- Storage: Zod-validated JSON. Channel data in `workspace/` (stories, analytics, experiments, settings); episode artefacts in `episodes/<id>/lab/` (hooks, script versions, reports, shot plan, packaging).
- Dashboard: shared UI kit `dashboard/client/lib.tsx`; feature UIs in `dashboard/client/sections/*`; feature APIs in `dashboard/routes/*`; extensible job registry `dashboard/jobs.ts`.
- Generation: deterministic generators grounded in research claims + "manual" AI briefs (paste into any assistant, import JSON back) + optional Claude API (`claude-opus-5-5`, official SDK). Nothing requires a paid API.
- Integrity: every fact in a hook/title/script/thumbnail must be supported by a verified or interpretation claim (`intel/facts.ts`); approved script versions are immutable; applying a version snapshots the current episode first; saturation/competition is "unknown" unless measured.
- Rendering: schema changes are additive; new dynamics (emphasis punch-ins, branding after hook, caption presets) ship as defaults for new renders; `barings-leeson` (v1) stays as rendered; `barings-leeson-v2` demonstrates the new pipeline.

## Work plan (≤ 3 parallel agents per wave)

| Wave | Workstream | Owner files (summary) | Status |
|---|---|---|---|
| 0 | Data contract `intel/schema.ts` | intel/schema.ts | ✅ done |
| 1 | Core library: text/NLP, facts & claim support, story context, pacing profiles, roles | intel/{text,facts,context,profiles,roles}.ts, pipeline/intel/load.ts | ✅ 131 checks |
| 1 | Pipeline infra: additive episode schema, store, CLI/test registries, produce steps, feature stubs | src/schema/episode.ts, pipeline/intel/{paths,store,steps,cli,run}.ts, commands/*, tests/*, stubs | ✅ store 28 checks |
| 1 | Dashboard infra: UI kit, job registry, route registry, section stubs, navigation | dashboard/{server,jobs,context,build}.ts, routes/*, client/{main,lib}.tsx, sections/* | ✅ builds, endpoints 200 |
| 2 | P1: Hooks + structure + retention/curiosity/length analysis (+ Story Lab panels) | intel/{hooks,structure,curiosity,length,retention}.ts | ✅ hooks 46 + retention 42 checks |
| 2 | P1: Script versions, compression & variants, fact-diff, A/B Compare, AI provider | intel/{factdiff,compress}.ts, pipeline/intel/{scripts,ai}.ts | ✅ scripts 60 + ai 21 checks |
| 2 | P1: Shot planner, visual pacing (plan + rendered video), camera punch-ins, caption presets, branding after hook | intel/{shots,pacing,visual-events}.ts, render-analysis.ts, src/** | ✅ shots + render 63 checks |
| 3 | P1/P2: QC categories (technical/research/story/retention/visual/packaging) + packaging (titles, covers, loop, publish prep) | pipeline/qc.ts, intel/{titles,loop,covers}.ts | ✅ |
| 3 | P2: Story Radar — discovery (Wikipedia, Chronicling America, SEC opt-in), opportunity scoring, compare | intel/opportunity.ts, pipeline/intel/radar.ts | ✅ |
| 3 | P3: Analytics import, features, experiments, insights + Studio home + Settings | intel/{stats,insights}.ts, pipeline/intel/{analytics,features,experiments,insights,studio}.ts | ✅ |
| 4 | Integration: produce `barings-leeson-v2` end to end, dashboard smoke test, docs, final report | — | ✅ |

## Environment
- FFmpeg 9.1 (winget), Node 24, Python 3.11 venvs. `pipeline/setup.ts` now installs torch/torchaudio 2.7.1 **cu128** (RTX 5080 / sm_120), installs `chatterbox-tts` with `--no-deps` (it pins torch 2.6), uses Python 3.10–3.13 for both venvs, and retries the 3.3 GB wheel download.
- Setup status: ✅ complete — `npm run doctor`: torch 2.7.1+cu128 on CUDA, Chatterbox turbo, wav2vec2 aligner, house voices, Kokoro, assets. (Doctor shows FFmpeg "missing" only in shells opened before the winget install; new terminals pick up the PATH.)

## Test commands
- Focused: `npx tsx pipeline/intel/tests/run.ts <suite…>` · Full: `npm test` · Types: `npm run typecheck`

## Log
- Wave 0: data contract written; typecheck clean.
- Wave 1 done: core library, pipeline infra (produce steps: validate → documents → story → narrate → subtitles → retention → render → thumbnail → package → qc; stub steps warn and continue), dashboard infra (#/home landing, STUDIO/CHANNEL nav, 12 episode tabs, job + route registries). Typecheck clean.
- Fixed two pre-existing Windows bugs: (1) narration hashes read pronunciation JSON raw, so git's CRLF checkout made every scene "stale" (would force a full re-narration and push analysis onto estimates) — now normalised in `pipeline/narrate.ts`; barings-leeson manifest is current again. (2) Python subprocesses printed IPA to a cp1252 console and crashed (`npm test` pronunciation check, `it pronounce`) — `PY_ENV` forces UTF-8 stdio.
- Wave 2 launched (story engine · scripts/compression/AI · visual engine), then STOPPED at a usage limit before completion. Its files may be partially written: resume with Workflow({scriptPath: "<session>/workflows/scripts/wave2-p1-features.js", resumeFromRunId: "wf_34cc3986-b27"}) — agents re-read their owned files and finish; then run `npx tsx pipeline/intel/tests/run.ts hooks retention scripts ai shots render` and `npm run typecheck`.
- Resume (session 3): found that a stale pre-limit core-library workflow had overwritten `intel/text.ts` at 19:02 (after wave 1 finished), breaking 4 exports used by facts.ts (7 tsc errors). Restored the exact wave-1 version by replaying its Write + patches from the builder transcript → tsc clean, core 131 + store 28 checks pass. Wave 2 had produced no files before the stop (only `@anthropic-ai/sdk@1.15.0` installed). Wave 2 relaunched from scratch (run wf_3deffca7-3ed); setup relaunched (interrupted at the Chatterbox s3gen download).
- Wave 2 DONE (run wf_3deffca7-3ed). Independently verified: tsc clean; `npm test` → all self-tests pass (every intel suite, studio voice installed); dashboard client builds; barings-leeson episode/research/render untouched. Stills confirm branding held until after the hook, auto-emphasised figures, captions inside the Shorts safe zone.
  - barings-leeson: 24 hooks over 10 strategies; recommended "One account, number 88888, hid the losses that sank Barings." (76/100) vs the existing date-first opener (47, flagged). Retention overall 80, opening 49 (hook.slow — hook ends 4.9 s vs 3 s window; hook.date-first). Structure: investigation; recommends countdown (fled 23 Feb → collapsed three days later).
  - Known limitations: hook fact-sheet patterns tuned to rogue-trader/bank-collapse stories; length advice counts 11 essential beats (> 7) → suggests compression; compress can drop whole escalation scenes; render-level pacing detects cuts reliably, faint reveals weakly; caption safe zone uses estimated line counts.
- Wave 4 DONE: final re-render with losses in crimson (QC PASSED, 18 recommendations); tsc clean; npm test all pass; dashboard verified on v2. Remaining for the editor: approve the 33 research claims (Sources tab), choose/confirm title + cover in Packaging, upload. Nothing committed to git.
- Wave 4: `barings-leeson-v2` produced end to end with the new 10-step pipeline in 360 s — Chatterbox on the RTX 5080 (only the changed opening re-voiced; ASR verified all 17 sentences), render 320 s, QC PASSED (0 critical, 19 recommendations). Editorial choices: hook override "How does one trader lose £827 million without anyone noticing?" (pays off in the final line), opening visual → £827M counter, collapse visual → losses-vs-capital comparison (C21/C22, losses in crimson). Retention on real timings: overall 85 (v1 80), opening 76 (v1 49), curiosity 100, payoff 100; still hook.slow (hook ends 5.0 s vs 3 s). Fixed during wave 4: `it hooks … --version` clashed with the program's --version (now --create-version); retention ignored numbers shown by visuals (counter targets) → false hook.first-visual.
- Wave 3 DONE (resumed run wf_b8fb394b-3a3). Verified: tsc clean; `npm test` all self-tests pass (qc 30, packaging 42, radar 54, analytics 66, home 18 + earlier suites); dashboard builds; Home (case board), Story Radar (41 candidates from a real Wikipedia + newspapers discovery), Packaging pages load with no console errors. barings-leeson: 20 titles (recommended "Barings lost £827 million. Then ING bought it for £1"), 5 cover stills, loop analysis, publish sheet in lab/. A dashboard preview/thumbnail run had regenerated v1 outputs (voice reused — CRLF fix confirmed); restored v1 files with git checkout, kept the untracked preview mp4. Note: v1's render/qc-report.json is pre-category; the new categorised QC runs on v2 in wave 4. Saturation stays "unknown" (no YouTube API key).
- Wave 3 first attempt INTERRUPTED by usage credits after ~16 min (all 3 agents stopped mid-work). On disk: intel/{titles,loop,covers,opportunity,stats,insights,experiments}.ts, pipeline/qc.ts rewrite, pipeline/intel/{packaging,radar,analytics,features,experiments,insights,studio}.ts (no stubs left), pipeline/intel/discovery/*, tests analytics+home. MISSING: tests qc/packaging/radar, docs STORY_RADAR.md + ANALYTICS.md, UI sections (unverified), workspace/stories empty (discovery not run). tsc reported 0 errors at the stop. NEXT: resume wave 3 with a resume note ("your files are partially written — read them, verify, finish the rest and tests"), then verify.
- Wave 3 launch record (run wf_1e88bfed-ca0; script `<session>/workflows/scripts/wave3-p2-p3-features.js`). If interrupted, resume with resumeFromRunId.
- Wave 3 spec drafted: `<session>/workflows/scripts/wave3-specs.txt` (QC + packaging, Story Radar, analytics/experiments/insights + home + settings); assemble with wave 2's COMMON block before launching.
- Setup: torch 2.7.1+cu128 working on the GPU; at the stop, setup was still downloading the Chatterbox turbo model — re-run `npm run setup` (finished steps are skipped) and `npm run doctor`.

## Animation library + Money Mistakes (2–4 Dec 2026)
- 3D animation kit (`src/components/three/kit/`): characters (outfits, poses incl. `sit`, faces, `top`/`headProp`), money (notes, piles, rain, flows), buildings, markets, comedy props (`Comedy3D.tsx`), `Stage3D` with `look: 'studio' | 'day'`. Reel: `samples/3d-kit-reel.mp4`.
- Voice: Qwen3-TTS (Apache-2.0) designed voices beat Chatterbox gb-male on UTMOS (4.51 vs 4.29, WER 0). Tools in `tools/qwen-voice/` (narrate with ASR-verified takes, timeline + caption alignment, mixes, generated comedy SFX/music).
- Samples: Ponzi explainer v1/v2 (town set, +50% hook), Money Mistakes #1 "The Lottery Winner" (fiction comedy: 22 shots, 9 lines, ~222 wpm, squeaky "Genius!", 25.4 s), channel logo + banner (`MoneyMistakes-Logo` / `MoneyMistakes-Banner` stills).
- Owner renamed the channel concept to "Money Mistakes"; upload + branding steps in docs/MONEY_MISTAKES.md (manual in YouTube Studio).
- Not yet done: Phase 1 (wire 1–3 animated moments into documentary episodes) waits for the owner's go-ahead.
