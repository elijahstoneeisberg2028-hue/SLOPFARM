"""Money Mistakes niche report (12 Dec 2026). Reads the API stats dump (stats-12dec.txt), the trend scout (scout-12dec.txt)
and the Studio "stayed to watch" readings; writes niche-report.html (print it to PDF with Edge, see bottom)."""
import re, json, math, statistics as st, datetime as dt, html, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
NOW = dt.date(2026, 12, 13)  # UTC date of the stats pull

rows = []
for l in open(os.path.join(HERE, 'stats-12dec.txt'), encoding='utf-8'):
    m = re.match(r'(\d\d)-(\d\d) \| (\w) \| +(\d+) \| +(\d*) \| apv(\S+) \| dur(\S+) \| L(\d+) \| C(\d+) \| S(\S+) \| (\S+) \| (.*)', l.rstrip())
    if not m: continue
    mo, d, priv, views, _, apv, dur, L, C, S, vid, title = m.groups()
    year = 2026
    rows.append(dict(date=dt.date(year, int(mo), int(d)), priv=priv, views=int(views), apv=None if apv == '-' else int(apv), dur=None if dur == '-' else int(dur),
                     likes=int(L), comments=int(C), subs=None if S == '-' else int(S), id=vid, title=title.split(' | ')[0]))
chan = json.loads(open(os.path.join(HERE, 'stats-12dec.txt'), encoding='utf-8').readline()[len('CHANNEL '):])

# Studio "stayed to watch" readings (owner's Studio screens, 5-11 Dec; logged in engine/playbook.json and the 10 Dec report)
STAY = {'vDGtpLISqeM': 55, 'l5CDH7CDLb0': 35, 'NqkUJz0g36M': 65.6, '-ongz1GoBZE': 35, 'ONDOCxWND1Y': 65, 'jlvk4Fhq-lw': 59, 'Zgx7ZFxrOHo': 45, '5nt_p3DpQk4': 65,
        'jM3JToBGUvA': 53, 'dLqk27w8HgI': 50, 'J_CetYKN1Q4': 48.6, 'VIf_6Vg2n-g': 55, 'qqcFFM2FGfc': 57, 'cLv2yhRnIRo': 50, 'LLND0Lp_5W4': 60.9, '9L4CtCRnouE': 58.3,
        'nrYVBGfmea0': 60, 'kIA6trsHOjQ': 56, 'lMX3duGPvBY': 15, 'zedfrHceh-4': 44, 'nKPm6apOAok': 67.7, 'MOKSTc_pZlo': 70.3, 'y9O6N3hvjos': 75.2,
        'ug7yTsBEj6o': 68.4, 'DFnxaYIoxz4': 74.1, 'CmJ2HeO8Kls': 49.2, '25NwNdPBBo4': 68.6, 'rA4s0RuPg1U': 61, 'goKoxNdzY9k': 39.2, 'jNqYiCrAHFY': 70.8,
        '7t3_HIBn40Q': 52.5, 'OKMDGrkAwQQ': 65.3, 'HMu6ybaQbkY': 44}

LANES = {
    'Body money ("you get $X every time you...")': 'MOKSTc_pZlo 25NwNdPBBo4 DFnxaYIoxz4 rLClVgiTyrI gFYQSA8IJkM 0b65ytDqrTM ug7yTsBEj6o',
    'Back to 2010 / Bitcoin time travel': 'y9O6N3hvjos NqkUJz0g36M ZACb7FJb_DY OKQeAvug6d8 OKMDGrkAwQQ jleyI1qif6s jNqYiCrAHFY rA4s0RuPg1U goKoxNdzY9k',
    'Timed challenge / would-you': 'kIA6trsHOjQ -ongz1GoBZE zedfrHceh-4',
    'City money schemes': 'nKPm6apOAok nPgh6n9GTQQ NsqFV4VYMdE UBFoCu4vZwk',
    'Literal phrases / questions': 'VQ1yyRcsbm8 nrYVBGfmea0 lMX3duGPvBY qqcFFM2FGfc 7t3_HIBn40Q cLv2yhRnIRo',
    '"You sold your X"': 'CmJ2HeO8Kls OBZURCvzSsM OOqJ4OOZBqQ',
    'Chewbert chaos / other early ideas': 'LLND0Lp_5W4 9L4CtCRnouE HMu6ybaQbkY 4Z7pHryLMqk PSPHg136IhY ZIlV9dHXJSQ I2KO7dRrogA VIf_6Vg2n-g ONDOCxWND1Y dLqk27w8HgI Zgx7ZFxrOHo 5nt_p3DpQk4 jlvk4Fhq-lw l5CDH7CDLb0 J_CetYKN1Q4 jM3JToBGUvA vDGtpLISqeM',
}
lane_of = {i: k for k, v in LANES.items() for i in v.split()}
DOC = 'boNVbsAvTJ4 wiyZ2gLvn00 vINgWacRFh8 t9w4UOU1hQw WRufcpKi3EI 3LvEr65isAM SFwgR48Mglw TyyMiX6CcS4 FtVrvtFFnOE wIjeA2eKmZY AUeEefLhluY ZhND9qucXgw E7OpZ1AqrnE QS8AvLIVVak uk0K-JYE114'.split()
mm = [r for r in rows if r['id'] in lane_of and r['views'] >= 10]
doc = [r for r in rows if r['id'] in DOC]
for r in mm:
    r['lane'] = lane_of[r['id']]
    r['age'] = (NOW - r['date']).days
    r['stay'] = STAY.get(r['id'])
    r['new'] = r['age'] <= 1
judged = [r for r in mm if not r['new']]

def spearman(xs, ys):
    def rank(v):
        o = sorted(range(len(v)), key=lambda i: v[i]); rk = [0] * len(v)
        for p, i in enumerate(o): rk[i] = p
        return rk
    a, b = rank(xs), rank(ys); n = len(xs)
    ma, mb = sum(a) / n, sum(b) / n
    num = sum((x - ma) * (y - mb) for x, y in zip(a, b)); den = math.sqrt(sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b))
    return num / den if den else 0

s_rows = [r for r in judged if r['stay'] is not None]
corr = [
    ('"Stayed to watch" %', spearman([r['stay'] for r in s_rows], [r['views'] for r in s_rows]), len(s_rows)),
    ('Average % viewed', spearman([r['apv'] for r in judged if r['apv']], [r['views'] for r in judged if r['apv']]), sum(1 for r in judged if r['apv'])),
    ('Likes per 1,000 views', spearman([r['likes'] / r['views'] for r in judged], [r['views'] for r in judged]), len(judged)),
    ('Length in seconds', spearman([r['dur'] for r in judged if r['dur']], [r['views'] for r in judged if r['dur']]), sum(1 for r in judged if r['dur'])),
]

lanes = []
for k in LANES:
    vs = [r for r in judged if r['lane'] == k]
    if not vs: continue
    ss = [r['stay'] for r in vs if r['stay'] is not None]
    tv = sum(r['views'] for r in vs)
    lanes.append(dict(name=k, n=len(vs), med=st.median([r['views'] for r in vs]), total=tv, best=max(vs, key=lambda r: r['views']), stay=st.mean(ss) if ss else None, ns=len(ss),
                      apv=st.mean([r['apv'] for r in vs if r['apv']]), likes=1000 * sum(r['likes'] for r in vs) / tv, subs=1000 * sum(r['subs'] or 0 for r in vs) / tv))
lanes.sort(key=lambda x: -x['med'])

# stayed buckets
def bucket(lo, hi):
    xs = [r['views'] for r in s_rows if lo <= r['stay'] < hi]
    return (st.median(xs), len(xs)) if xs else (0, 0)
B = [('65% or more', *bucket(65, 101)), ('58-65%', *bucket(58, 65)), ('50-58%', *bucket(50, 58)), ('under 50%', *bucket(0, 50))]

# trend scout
scout = []
for l in open(os.path.join(HERE, 'scout-12dec.txt'), encoding='utf-8'):
    m = re.match(r'\| ([\d,]+) \| ([\d,]+) \| (\d+) \| (.*) \|$', l.strip())
    if m: scout.append(dict(vph=int(m.group(1).replace(',', '')), views=int(m.group(2).replace(',', '')), secs=int(m.group(3)), title=m.group(4)))

# ---------- charts (SVG)
GOLD, RED, GRN, BLU, INK, MUTE, GRID = '#F5C518', '#FF5A6A', '#3DDC84', '#6FA8FF', '#E9ECF5', '#8B93AD', '#262c45'
def fk(v): return f'{v/1000:.1f}K' if v >= 1000 else f'{int(v)}'
def esc(s): return html.escape(s)

def svg_lanes():
    W, rowh, L = 1000, 46, 330
    H = rowh * len(lanes) + 20; mx = max(x['med'] for x in lanes)
    o = [f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial">']
    for i, x in enumerate(lanes):
        y = 8 + i * rowh; w = (W - L - 230) * x['med'] / mx
        c = GOLD if i == 0 else BLU
        o.append(f'<text x="{L-12}" y="{y+21}" fill="{INK}" font-size="15" text-anchor="end">{esc(x["name"])}</text><rect x="{L}" y="{y}" width="{max(w,2):.1f}" height="30" rx="4" fill="{c}"/>'
                 f'<text x="{L+w+10:.1f}" y="{y+20}" fill="{INK}" font-size="14">median {fk(x["med"])} · {x["n"]} Shorts · best {fk(x["best"]["views"])}</text>')
    return ''.join(o) + '</svg>'

def svg_scatter():
    W, H, L, R, T, Bm = 1000, 470, 70, 20, 20, 60
    lo, hi = math.log10(80), math.log10(40000)
    X = lambda s: L + (s - 30) / (80 - 30) * (W - L - R)
    Y = lambda v: T + (1 - (math.log10(max(v, 80)) - lo) / (hi - lo)) * (H - T - Bm)
    o = [f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial">']
    for v in (100, 300, 1000, 3000, 10000, 30000):
        o.append(f'<line x1="{L}" x2="{W-R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{GRID}"/><text x="{L-8}" y="{Y(v)+4:.1f}" fill="{MUTE}" font-size="13" text-anchor="end">{fk(v)}</text>')
    for s in range(30, 81, 10):
        o.append(f'<line x1="{X(s):.1f}" x2="{X(s):.1f}" y1="{T}" y2="{H-Bm}" stroke="{GRID}"/><text x="{X(s):.1f}" y="{H-Bm+20}" fill="{MUTE}" font-size="13" text-anchor="middle">{s}%</text>')
    o.append(f'<rect x="{X(65):.1f}" y="{T}" width="{X(80)-X(65):.1f}" height="{H-T-Bm}" fill="{GRN}" fill-opacity=".07"/><text x="{X(72.5):.1f}" y="{T+18}" fill="{GRN}" font-size="13" text-anchor="middle">the "65%+ club"</text>')
    for r in s_rows:
        if r['stay'] < 30: continue
        body = r['lane'].startswith('Body')
        c = GOLD if body else (BLU if r['lane'].startswith('Back') else MUTE)
        o.append(f'<circle cx="{X(r["stay"]):.1f}" cy="{Y(r["views"]):.1f}" r="8" fill="{c}" fill-opacity=".9"/>')
        if r['views'] > 5000 or r['stay'] < 45:
            o.append(f'<text x="{X(r["stay"])+11:.1f}" y="{Y(r["views"])+4:.1f}" fill="{INK}" font-size="12">{esc(r["title"][:30])}</text>')
    o.append(f'<text x="{(L+W-R)/2}" y="{H-12}" fill="{MUTE}" font-size="13" text-anchor="middle">"stayed to watch" % in Studio (across) vs views (up, log scale). Gold = body money, blue = back to 2010, grey = other</text>')
    return ''.join(o) + '</svg>'

def svg_buckets():
    W, H, L = 1000, 230, 150
    mx = max(b[1] for b in B)
    o = [f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial">']
    for i, (lab, med, n) in enumerate(B):
        y = 10 + i * 52; w = (W - L - 230) * med / mx
        o.append(f'<text x="{L-12}" y="{y+22}" fill="{INK}" font-size="15" text-anchor="end">{lab}</text><rect x="{L}" y="{y}" width="{max(w,2):.1f}" height="32" rx="4" fill="{[GRN,GOLD,BLU,RED][i]}"/>'
                 f'<text x="{L+w+10:.1f}" y="{y+22}" fill="{INK}" font-size="14">median {fk(med)} views ({n} Shorts)</text>')
    return ''.join(o) + '</svg>'

def svg_top():
    top = sorted(judged, key=lambda r: -r['views'])[:10]
    W, rowh, L = 1000, 40, 430; mx = top[0]['views']
    o = [f'<svg viewBox="0 0 {W} {rowh*len(top)+10}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial">']
    for i, r in enumerate(top):
        y = 5 + i * rowh; w = (W - L - 120) * r['views'] / mx
        c = GOLD if r['lane'].startswith('Body') else (BLU if r['lane'].startswith('Back') else MUTE)
        o.append(f'<text x="{L-12}" y="{y+20}" fill="{INK}" font-size="14" text-anchor="end">{esc(r["title"][:44])}</text><rect x="{L}" y="{y}" width="{w:.1f}" height="27" rx="4" fill="{c}"/><text x="{L+w+8:.1f}" y="{y+19}" fill="{INK}" font-size="13">{r["views"]:,}</text>')
    return ''.join(o) + '</svg>'

# ---------- HTML
mm_views = sum(r['views'] for r in mm); doc_views = sum(r['views'] for r in doc)
body = next(x for x in lanes if x['name'].startswith('Body'))
t2010 = next(x for x in lanes if x['name'].startswith('Back'))
rest_med = st.median([r['views'] for r in judged if not (r['lane'].startswith('Body') or r['lane'].startswith('Back'))])
def pct(v): return f'{v:.0f}%' if v else '–'
lane_rows = ''.join(f"<tr><td><b>{esc(x['name'])}</b></td><td class='r'>{x['n']}</td><td class='r'>{fk(x['med'])}</td><td class='r'>{fk(x['total'])}</td><td class='r'>{pct(x['stay'])}</td><td class='r'>{x['apv']:.0f}%</td><td class='r'>{x['likes']:.1f}</td><td class='r'>{x['subs']:.2f}</td></tr>" for x in lanes)
corr_rows = ''.join(f"<tr><td>{a}</td><td class='r'>{b:+.2f}</td><td class='r'>{n}</td><td>{'strong link' if abs(b) >= .5 else 'some link' if abs(b) >= .3 else 'little or no link'}</td></tr>" for a, b, n in corr)
scout_rows = ''.join(f"<tr><td>{esc(s['title'][:80])}</td><td class='r'>{s['views']:,}</td><td class='r'>{s['secs']} s</td></tr>" for s in scout[:14])
all_rows = ''
for r in sorted(mm, key=lambda r: -r['views']):
    st_ = {'u': 'unlisted', 'p': 'public'}.get(r['priv'], r['priv'])
    all_rows += (f"<tr><td class='d'>{r['date'].strftime('%d %b')}</td><td><b>{esc(r['title'])}</b><br><span class='pm'>{esc(r['lane'])}{' · too new to judge' if r['new'] else ''}</span></td>"
                 f"<td class='r'>{r['views']:,}</td><td class='r'>{(str(r['stay'])+'%') if r['stay'] else '–'}</td><td class='r'>{(str(r['apv'])+'%') if r['apv'] else '–'}</td><td class='r'>{r['likes']}</td><td class='r'>{r['subs'] if r['subs'] is not None else '–'}</td><td class='pm st-{st_}'>{st_}</td></tr>")

CSS = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read().split('<style>')[1].split('</style>')[0]
CSS += ".page{height:auto;min-height:296mm} td.r{width:auto} .k{color:#F5C518;font-weight:700} .callout{border-left:4px solid #F5C518;padding:3mm 5mm;background:#171d36;margin:4mm 0;border-radius:0 3mm 3mm 0} h3{font-size:13pt;margin:4mm 0 2mm;color:#F5C518} p{margin:0 0 3mm} .two ul.l li{margin-bottom:1.2mm}"
tpl = open(os.path.join(HERE, 'niche_template.html'), encoding='utf-8').read()
vals = {
    'CSS': CSS, 'CHVIEWS': f"{int(chan['viewCount']):,}", 'SUBS': chan['subscriberCount'], 'MMVIEWS': f'{mm_views:,}', 'NMM': str(len(mm)), 'DOCVIEWS': f'{doc_views:,}', 'NDOC': str(len(doc)),
    'BODYMED': fk(body['med']), 'BODYN': str(body['n']), 'T2010MED': fk(t2010['med']), 'RESTMED': fk(rest_med), 'BODYSTAY': f"{body['stay']:.0f}", 'T2010STAY': f"{t2010['stay']:.0f}",
    'BODYSUBS': f"{body['subs']:.2f}", 'RSTAY': f"{corr[0][1]:+.2f}", 'LANES': svg_lanes(), 'SCATTER': svg_scatter(), 'BUCKETS': svg_buckets(), 'TOP': svg_top(),
    'LANEROWS': lane_rows, 'CORRROWS': corr_rows, 'SCOUTROWS': scout_rows, 'ALLROWS': all_rows, 'B65': fk(B[0][1]), 'B50': fk(B[3][1]),
    'TOPVIEW': f"{max(r['views'] for r in mm):,}",
}
out = tpl
for k, v in vals.items(): out = out.replace('{{' + k + '}}', v)
left = re.findall(r'\{\{[A-Z0-9]+\}\}', out)
if left: sys.exit(f'unfilled: {left}')
open(os.path.join(HERE, 'niche-report.html'), 'w', encoding='utf-8').write(out)
print(json.dumps({'lanes': [(x['name'][:24], x['n'], x['med'], round(x['stay'] or 0, 1), round(x['apv']), round(x['likes'], 1), round(x['subs'], 2)) for x in lanes], 'corr': [(a, round(b, 2), n) for a, b, n in corr], 'B': B, 'mm': mm_views, 'doc': doc_views, 'nmm': len(mm)}, indent=0))
# PDF: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf=<out.pdf> file:///<niche-report.html>
