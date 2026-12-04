import sys, time, json, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(4)
out = sys.argv[1]
designs = {
 "gb_witty": "A British male storyteller in his early thirties, the voice of a hugely popular YouTube explainer channel. Energetic, witty and playful, with a knowing smile in his voice. Upbeat pace, lively pitch that rises and falls, punchy emphasis on the key words, short dramatic pauses before a reveal. Clear diction, never shouting.",
 "gb_secret": "A cheeky British male narrator in his late twenties telling a friend a juicy secret. Conspiratorial and fun, leaning in close, quick and animated, big expressive emphasis and playful surprise on the twist. Warm, clear and confident.",
 "us_hype": "An American male YouTube storyteller in his late twenties. Excited, fast and punchy like a viral explainer video, with dramatic emphasis, rising tension and an amused, slightly incredulous tone. Clear and natural, not shouting, not a radio announcer.",
 "us_female": "An American female storyteller in her late twenties with a lively, witty and playful delivery, like a top viral explainer channel. Bright, expressive, quick pace, sly humour and dramatic emphasis on the reveal. Clear and natural.",
}
text = "Your friend just made fifty percent in ninety days. Now he wants you in. Here's what he isn't telling you."
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
for k, d in designs.items():
    for seed in (1, 2):
        torch.manual_seed(seed)
        wavs, sr = m.generate_voice_design(text=text, language="English", instruct=d)
        sf.write(f"{out}/{k}-s{seed}.wav", wavs[0], sr)
        print(k, seed, round(len(wavs[0]) / sr, 2), flush=True)
json.dump(designs, open(f"{out}/designs.json", "w"), indent=1)
