"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json', encoding='utf-8'))
P = "You went back|to 2010|with one dollar.|Chewbert|followed you.|Bitcoin costs|eight cents.|One dollar|buys twelve.|Then Chewbert|eats the dollar.|And your|wallet.|You're stuck|in 2010.|Broke.|Again.|So you get|a job at an|internet café.|On day one,|Chewbert chews|a keyboard.|It types:|buy.|The café's|whole bank|account|becomes Bitcoin.|In his name.|You get fired.|He gets|promoted.|Real fact:|in 2010,|people mined|Bitcoin on|regular|computers.|Like the|café's.|You both go|back to today.|Chewbert is a|billionaire.|You are not.|He lends you|one dollar.|At twenty|percent|interest.|So you go|back to 2010|to try again.|This time,|alone.".split('|')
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
