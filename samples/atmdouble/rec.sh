cd /c/Users/Elijah/Desktop/it/SLOPFARM
REF="You just won a million dollars. You're officially rich. No more working. Then you find a crypto expert. He's got a Lambo. A gold watch. And zero qualifications."
NARRATE_SEED=34 NARRATE_ALL=1 tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/narrate.py samples/atmdouble/script.json voices/qwen/us-deadpan-comedy.wav "$REF" samples/atmdouble/raw 3 > samples/atmdouble/narrate.log 2>&1
cp samples/atmdouble/raw/*.wav samples/atmdouble/takes/
tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/hear_fast.py 1.2 samples/atmdouble/hs samples/atmdouble/takes/*.wav > samples/atmdouble/hear.jsonl 2>/dev/null
echo done > samples/atmdouble/rec.done
