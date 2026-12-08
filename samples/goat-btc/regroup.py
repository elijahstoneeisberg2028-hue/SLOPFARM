"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json', encoding='utf-8'))
P = "You went back|to 2010|and bought Bitcoin|for eight cents.|Then the laptop|got eaten.|By Chewbert.|The whole|laptop.|Your Bitcoin|is now inside|a goat.|So you guard|the goat.|2013.|He eats|a fence.|Bitcoin hits|a thousand.|2017.|Your wedding.|He eats|the cake.|And the groom.|Bitcoin hits|twenty thousand.|You can't sell.|It's in the goat.|You try a|metal detector.|It finds your|car keys.|Also in|the goat.|Today,|the goat is worth|a billion dollars.|He's running|for mayor.|He wins.|His first law:|no time|machines.|So you sneak|back to 2010|to try again.|You bring a|new laptop.".split("|")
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
