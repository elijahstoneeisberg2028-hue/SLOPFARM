# INTERESTING TRADES — Documentary Production Engine

A local, reusable system that turns a researched **episode JSON** into a finished vertical documentary Short: natural studio-quality narration, word-synchronised subtitles, animated financial graphics, sound design, loudness mastering, thumbnails and an automated quality-control report.

```
research.json + episode.json  ──►  validate ─► narrate ─► subtitles ─► render ─► thumbnails ─► QC
                                   (facts gate)  (Chatterbox)  (word-exact)  (Remotion)           (ffprobe/ffmpeg)
```

- **Sample episode:** `episodes/barings-leeson/` — *The Trader Who Broke Barings* (63.8 s, 1080×1920, QC passed)
- **Dashboard:** `npm run dashboard` → http://localhost:4400
- **One command:** `npm run produce -- <episode-id>`

---

## 1. Installation

Requirements (all free):

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20+ (22 recommended) | https://nodejs.org |
| Python | 3.10+ | used only for the local voice engine |
| FFmpeg + ffprobe | 6+ | on PATH (`brew install ffmpeg`, `winget install ffmpeg`, `apt install ffmpeg`) |
| Disk | ~6 GB | node_modules, PyTorch and the voice models |

Get the project: on https://github.com/elijahstoneeisberg2028-hue/slopfarm click **Code → Download ZIP** and unzip it (or `git clone https://github.com/elijahstoneeisberg2028-hue/slopfarm`). Then, in a terminal inside that folder:

```bash
npm install            # Remotion, React, TypeScript tooling
npm run setup          # Python envs + studio voice (Chatterbox, ~3.4 GB) + draft voice (Kokoro) + generated assets
npm run doctor         # checks everything
npm test               # fast self-tests (markup, timeline, captions, CSV, text normalisation)
```

`setup` is idempotent. The studio voice needs Python 3.10–3.13 (3.11 recommended); `npm run setup -- --no-studio` installs only the lighter draft voice. Remotion downloads its own headless Chrome on the first render if none is found.
On Windows, run the same commands in PowerShell; the Python venv is detected automatically.

## 2. Producing an episode

```bash
npm run produce -- barings-leeson            # full pipeline, master render + QC
npm run produce -- barings-leeson --preview  # half-resolution preview, faster
```

Outputs land in the episode folder:

| Output | Path |
|---|---|
| Master video (H.264, AAC, −14 LUFS) | `episodes/<id>/render/<id>.mp4` |
| Thumbnails | `episodes/<id>/thumbnail/thumbnail.jpg` (1080×1920), `thumbnail-wide.jpg` (1280×720) |
| Subtitles | `episodes/<id>/subtitles/<id>.srt`, `.vtt`, `captions.json` |
| QC report | `episodes/<id>/render/qc-report.md` (+ `.json`, `contact-sheet.jpg`, `frames/`) |
| Script / research / source review | `script.md`, `research.md`, `sources.html` |
| YouTube description with cited sources | `description.txt` |

## 3. Individual commands

```bash
npm run it -- list                          # library overview
npm run it -- new enron --title "The Smartest Guys in the Room"
npm run it -- import path/episode.json --research path/research.json
npm run it -- validate <id>                 # schema + factual gate + assets
npm run it -- docs <id>                     # research.md, sources.html, script.md
npm run it -- narrate <id> [--force]        # local TTS, cached per sentence
npm run it -- subtitles <id>
npm run it -- render <id> [--preview]
npm run it -- frame <id> --seconds 12.5     # single still for inspection
npm run it -- thumbnail <id>
npm run it -- qc <id>
npm run it -- review <id> --claim C01,C02 --status approved --reviewer "Your Name"
npm run it -- duplicate <id> <new-id>       # copy without renders
npm run it -- archive <id>                  # moves to archive/
npm run it -- voices | voice-test [--engine kokoro] | auditions | pronounce "text"
npm run it -- library                       # renders the animation-library reel
npm run it -- schema                        # regenerate JSON Schema files
npm run studio                              # Remotion Studio (library composition)
```

## 4. Dashboard

`npm run dashboard` then open http://localhost:4400:

- **Overview** – status, one-click *Produce*, preview render, narrate, render, thumbnails, QC, with live progress, ETA and logs
- **Preview** – real-time Remotion Player with narration, music and subtitles; click any scene to jump; render a full-quality still at the playhead
- **Scenes** – edit narration, transitions, backgrounds, caption placement, claims and visual parameters; reorder/duplicate/delete scenes
- **Script JSON** – edit `episode.json` / `research.json` with validation on save
- **Sources** – review every claim, its quoted evidence, discrepancies and source links; approve or reject
- **Voice** – voice lab (studio or draft engine, house voices, your own reference clip, speed), pronunciation checker, per-scene playback with verification status, regenerate
- **QC** – the full report with inspection frames · **Files** – outputs and "open folder"
- **Studio** – new/import episodes, animation library browser, voice lab

## 5. Writing new episodes with another AI model

Give the model `docs/AI_AUTHORING_GUIDE.md`, `schema/episode.schema.json`, `schema/research.schema.json` and the Barings files as examples. It returns `research.json` + `episode.json`; import them (dashboard or `it import`), review sources, then `produce`.

## 6. Documentation

| Document | Contents |
|---|---|
| `docs/ARCHITECTURE.md` | components, data flow, rendering, directory layout |
| `docs/EPISODE_FORMAT.md` | the episode JSON format, every field and visual type |
| `docs/AI_AUTHORING_GUIDE.md` | instructions for an AI model writing research + scripts |
| `docs/RESEARCH_STANDARDS.md` | fact-checking rules, claim statuses, the publication gate |
| `docs/DESIGN_SYSTEM.md` | palette, typography, spacing, motion, captions, safe zones |
| `docs/ANIMATION_LIBRARY.md` | all visual types, illustrations, transitions, sound cues |
| `docs/VOICE.md` | voices, speed, blends, pronunciation dictionaries, imported audio |
| `docs/QUALITY_CONTROL.md` | every QC check and how to fix failures |

## 7. Licences & credits

- Fonts: Newsreader, Archivo, IBM Plex Mono — SIL Open Font License (via Fontsource).
- Studio voice: Chatterbox / Chatterbox Turbo by Resemble AI (MIT; output carries Resemble's imperceptible PerTh watermark). Alignment & verification: wav2vec2-base-960h (Apache-2.0). Quality metric: UTMOS22 (MIT).
- Draft voice: Kokoro-82M (Apache-2.0), timestamped ONNX export by onnx-community; espeak-ng phonemiser (GPL, via espeakng-loader).
- Maps: Natural Earth (public domain) via `world-atlas`.
- Music, sound effects, textures, illustrations: generated procedurally by this project — no third-party media.
- Rendering: Remotion — free for individuals and companies of up to three people; larger companies need a Remotion company licence (https://remotion.dev/license).
- Market data in the sample episode: Nikkei 225 © Nikkei Inc., via FRED — check terms before commercial use.
