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

torch.set_num_threads(4)
script, ref, ref_text, out = sys.argv[1:5]
takes = int(sys.argv[5]) if len(sys.argv) > 5 else 3
plain = lambda t: re.sub(r"\*+", "", t)

t0 = time.time()
GPU = torch.cuda.is_available()
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cuda:0" if GPU else "cpu", dtype=torch.bfloat16 if GPU else torch.float32)
prompt = m.create_voice_clone_prompt(ref_audio=ref, ref_text=ref_text)
print(json.dumps({"event": "loaded", "s": round(time.time() - t0, 1)}), flush=True)

result = []
for sc in json.load(open(script))["scenes"]:
    text = plain(sc["text"])
    best = None
    for k in range(takes):
        torch.manual_seed(1000 + k)
        wavs, sr = m.generate_voice_clone(text=text, language="English", voice_clone_prompt=prompt)
        path = f"{out}/{sc['id']}-t{k}.wav"
        sf.write(path, wavs[0], sr)
        s = score(path, text)
        s["take"] = k
        print(json.dumps({"id": sc["id"], **s}), flush=True)
        if s["wer"] == 0 and (best is None or best["wer"] > 0 or s["utmos"] > best["utmos"]):
            best = {**s, "path": path}
        elif best is None or (best["wer"] > 0 and s["wer"] < best["wer"]):
            best = {**s, "path": path}
        if best["wer"] == 0 and k >= 1:
            break
    result.append({"id": sc["id"], "text": text, **best})
json.dump(result, open(f"{out}/best.json", "w"), indent=1)
print(json.dumps({"event": "done"}), flush=True)
