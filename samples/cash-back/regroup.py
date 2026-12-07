"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json', encoding='utf-8'))
P = "The store|offered|cash back.|Very fast|cash back.|You land in|the fountain.|Next to|your change.|You ask for|a receipt.|It prints for|six miles.|Then Chewbert|eats the|receipt.|All six miles.|Now the store|thinks he's|the customer.|He asks for|cash back.|Everything.|The register|fires at him.|He doesn't|move.|Goats are|heavy.|It flies|across town.|Into the bank.|The bank|calls it a|deposit.|Real fact:|cash back is|just your|own money,|from your own|account.|So you go back|to the store.|To complain.|And ask for|cash back.|Slower, please.".split('|')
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
