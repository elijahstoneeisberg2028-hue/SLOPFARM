cd /c/Users/Elijah/Desktop/it/SLOPFARM
REF="fucking head. You can't look your girlfriend in the eye. It's in there. You can't even take a piss. It pisses right back at you. I know. Vampires don't have reflections. So you fly to Transylvania and let one bite your fucking neck. You check the mirror. Nothing. Genius. Wait. Fuck. The verdict's at noon. You step outside. Boom. You go up like a fucking bonfire. You drag yourself into court. Still smoking. No reflection. The jury rules. You're the fucking copy. Fucking genius."
NARRATE_SEED=10100 NARRATE_ALL=1 tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/narrate.py samples/haircut/script.json voices/qwen/owner-voice2.wav "$REF" samples/haircut/raw 5 > samples/haircut/narrate.log 2>&1
for f in samples/haircut/raw/*.wav; do ffmpeg -y -loglevel error -i "$f" -af "rubberband=pitch=1.06" "samples/haircut/takes/$(basename $f)"; done
tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/hear_fast.py 1.0 samples/haircut/hs samples/haircut/takes/*.wav > samples/haircut/hear.jsonl 2>/dev/null
echo done
