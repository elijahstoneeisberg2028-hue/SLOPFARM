"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json'))
P = "Your new|credit card|arrives.|Chewbert|eats it.|Now every|chew goes on|your card.|Gum.|Four dollars.|Gum makes|him hungry.|Pizza.|Pizza makes|him thirsty.|A water park.|The water park|needs a|lifeguard.|He hires you.|Lifeguards|need a boat.|Three in the|morning.|Chew.|Chew.|Chew.|A cruise ship.|The bank calls.|Suspicious|activity.|Chewbert|eats the phone.|Then he buys|the bank.|Now you|owe the bank.|The bank|is a goat.|Your bill:|nine billion|dollars.|Interest:|about twenty|percent.|That part's|real.|Chewbert|eats the bill.|Approved.|His bank|feels bad.|It mails you|a new card.|So".split('|')
n = lambda w: re.sub(r"[^a-z0-9']", "", w.lower().replace('’', "'"))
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
json.dump(t, open('timeline.json', 'w'), indent=1)
print(len(pages), 'pages; end', t['end'], '; shortest:', sorted((p['end'] - p['start'], ' '.join(w['text'] for w in p['words'])) for p in pages)[:4])
