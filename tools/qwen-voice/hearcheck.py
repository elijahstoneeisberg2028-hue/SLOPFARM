"""hearcheck.py script.json hear.jsonl -> one line per take: OK/-- name seconds heard

A take passes when the words speech recognition heard equal the script's words. Both sides are normalised
by speech.py: money, numbers and years spelled out ("$1,000" == "a thousand dollars"), and known
mishearings from pronounce.json (Chewbert -> "Schubert") plus the script's own "hear" map mapped back.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import speech  # noqa: E402

s = json.load(open(sys.argv[1], encoding='utf-8'))
T = {x['id']: x['text'] for x in s['scenes']}
extra = s.get('hear', {})
for line in open(sys.argv[2], encoding='utf-8'):
    try:
        d = json.loads(line)
    except Exception:
        continue
    name = os.path.basename(d['file'].replace(chr(92), '/'))
    sid = name.rsplit('-t', 1)[0]
    if sid not in T:  # an old take from a scene the script no longer has
        continue
    ok = speech.same(d['heard'], T[sid], extra)
    print(('OK ' if ok else '-- ') + name, d['sec'], d['heard'])
