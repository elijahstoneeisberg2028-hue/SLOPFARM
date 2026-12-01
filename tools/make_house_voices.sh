#!/usr/bin/env bash
# Build the studio's synthetic house voices: a Kokoro voice seeds the timbre,
# Chatterbox re-performs it naturally, and that performance becomes the reference.
# No real person's voice is used.
set -euo pipefail
cd "$(dirname "$0")/.."
PY_K=.venv/bin/python; PY_S=.venv-studio/bin/python
[ -x "$PY_S" ] || PY_S=.venv-studio/Scripts/python.exe
SEED_TEXT="Every fortune leaves a paper trail. Behind the headlines are ledgers, letters and decisions made in quiet rooms. This is how it happened, told from the record."
REF_TEXT="Every fortune leaves a paper trail. Behind the headlines are ledgers, letters, and decisions made in quiet rooms. Some of them built empires. Others brought them down. This is how it happened, told from the record."
for pair in "gb-male:bm_george:en-gb" "gb-female:bf_isabella:en-gb" "us-male:am_fenrir:en-us" "us-female:af_heart:en-us"; do
  IFS=: read -r NAME KOKORO LANG <<< "$pair"
  (cd tts && ../$PY_K -m it_tts say --voice "$KOKORO" --speed 1.0 --lang "$LANG" --text "$SEED_TEXT" --out "../voices/seeds/$NAME-seed.wav" > /dev/null)
  (cd tts && TQDM_DISABLE=1 ../$PY_S -m it_tts make-voice --seed "../voices/seeds/$NAME-seed.wav" --text "$REF_TEXT" --out "../voices/$NAME.wav" 2>/dev/null | tail -1)
  echo "built voices/$NAME.wav (seeded from Kokoro $KOKORO)"
done
