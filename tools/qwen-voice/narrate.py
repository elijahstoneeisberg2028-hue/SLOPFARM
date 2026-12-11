"""Narrate a script.json with Qwen3-TTS: clone one designed narrator voice (ICL mode) so every line
sounds like the same person; up to N takes per line, keep the best take that speech recognition hears
word-perfect (highest UTMOS among those).
Usage: python narrate.py script.json ref.wav "<ref text>" outdir [takes]
"""
import sys, json, re, time
import torch, soundfile as sf
from qwen_tts import Qwen3TTSModel

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from evaluate import score  # noqa: E402
import speech  # noqa: E402  (shared pronunciation + number spelling)

torch.set_num_threads(4)
script, ref, ref_text, out = sys.argv[1:5]
takes = int(sys.argv[5]) if len(sys.argv) > 5 else 3
plain = lambda t: re.sub(r"\*+", "", t)
import os
SEED = int(os.environ.get("NARRATE_SEED", "1000"))  # a different seed base gives fresh takes of the same line
ALL = os.environ.get("NARRATE_ALL") == "1"  # keep recording every take instead of stopping at the first perfect one
ONLY = [x for x in os.environ.get("NARRATE_ONLY", "").split(",") if x]  # re-record just these line ids
OFFSET = int(os.environ.get("NARRATE_OFFSET", "0"))  # take numbers (and seeds) start here, so re-records never overwrite

t0 = time.time()
GPU = torch.cuda.is_available()
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cuda:0" if GPU else "cpu", dtype=torch.bfloat16 if GPU else torch.float32)
prompt = m.create_voice_clone_prompt(ref_audio=ref, ref_text=ref_text)
print(json.dumps({"event": "loaded", "s": round(time.time() - t0, 1)}), flush=True)

result = []
for sc in json.load(open(script, encoding="utf-8"))["scenes"]:
    if ONLY and sc["id"] not in ONLY:
        continue
    text = plain(sc["text"])
    say = speech.for_tts(sc.get("say", text))  # "say" in the script overrides the spoken text for one line
    best = None
    for k in range(OFFSET, OFFSET + takes):
        torch.manual_seed(SEED + k)
        wavs, sr = m.generate_voice_clone(text=say, language="English", voice_clone_prompt=prompt)
        path = f"{out}/{sc['id']}-t{k}.wav"
        sf.write(path, wavs[0], sr)
        s = score(path, say)
        s["take"] = k
        print(json.dumps({"id": sc["id"], **s}), flush=True)
        if s["wer"] == 0 and (best is None or best["wer"] > 0 or s["utmos"] > best["utmos"]):
            best = {**s, "path": path}
        elif best is None or (best["wer"] > 0 and s["wer"] < best["wer"]):
            best = {**s, "path": path}
        if best["wer"] == 0 and k >= OFFSET + 1 and not ALL:
            break
    result.append({"id": sc["id"], "text": text, **best})
json.dump(result, open(f"{out}/best{'-' + str(OFFSET) if OFFSET else ''}.json", "w"), indent=1)
print(json.dumps({"event": "done"}), flush=True)
