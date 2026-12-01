# INTERESTING TRADES — project guide for Claude

Automated documentary studio for the faceless YouTube Shorts channel **INTERESTING TRADES** (true financial-scandal stories; documentary, not investment advice). A researched `research.json` + `episode.json` become a finished 1080×1920 video with one command.

## Setup (a fresh checkout has no models or Python envs)
```bash
npm install && npm run setup     # ~6 GB: PyTorch + Chatterbox studio voice, Kokoro draft voice, assets
npm test                         # self-tests
npm run doctor                   # environment check
```
Needs Node 20+, Python 3.10–3.13 (3.11 best), FFmpeg. Setup is slow; skip it unless the task needs narration or rendering.

## Everyday commands
- `npm run produce -- <id>` — validate → docs → narrate → subtitles → render → thumbnails → QC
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
Sample episode `barings-leeson` (Case 001, 59.9 s, studio voice) is complete and QC-passed; its sources await human approval. Possible next steps: a retention-focused "v2" (2-second hook, faster cuts, loop ending, hook variants), more episodes.
