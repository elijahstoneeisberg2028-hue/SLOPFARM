cd /c/Users/Elijah/Desktop/it/SLOPFARM
REF="You just won a million dollars. You're officially rich. No more working. Then you find a crypto expert. He's got a Lambo. A gold watch. And zero qualifications."
NARRATE_SEED=35 NARRATE_ALL=1 tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/narrate.py samples/speedbump/script.json voices/qwen/us-deadpan-comedy.wav "$REF" samples/speedbump/raw 3 > samples/speedbump/narrate.log 2>&1
cp samples/speedbump/raw/*.wav samples/speedbump/takes/
tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/hear_fast.py 1.2 samples/speedbump/hs samples/speedbump/takes/*.wav > samples/speedbump/hear.jsonl 2>/dev/null
echo done > samples/speedbump/rec.done
