"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json', encoding='utf-8'))
P = "Your advisor says|your portfolio|needs a haircut.|So you go|to a barber.|You ask for|ninety percent off.|The barber|is a goat.|He cuts|ninety percent.|Of your hair.|You bring him|your stocks too.|Genius.|He cuts them|in half.|Then in half|again.|Now your portfolio|is confetti.|And you|are bald.|So you buy|new stocks.|Your hair|grows back.".split("|")
n = lambda w: re.sub(r"[^a-z0-9'é]", "", w.lower().replace('’', "'"))
W = t['words']; i = 0; pages = []
for ph in P:
    ws = ph.split()
    grp = W[i:i + len(ws)]
    assert [n(a) for a in ws] == [n(g['text']) for g in grp], (ph, [g['text'] for g in grp])
    pages.append({'start': grp[0]['start'], 'end': None, 'words': [dict(g) for g in grp]})
    i += len(ws)
assert i == len(W), (i, len(W))
for k, p in enumerate(pages):
    p['end'] = pages[k + 1]['start'] if k + 1 < len(pages) else t['end']
pages[0]['start'] = 0
t['pages'] = pages
json.dump(t, open('timeline.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(pages), 'pages; end', t['end'], '; shortest:', sorted((p['end'] - p['start'], ' '.join(w['text'] for w in p['words'])) for p in pages)[:4])
