#!/usr/bin/env bash
# Create a portable archive of the studio (sources, docs, episodes and their outputs).
# Regenerable bulk is excluded: node_modules, .venv, the voice model, generated music, caches.
# Restore with:  npm install && npm run setup
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-out/interesting-trades-$(date +%Y%m%d).tar.gz}"
mkdir -p "$(dirname "$OUT")"
tar --exclude='./node_modules' --exclude='./.venv' --exclude='./.venv-studio' --exclude='./.cache' \
    --exclude='./models/kokoro/model.onnx' --exclude='./models/kokoro/voices' \
    --exclude='./models/chatterbox' --exclude='./models/chatterbox-turbo' --exclude='./models/aligner' --exclude='./models/utmos' \
    --exclude='./public/audio/music' --exclude='./dashboard/dist' \
    --exclude='./out' --exclude='./episodes/*/audio/cache' --exclude='*.part' \
    -czf "$OUT" .
echo "Wrote $OUT ($(du -h "$OUT" | cut -f1))"
