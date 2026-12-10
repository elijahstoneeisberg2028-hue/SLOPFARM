"""hearcheck.py script.json hear.jsonl -> OK/-- per take (heard words == script words)."""
import json, re, sys, os
s = json.load(open(sys.argv[1], encoding='utf-8'))
T = {x['id']: x['text'] for x in s['scenes']}
def n(t):
    t = t.lower().replace('-', ' ').replace('…', ' ').replace('é', 'e')
    t = t.replace('twenty ten', '2010').replace('two thousand ten', '2010').replace('two thousand and ten', '2010')
    t = t.replace('10,000', 'ten thousand').replace('10000', 'ten thousand')
    t = t.replace('20%', 'twenty percent').replace('8 cents', 'eight cents').replace('$1', 'one dollar')
    return re.sub(r"[^a-z0-9' ]", "", t).split()
for line in open(sys.argv[2], encoding='utf-8'):
    try:
        d = json.loads(line)
    except Exception:
        continue
    name = os.path.basename(d['file'].replace(chr(92), '/'))
    sid = name.rsplit('-t', 1)[0]
    if sid not in T:  # an old take from a scene the script no longer has
        continue
    ok = n(d['heard']) == n(T[sid].replace('*', ''))
    print(('OK ' if ok else '-- ') + name, d['sec'], d['heard'])
