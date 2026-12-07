"""Regroup timeline.raw.json caption pages by a phrase list -> timeline.json (each page shows until the next starts)."""
import json, re
t = json.load(open('timeline.raw.json'))
P = "Your Bitcoin|password|is tattooed|on a goat.|He won't|hold still.|You start|typing.|He turns.|It says:|wrong side.|He jumps on|the counter.|Then the roof.|You take|a photo.|Chewbert|eats the phone.|You hire a|goat catcher.|The goat|catches him.|The tattoo|shop copies|the design.|Goats line up.|Now every|goat in town|has your|password.|Three hundred|goats log in.|They buy hay.|Real fact:|millions of|Bitcoins are|probably|lost forever.|Yours became|hay.|Who sold them|the hay?|Chewbert.|He gives it|back.|You make a|new password.|This time,|Chewbert|holds still.|For the tattoo.".split('|')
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
