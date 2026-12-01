# Voice & narration

Two local engines, both free, both commercial-use licences, no paid API:

| | **Studio voice — Chatterbox** (default) | **Draft voice — Kokoro** |
|---|---|---|
| Sound | natural, expressive, human-like delivery | clean but flatter and more mechanical |
| Model | Chatterbox Turbo (350M) or Standard (500M) by Resemble AI, **MIT** | Kokoro-82M, **Apache-2.0** |
| Speed (4-core CPU) | ~1.6× real time (turbo); fast on NVIDIA/Apple GPUs | ~0.3× real time |
| Word timings | forced alignment to the final audio (wav2vec2, exact) | reported by the model (exact) |
| Verification | every sentence transcribed back; regenerated if words are skipped/repeated | — |
| Voices | house voices in `voices/`, or any 5–20 s reference clip | 12 preset voices + blends |
| Python env | `.venv-studio` (PyTorch) | `.venv` (ONNX Runtime) |

### Measured on the same narration (this repository's voice lab)

| Voice | Naturalness (UTMOS, 1–5) | Expressiveness (pitch variation) | Pace |
|---|---|---|---|
| Kokoro `bm_george` @1.2× | 4.24 | 4.2 semitones | 159 wpm |
| **Chatterbox Turbo · `gb-male`** | **4.45** | **6.9 semitones** | 154 wpm |

UTMOS22 is the VoiceMOS-Challenge-winning predictor of listener ratings; pitch variation measures how far the voice moves away from a monotone. Reproduce with `tools/voice_metrics.py`.

## Choosing a voice

```json
"voice": {"engine": "chatterbox", "voice": "gb-male", "model": "turbo"}
```

House voices (synthetic — each was seeded from a Kokoro voice and re-performed by Chatterbox, so **no real person's voice is imitated**):

| id | character |
|---|---|
| `gb-male` | British male documentary narrator (default) |
| `gb-female` | British female narrator |
| `us-male` | American male narrator |
| `us-female` | American female narrator |

Audition them: `npm run it -- auditions` (writes `out/voice-auditions/studio-*.wav`), or **Dashboard → Voice lab**.

### Your own voice

Record 10–20 seconds of clean speech (quiet room, no music, natural documentary delivery), save it as `voices/my-voice.wav`, then use `"voice": "my-voice"`. Only clone voices you own or have written permission to use. You can also reference a file inside the episode folder: `"voice": "assets/narrator.wav"`.

To build another synthetic house voice: `bash tools/make_house_voices.sh` (edit the list at the top) — requires the standard model (`npm run setup -- --studio-standard`).

## Delivery controls (studio)

| Field | Default | Effect |
|---|---|---|
| `model` | `turbo` | `standard` is slower but supports `exaggeration` |
| `exaggeration` | 0.5 | standard only: 0.3 calm … 0.8 dramatic |
| `cfgWeight` | 0.5 | standard only: lower = faster, looser pacing |
| `temperature` | 0.8 | lower = steadier, higher = more varied |
| `seed` | 7 | change it for a different read of the same lines |
| `speed` | 1.0 | pitch-preserving tempo change (ffmpeg atempo) |
| `verify` | true | speech-recognition check + automatic retakes (up to 3) |
| `sentencePause` | 0.3 | silence between sentences; `[pause 0.6]` in narration for a beat |

Short declarative sentences with full stops give the most authoritative read. Punctuation shapes intonation: commas and dashes create natural pauses.

## Pronunciation

Shared by both engines. Numbers, currency, dates, ordinals, percentages, fractions, decades, year ranges, long account numbers and acronyms are normalised automatically:

| Written | Spoken |
|---|---|
| `£827 million` | eight hundred and twenty-seven million pounds |
| `$1.3bn` | one point three billion dollars |
| `1762` / `2005` | seventeen sixty-two / two thousand and five |
| `17 January 1995` | the seventeenth of January, nineteen ninety-five |
| `6½ years` | six and a half years |
| `88888` | eight eight eight eight eight |
| `ING`, `SEC`, `U.S.` | spelled letter by letter |

Dictionaries (later wins): `pronunciation/global.json`, then `episodes/<id>/pronunciation.json` (`"pronunciation": ["global", "episode"]`).

```json
{"match": "Barings", "say": "Bairings"}
{"match": "Credit Suisse", "say": "Credit Swiss"}
{"match": "Leeson", "ipa": "lˈiːsən", "say": "Leeson"}
```

`say` respellings work with both engines. `ipa` is used by Kokoro; the studio engine uses `say` (or the original word) for that entry. Check text with `npm run it -- pronounce "…"`.

## Caching, retakes and regeneration

Each sentence is cached by (engine, voice reference, settings, text). Editing one line only regenerates that line. `narrate --force` clears the cache; changing `seed` gives a fresh performance. Sentences that still differ from the script after three takes are reported in the narration log and in QC.

## Recorded narration

- Per scene: `"audioFile": "audio/import/scene-id.wav"`; whole episode: `"voice": {"engine": "import"}` with `audio/import/<scene-id>.wav` files.
- With the studio environment installed, imported audio is **force-aligned** (exact subtitle timing); otherwise timings are estimated and flagged in QC.

## Hardware notes

CPU works everywhere (≈2 minutes of synthesis for a one-minute episode on 4 cores). `npm run setup` installs the CUDA build of PyTorch automatically when an NVIDIA GPU is present, and the standard build on macOS (Apple-silicon GPU via MPS); both are many times faster.
