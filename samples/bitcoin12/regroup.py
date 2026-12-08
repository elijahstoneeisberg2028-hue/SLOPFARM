"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json', encoding='utf-8'))
P = "2012.|You buy|one Bitcoin.|Chewbert buys|the other|twenty-one million.|He buys|every bank.|Then every|government.|Soon he owns|everything.|And everyone.|You try|to stop him.|He opens|a portal|to every universe.|Then you|find it.|Genius.|The original|Bitcoin block.|Destroy it,|and Chewbert|disappears.|So you do.|The world|resets.|But you|remember|everything.|Then you|see it.|It was|only one copy.|Another you|stumbles out|of a portal.|He has no idea|what's coming.|You give him|one instruction.|Buy one Bitcoin.|Stop Chewbert.|He asks,|when?|You whisper:".split("|")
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
