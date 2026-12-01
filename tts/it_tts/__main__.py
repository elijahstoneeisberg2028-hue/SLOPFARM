"""
INTERESTING TRADES narration CLI.

Kokoro (fast draft voice, .venv):
  python -m it_tts synth   --job job.json --out result.json
  python -m it_tts say     --text "..." --voice bm_george --speed 1.1 --out test.wav
  python -m it_tts explain --text "..." [--dict pronunciation/global.json]
  python -m it_tts voices

Chatterbox studio voice (.venv-studio):
  python -m it_tts studio      --job job.json --out result.json
  python -m it_tts studio-say  --text "..." --reference voices/gb-male.wav --model turbo --out test.wav
  python -m it_tts make-voice  --seed seed.wav --text "..." --out voices/new-voice.wav
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MODEL_DIR = ROOT / "models" / "kokoro"
GLOBAL_DICT = str(ROOT / "pronunciation" / "global.json")


def main() -> int:
    ap = argparse.ArgumentParser(prog="it_tts")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("synth")
    s.add_argument("--job", required=True)
    s.add_argument("--out", required=True)
    say = sub.add_parser("say")
    say.add_argument("--text", required=True)
    say.add_argument("--voice", default="bm_george")
    say.add_argument("--speed", type=float, default=0.94)
    say.add_argument("--lang", default="en-gb")
    say.add_argument("--dict", action="append", default=[])
    say.add_argument("--out", required=True)
    ex = sub.add_parser("explain")
    ex.add_argument("--text", required=True)
    ex.add_argument("--lang", default="en-gb")
    ex.add_argument("--dict", action="append", default=[])
    sub.add_parser("voices")
    st = sub.add_parser("studio")
    st.add_argument("--job", required=True)
    st.add_argument("--out", required=True)
    ss = sub.add_parser("studio-say")
    ss.add_argument("--text", required=True)
    ss.add_argument("--reference", default=None)
    ss.add_argument("--model", default="turbo")
    ss.add_argument("--speed", type=float, default=1.0)
    ss.add_argument("--exaggeration", type=float, default=0.5)
    ss.add_argument("--dict", action="append", default=[])
    ss.add_argument("--out", required=True)
    mv = sub.add_parser("make-voice")
    mv.add_argument("--seed", default=None, help="reference clip to derive the voice from")
    mv.add_argument("--text", required=True)
    mv.add_argument("--model", default="standard")
    mv.add_argument("--exaggeration", type=float, default=0.5)
    mv.add_argument("--out", required=True)
    a = ap.parse_args()

    if a.cmd == "synth":
        from .synth import run_job

        job = json.loads(Path(a.job).read_text(encoding="utf-8"))
        job.setdefault("modelDir", str(MODEL_DIR))
        Path(a.out).write_text(json.dumps(run_job(job), indent=1), encoding="utf-8")
        print(json.dumps({"event": "done"}), flush=True)
    elif a.cmd == "say":
        from .synth import run_job

        job = {"modelDir": str(MODEL_DIR), "voice": a.voice, "speed": a.speed, "lang": a.lang, "dictionaries": a.dict or [GLOBAL_DICT], "scenes": [{"id": "say", "text": a.text, "out": a.out}]}
        res = run_job(job)
        print(json.dumps({"event": "done", "duration": res["scenes"][0]["duration"], "words": res["scenes"][0]["words"]}), flush=True)
    elif a.cmd == "explain":
        from .synth import explain

        rows = explain(a.text, {"modelDir": str(MODEL_DIR), "lang": a.lang, "dictionaries": a.dict or [GLOBAL_DICT]})
        print(json.dumps(rows, ensure_ascii=False, indent=1))
    elif a.cmd == "voices":
        print(json.dumps(sorted(p.stem for p in (MODEL_DIR / "voices").glob("*.bin"))))
    elif a.cmd == "studio":
        from .studio import run_studio_job

        job = json.loads(Path(a.job).read_text(encoding="utf-8"))
        Path(a.out).write_text(json.dumps(run_studio_job(job), indent=1), encoding="utf-8")
        print(json.dumps({"event": "done"}), flush=True)
    elif a.cmd == "studio-say":
        from .studio import run_studio_job

        job = {"model": a.model, "reference": a.reference, "speed": a.speed, "exaggeration": a.exaggeration, "dictionaries": a.dict or [GLOBAL_DICT], "scenes": [{"id": "say", "text": a.text, "out": a.out}]}
        res = run_studio_job(job)
        sc = res["scenes"][0]
        print(json.dumps({"event": "done", "duration": sc["duration"], "words": sc["words"], "verification": sc.get("verification")}), flush=True)
    elif a.cmd == "make-voice":
        from .studio import make_reference

        d = make_reference(a.out, a.text, a.seed, a.model, a.exaggeration)
        print(json.dumps({"event": "done", "duration": d}), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
