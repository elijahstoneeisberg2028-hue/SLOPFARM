"""Narrate a script.json with Chatterbox Turbo (the standard Money Mistakes voice since 11 Dec 2026; the owner picked it
over Qwen3-TTS in a side-by-side). Same command line and NARRATE_* env vars as narrate.py, so tools/episode.py can
swap engines. Runs in the studio env (.venv-studio). The reference clip sets the voice (default: our designed
us-deadpan-comedy voice, synthetic, not a real person). Each take is trimmed of leading/trailing silence; the hearing
check in episode.py picks the takes.
Usage: python narrate_cb.py script.json ref.wav "<ref text, unused>" outdir [takes]
"""
import sys, json, re, os, time
from pathlib import Path
import numpy as np, torch, soundfile as sf

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
import speech  # noqa: E402  (shared pronunciation + number spelling)
from chatterbox.tts_turbo import ChatterboxTurboTTS  # noqa: E402

script, ref, _ref_text, out = sys.argv[1:5]
takes = int(sys.argv[5]) if len(sys.argv) > 5 else 3
SEED = int(os.environ.get("NARRATE_SEED", "1000"))
ONLY = [x for x in os.environ.get("NARRATE_ONLY", "").split(",") if x]
OFFSET = int(os.environ.get("NARRATE_OFFSET", "0"))
# Chatterbox-only respellings (it says these right; the shared pronounce.json is tuned for Qwen)
CB_SAY = {"Chewbert": "Chewburt", "Chewbert's": "Chewburt's"}

t0 = time.time()
tts = ChatterboxTurboTTS.from_local(ROOT / "models" / "chatterbox-turbo", "cuda" if torch.cuda.is_available() else "cpu")
tts.prepare_conditionals(ref, exaggeration=0.5)
print(json.dumps({"event": "loaded", "s": round(time.time() - t0, 1)}), flush=True)

for sc in json.load(open(script, encoding="utf-8"))["scenes"]:
    if ONLY and sc["id"] not in ONLY:
        continue
    say = speech.for_tts(sc.get("say", re.sub(r"\*+", "", sc["text"])))
    for k, v in CB_SAY.items():
        say = re.sub(r"\b" + re.escape(k) + r"\b", v, say)
    for k in range(OFFSET, OFFSET + takes):
        torch.manual_seed(SEED + k)
        np.random.seed((SEED + k) % (2**32))
        a = tts.generate(say, temperature=0.65, repetition_penalty=1.2, top_p=0.95, top_k=1000).squeeze().detach().cpu().numpy().astype(np.float32)
        e = np.nonzero(np.abs(a) > 0.02 * max(1e-6, float(np.abs(a).max())))[0]
        if len(e):
            a = a[max(0, e[0] - int(0.03 * tts.sr)): e[-1] + int(0.06 * tts.sr)]
        sf.write(f"{out}/{sc['id']}-t{k}.wav", a, tts.sr)
        print(json.dumps({"id": sc["id"], "take": k, "sec": round(len(a) / tts.sr, 2)}), flush=True)
print(json.dumps({"event": "done"}), flush=True)
