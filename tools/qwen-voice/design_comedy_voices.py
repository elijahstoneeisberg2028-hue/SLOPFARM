import sys, torch, json, soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(4)
out = sys.argv[1]
designs = {
 "us_deadpan": "A deadpan American male narrator of viral comedy shorts, early thirties. Extremely fast, rapid-fire delivery with almost no pauses, dry and sarcastic, flat unimpressed tone with sharp comic timing on the punchline. Clear diction even at high speed.",
 "us_fast": "A fast-talking American male comedy narrator in his twenties, speaking very quickly like a viral TikTok storyteller. Energetic, sarcastic, slightly amused, punchy rhythm, tiny pauses only before punchlines. Crisp and clear.",
 "gb_deadpan": "A dry, deadpan British male comedy narrator in his thirties, talking very fast with a sarcastic, unimpressed tone and perfect comic timing. Rapid-fire, crisp diction, no theatrical pauses.",
}
text = "You just won a million dollars. You're officially rich. No more working. Then you find a crypto expert. He's got a Lambo. A gold watch. And zero qualifications."
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
for k, d in designs.items():
    for seed in (1, 2):
        torch.manual_seed(seed)
        wavs, sr = m.generate_voice_design(text=text, language="English", instruct=d)
        sf.write(f"{out}/{k}-s{seed}.wav", wavs[0], sr)
        print(k, seed, round(len(wavs[0]) / sr, 2), flush=True)
