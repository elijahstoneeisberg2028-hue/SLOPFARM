cd /c/Users/Elijah/Desktop/it/SLOPFARM
REF="You just won a million dollars. You're officially rich. No more working. Then you find a crypto expert. He's got a Lambo. A gold watch. And zero qualifications."
NARRATE_SEED=33 NARRATE_ALL=1 tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/narrate.py samples/bitcoin12/script.json voices/qwen/us-deadpan-comedy.wav "$REF" samples/bitcoin12/raw 3 > samples/bitcoin12/narrate.log 2>&1
cp samples/bitcoin12/raw/*.wav samples/bitcoin12/takes/
tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/hear_fast.py 1.2 samples/bitcoin12/hs samples/bitcoin12/takes/*.wav > samples/bitcoin12/hear.jsonl 2>/dev/null
echo done > samples/bitcoin12/rec.done
