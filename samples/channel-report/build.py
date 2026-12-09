import json, math, re, datetime as dt, statistics as st
SP="C:/Users/Elijah/AppData/Local/Temp/claude/9e3f2c6c5f0c9c21/850b21c8-361d-426d-8ee0-c336eb92020e/scratchpad/pdf-videos.json"
D=json.load(open(SP)); V=D['videos']
def P(s): return dt.datetime.fromisoformat(s.replace('Z','+00:00'))
def dur(s):
    m=re.match(r'PT(?:(\d+)M)?(?:(\d+)S)?',s); return int(m.group(1) or 0)*60+int(m.group(2) or 0)
for v in V: v['t']=P(v['pub']); v['sec']=dur(v['dur'])
START=dt.datetime(2026,12,1,tzinfo=dt.timezone.utc)
mm=sorted([v for v in V if v['t']>=dt.datetime(2026,12,4,20,tzinfo=dt.timezone.utc)],key=lambda v:v['t'])
it=sorted([v for v in V if dt.datetime(2026,12,1,tzinfo=dt.timezone.utc)<=v['t']<dt.datetime(2026,12,4,20,tzinfo=dt.timezone.utc)],key=lambda v:v['t'])
dups={'S6IcgDGeJZ0','DQ9vA8OAVhU'}
mm=[v for v in mm if v['id'] not in dups]
for i,v in enumerate(mm,1): v['n']=i
STAY={'vDGtpLISqeM':55,'l5CDH7CDLb0':35,'NqkUJz0g36M':65.6,'-ongz1GoBZE':35,'ONDOCxWND1Y':65,'jlvk4Fhq-lw':59,'Zgx7ZFxrOHo':45,'5nt_p3DpQk4':65,'jM3JToBGUvA':53,'dLqk27w8HgI':50,'J_CetYKN1Q4':48.6,'VIf_6Vg2n-g':55,'qqcFFM2FGfc':57,'cLv2yhRnIRo':50,'LLND0Lp_5W4':60.9,'9L4CtCRnouE':58.3,'nrYVBGfmea0':60,'kIA6trsHOjQ':56,'lMX3duGPvBY':15,'zedfrHceh-4':44,'nKPm6apOAok':67.7,'MOKSTc_pZlo':70.3,'y9O6N3hvjos':75.2}
LANE={}
for i in 'NqkUJz0g36M OKQeAvug6d8 ZACb7FJb_DY y9O6N3hvjos OKMDGrkAwQQ TYbjj_ydGB4 jleyI1qif6s'.split(): LANE[i]='Time-travel / 2010'
for i in 'nKPm6apOAok UBFoCu4vZwk NsqFV4VYMdE nPgh6n9GTQQ'.split(): LANE[i]='City schemes'
for i in 'MOKSTc_pZlo OBZURCvzSsM'.split(): LANE[i]='Body money'
for i in 'VQ1yyRcsbm8 nrYVBGfmea0 MuhnDgroE1E lMX3duGPvBY 7t3_HIBn40Q'.split(): LANE[i]='Literal phrase / question'
for i in 'LLND0Lp_5W4 9L4CtCRnouE cLv2yhRnIRo HMu6ybaQbkY 4Z7pHryLMqk'.split(): LANE[i]='Chewbert chaos'
for v in mm: v['lane']=LANE.get(v['id'],'Early concepts')
PREM={
'vDGtpLISqeM':"You win $1M, quit by text, then a crypto 'expert' with a Lambo and zero qualifications talks you into Bitcoin.",
'l5CDH7CDLb0':"You give an AI in sunglasses your entire savings; day one it's up 27%, then it isn't.",
'NqkUJz0g36M':"You time-travel to buy 8-cent Bitcoin, check your pockets: you were broke in the future too (washing-machine time machine).",
'-ongz1GoBZE':"$1M now, or a penny doubled every day for a month? You take the million; your friend takes the penny.",
'ONDOCxWND1Y':"You borrow a billion from a bank to buy the bank, fire the loan officer, and now owe yourself.",
'jlvk4Fhq-lw':"A mansion on a credit card, paid by card two, paid by card three... the wallet grows into a warehouse.",
'Zgx7ZFxrOHo':"You time-travel past 50 million birthdays; Grandma's cards queue around the planet twice.",
'5nt_p3DpQk4':"Your $4B Bitcoin password is on a banana. A monkey eats it. You buy the monkey, then a monkey translator.",
'jM3JToBGUvA':"Your friend charges you $100 for being broke, then for the bill, the envelope, every blink.",
'dLqk27w8HgI':"Autocorrect turns 'yes' into 'yacht', 'no' into 'now', 'cancel' into 'camel'.",
'J_CetYKN1Q4':"Santa under oath: he told his date how the sleigh flies; she works for the Easter Bunny.",
'VIf_6Vg2n-g':"You borrow a billion from Future You. He turns up at 50, broke and furious, and borrows from his future self.",
'qqcFFM2FGfc':"Buy low, sell high, literally: sandwich on a roof, then a mountain, a plane wing, space, the moon.",
'OOqJ4OOZBqQ':"You sell next Tuesday for $1M. Earth skips it; the trash piles to the moon; the moon sues.",
'ZIlV9dHXJSQ':"One dollar in a vending machine gives you a vending machine. Chewbert's chew means yes; they fill the street.",
'PSPHg136IhY':"Your dollar gets a job at your office, is promoted in three days and becomes your boss.",
'cLv2yhRnIRo':"Should you split the bill? Chewbert had the menu. Then the table. Your half: two legs.",
'LLND0Lp_5W4':"Chewbert eats your new credit card, so every chew goes on it: gum, pizza, a water park.",
'9L4CtCRnouE':"Your Bitcoin password is tattooed on Chewbert. He won't hold still. Soon every goat in town has it.",
'OKQeAvug6d8':"You go back to 2010 with $1; Chewbert eats it, buys Bitcoin in his name and becomes your boss.",
'I2KO7dRrogA':"Cash back, very fast: a register blast launches you into the fountain; a 6-mile receipt; Chewbert orders EVERYTHING.",
'4Z7pHryLMqk':"Your piggy bank goes into labor; the babies are coins, then pigs, all named Kevin.",
'ZACb7FJb_DY':"You buy 8-cent Bitcoin in 2010, then Chewbert eats the laptop. You guard the goat for 16 years.",
'HMu6ybaQbkY':"Your ATM gives you $1B, then asks for a tip, walks home on tiny legs and moves in. It's Chewbert.",
'VQ1yyRcsbm8':"Your phone cost an arm and a leg, literally; Chewbert the cashier wants the other arm for the case.",
'y9O6N3hvjos':"You time-travel to buy Bitcoin but tap to pay in 2010: no bank, future cash looks fake, you go to jail.",
'nrYVBGfmea0':"Money burns a hole in your pocket, literally; the hole eats pants and shoes; the tailor is Chewbert.",
'kIA6trsHOjQ':"30 seconds to spend $10M, on a visible countdown; everything costs $1 except the goat.",
'MuhnDgroE1E':"Your assets are liquid: your house, car and watch melt into gold puddles. (Flopped.)",
'4zhI6D87A3U':"Your money ran away; it wears sneakers. A kinetic chase in the owner's cloned voice. (Flopped.)",
'lMX3duGPvBY':"Your portfolio needs a haircut: the goat barber cuts 90% off your hair, then your stocks. (Worst: 15% stayed.)",
'jleyI1qif6s':"You buy one Bitcoin in 2012; Chewbert buys the other 21 million, then every bank, government, universe.",
'zedfrHceh-4':"An ATM doubles your money; Chewbert buys 10,000 of them; a sandwich costs $12M; one red button resets all.",
'nKPm6apOAok':"You buy a speed bump to charge a toll: cars launch into orbit, 40-mile jam, hot-dog stand, sinkhole.",
'OBZURCvzSsM':"You sell your gravity for $50,000 and tape bowling balls to your feet; the repo agent arrives.",
'MOKSTc_pZlo':"You get $50k each time your heart skips a beat: horror movies all day, then Chewbert the insurance agent.",
'UBFoCu4vZwk':"A toll revolving door at a marathon start: 25 cents a runner, spun so fast it powers the city.",
'NsqFV4VYMdE':"$10 to catapult commuters over traffic; the boss lands on the roof, then a whole bus.",
'nPgh6n9GTQQ':"You buy a red light that never turns green: 40 miles of cars, hot dogs at $100, a proposal in lane two.",
'OKMDGrkAwQQ':"2016, $10,000: you click the wrong coin, Brick Coin, and a thank-you gift of a ton of bricks.",
'TYbjj_ydGB4':"You bury Bitcoin in your 2010 backyard; in 2026 the yard is a mall and the USB stick is under the food court.",
'7t3_HIBn40Q':"Why do prices end in 99? Chewbert ate the tag, the shelf, then the store; the stores cut a deal: one cent per price.",
}
def hrs_age(v): return (dt.datetime(2026,12,9,0,tzinfo=dt.timezone.utc)-v['t']).total_seconds()/3600
# spearman
def rank(a):
    s=sorted(range(len(a)),key=lambda i:a[i]); r=[0]*len(a); i=0
    while i<len(a):
        j=i
        while j+1<len(a) and a[s[j+1]]==a[s[i]]: j+=1
        for k in range(i,j+1): r[s[k]]=(i+j)/2+1
        i=j+1
    return r
def sp(x,y):
    rx,ry=rank(x),rank(y); mx,my=st.mean(rx),st.mean(ry)
    n=sum((a-mx)*(b-my) for a,b in zip(rx,ry)); d=math.sqrt(sum((a-mx)**2 for a in rx)*sum((b-my)**2 for b in ry)); return n/d if d else 0
pub=[v for v in mm if v['priv']!='private' and hrs_age(v)>=12]
# stats
sv=[v for v in mm if v['id'] in STAY]
corr=[]
corr.append(('Stayed to watch %',sp([STAY[v['id']] for v in sv],[v['views'] for v in sv]),len(sv)))
corr.append(('Video length (s)',sp([v['sec'] for v in pub],[v['views'] for v in pub]),len(pub)))
corr.append(('Like rate',sp([v['likes']/max(1,v['views']) for v in pub],[v['views'] for v in pub]),len(pub)))
corr.append(('Posting hour (PST)',sp([(v['t'].hour-8)%24 for v in pub],[v['views'] for v in pub]),len(pub)))
prev=[]; 
for i,v in enumerate(mm):
    prev.append((v['t']-mm[i-1]['t']).total_seconds()/3600 if i else 24)
pm={v['id']:prev[i] for i,v in enumerate(mm)}
corr.append(('Hours since previous post',sp([pm[v['id']] for v in pub],[v['views'] for v in pub]),len(pub)))
corr.append(('Title length',sp([len(v['title']) for v in pub],[v['views'] for v in pub]),len(pub)))
corr.append(("Title opens 'You'",sp([1 if v['title'].startswith('You') else 0 for v in pub],[v['views'] for v in pub]),len(pub)))
corr.append(('Hours live (age)',sp([hrs_age(v) for v in pub],[v['views'] for v in pub]),len(pub)))
corr.append(('Comments',sp([v['cmts'] for v in pub],[v['views'] for v in pub]),len(pub)))
print(corr)
# ---------- SVG helpers
GOLD='#F5C518'; BG='#0E1220'; INK='#E9ECF5'; MUTE='#8B93AD'; GRN='#3DDC84'; RED='#FF5A6A'; BLU='#4DA3FF'; PUR='#B084FF'
def fmtk(n): return f"{n/1000:.1f}K" if n>=1000 else str(int(n))
def svg_views():
    W,H=1000,420; L,R,T,B=60,20,30,70
    mx=max(v['views'] for v in mm); lg=lambda x: math.log10(max(x,10))
    top=math.ceil(lg(mx)); lo=1
    bw=(W-L-R)/len(mm)
    o=[f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    for e in range(lo,top+1):
        y=T+(H-T-B)*(1-(e-lo)/(top-lo)); o.append(f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" stroke="#262c45"/><text x="{L-8}" y="{y+4:.1f}" fill="{MUTE}" font-size="12" text-anchor="end">{fmtk(10**e)}</text>')
    for i,v in enumerate(mm):
        h=(H-T-B)*(lg(v['views'])-lo)/(top-lo); x=L+i*bw+2; y=H-B-h
        c=GOLD if v['views']>=10000 else (GRN if v['priv']=='public' else MUTE)
        if v['priv']=='private': c='#5a617d'
        o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{bw-4:.1f}" height="{h:.1f}" rx="2" fill="{c}"/>')
        if i%3==0 or v['views']>=10000: o.append(f'<text x="{x+bw/2-2:.1f}" y="{H-B+16}" fill="{MUTE}" font-size="10" text-anchor="middle">{v["n"]}</text>')
    o.append(f'<text x="{W/2}" y="{H-14}" fill="{MUTE}" font-size="12" text-anchor="middle">episode number (log scale views) · gold = 10K+, green = public, grey = private/unlisted</text></svg>')
    return ''.join(o)
def svg_scatter():
    W,H=640,330; L,R,T,B=60,20,20,50
    pts=[(STAY[v['id']],v['views'],v['n']) for v in sv]
    lg=lambda x: math.log10(max(x,100)); lo,top=2,5
    X=lambda s: L+(W-L-R)*(s-10)/(80-10); Y=lambda n: T+(H-T-B)*(1-(lg(n)-lo)/(top-lo))
    o=[f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    for e in range(lo,top+1): y=Y(10**e); o.append(f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" stroke="#262c45"/><text x="{L-8}" y="{y+4:.1f}" fill="{MUTE}" font-size="12" text-anchor="end">{fmtk(10**e)}</text>')
    for s in range(10,81,10): o.append(f'<text x="{X(s):.1f}" y="{H-B+18}" fill="{MUTE}" font-size="12" text-anchor="middle">{s}%</text>')
    o.append(f'<line x1="{X(58):.1f}" x2="{X(58):.1f}" y1="{T}" y2="{H-B}" stroke="{GOLD}" stroke-dasharray="5 4"/><text x="{X(58)+6:.1f}" y="{T+12}" fill="{GOLD}" font-size="11">58% keeper line</text>')
    xs=[p[0] for p in pts]; ys=[math.log10(max(p[1],100)) for p in pts]; mxx,myy=st.mean(xs),st.mean(ys)
    b=sum((x-mxx)*(y-myy) for x,y in zip(xs,ys))/sum((x-mxx)**2 for x in xs); a=myy-b*mxx
    o.append(f'<line x1="{X(15):.1f}" y1="{Y(10**(a+b*15)):.1f}" x2="{X(78):.1f}" y2="{Y(10**(a+b*78)):.1f}" stroke="{BLU}" stroke-width="2" stroke-dasharray="2 3"/>')
    for s,n,k in pts:
        o.append(f'<circle cx="{X(s):.1f}" cy="{Y(n):.1f}" r="7" fill="{GOLD if s>=58 else RED}" fill-opacity=".85"/><text x="{X(s)+9:.1f}" y="{Y(n)+4:.1f}" fill="{INK}" font-size="10">#{k}</text>')
    o.append(f'<text x="{(W+L)/2}" y="{H-12}" fill="{MUTE}" font-size="12" text-anchor="middle">stayed to watch % (Studio)  →  views (log)</text></svg>')
    return ''.join(o)
def svg_corr():
    W,H=640,40*len(corr)+40; L=210
    o=[f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    cx=L+(W-L-20)/2; sc=(W-L-40)/2
    o.append(f'<line x1="{cx}" x2="{cx}" y1="10" y2="{H-20}" stroke="#3a4268"/>')
    for i,(n,r,k) in enumerate(sorted(corr,key=lambda c:-abs(c[1]))):
        y=20+i*40; w=abs(r)*sc; c=GRN if r>0.3 else (RED if r<-0.3 else MUTE)
        x=cx if r>=0 else cx-w
        o.append(f'<text x="{L-10}" y="{y+16}" fill="{INK}" font-size="13" text-anchor="end">{n}</text><rect x="{x:.1f}" y="{y}" width="{w:.1f}" height="24" rx="3" fill="{c}"/><text x="{(cx+w+8) if r>=0 else (cx-w-8):.1f}" y="{y+17}" fill="{INK}" font-size="12" text-anchor="{"start" if r>=0 else "end"}">{r:+.2f}  (n={k})</text>')
    o.append(f'<text x="{cx}" y="{H-4}" fill="{MUTE}" font-size="11" text-anchor="middle">Spearman correlation with views (−1 … +1)</text></svg>')
    return ''.join(o)
def svg_stay_time():
    W,H=1000,330; L,R,T,B=50,20,20,50
    pts=[(v['n'],STAY[v['id']],v) for v in mm if v['id'] in STAY]
    X=lambda n: L+(W-L-R)*(n-1)/(len(mm)-1); Y=lambda s: T+(H-T-B)*(1-(s-0)/80)
    o=[f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    for s in range(0,81,20): o.append(f'<line x1="{L}" x2="{W-R}" y1="{Y(s):.1f}" y2="{Y(s):.1f}" stroke="#262c45"/><text x="{L-8}" y="{Y(s)+4:.1f}" fill="{MUTE}" font-size="12" text-anchor="end">{s}%</text>')
    o.append(f'<line x1="{L}" x2="{W-R}" y1="{Y(58):.1f}" y2="{Y(58):.1f}" stroke="{GOLD}" stroke-dasharray="5 4"/><text x="{W-R}" y="{Y(58)-5:.1f}" fill="{GOLD}" font-size="11" text-anchor="end">58% keeper line</text>')
    d=' '.join(f'{"M" if i==0 else "L"}{X(n):.1f},{Y(s):.1f}' for i,(n,s,v) in enumerate(pts))
    o.append(f'<path d="{d}" fill="none" stroke="#4a527a" stroke-width="2"/>')
    for n,s,v in pts: o.append(f'<circle cx="{X(n):.1f}" cy="{Y(s):.1f}" r="6" fill="{GOLD if s>=58 else RED}"/>')
    # rolling average
    o.append(f'<text x="{W/2}" y="{H-12}" fill="{MUTE}" font-size="12" text-anchor="middle">episode number (only episodes with a Studio reading)</text></svg>')
    return ''.join(o)
def svg_growth():
    W,H=1000,330; L,R,T,B=60,20,20,50
    days=[dt.date(2026,12,d) for d in range(4,10)]
    cum=[]; tot=0
    for d in days:
        tot+=sum(v['views'] for v in mm if v['t'].date()==d); cum.append(tot)
    cnt=[sum(1 for v in mm if v['t'].date()==d) for d in days]
    mxv=max(cum)*1.1
    bw=(W-L-R)/len(days)
    o=[f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    for k in range(0,5):
        val=mxv*k/4; y=T+(H-T-B)*(1-k/4); o.append(f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" stroke="#262c45"/><text x="{L-8}" y="{y+4:.1f}" fill="{MUTE}" font-size="12" text-anchor="end">{fmtk(val)}</text>')
    pts=[]
    for i,(d,c,n) in enumerate(zip(days,cum,cnt)):
        x=L+i*bw+bw/2; y=T+(H-T-B)*(1-c/mxv); pts.append((x,y))
        h=n*8
        o.append(f'<rect x="{x-18:.1f}" y="{H-B-h}" width="36" height="{h}" fill="{BLU}" fill-opacity=".55" rx="2"/><text x="{x:.1f}" y="{H-B-h-5}" fill="{BLU}" font-size="11" text-anchor="middle">{n} posts</text><text x="{x:.1f}" y="{H-B+18}" fill="{MUTE}" font-size="12" text-anchor="middle">{d.strftime("%d %b")}</text>')
    o.append('<path d="'+' '.join(f'{"M" if i==0 else "L"}{x:.1f},{y:.1f}' for i,(x,y) in enumerate(pts))+f'" fill="none" stroke="{GOLD}" stroke-width="3"/>')
    for (x,y),c in zip(pts,cum): o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{GOLD}"/><text x="{x:.1f}" y="{y-10:.1f}" fill="{GOLD}" font-size="12" text-anchor="middle">{fmtk(c)}</text>')
    o.append(f'<text x="{W/2}" y="{H-10}" fill="{MUTE}" font-size="12" text-anchor="middle">cumulative views (gold line) and posts per day (blue bars), by UTC publish date</text></svg>')
    return ''.join(o), cum, cnt
def svg_lanes():
    lanes={}
    for v in mm:
        if v['priv']=='private' and v['views']<10: continue
        lanes.setdefault(v['lane'],[]).append(v)
    rows=sorted(((k,st.median([x['views'] for x in vs]),len(vs),max(x['views'] for x in vs)) for k,vs in lanes.items()),key=lambda r:-r[1])
    W,H=640,52*len(rows)+30; L=180; mxv=max(r[1] for r in rows)
    o=[f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    for i,(k,m,n,mx) in enumerate(rows):
        y=10+i*52; w=(W-L-110)*m/mxv
        o.append(f'<text x="{L-10}" y="{y+22}" fill="{INK}" font-size="13" text-anchor="end">{k}</text><rect x="{L}" y="{y}" width="{w:.1f}" height="30" rx="3" fill="{GOLD}"/><text x="{L+w+8:.1f}" y="{y+20}" fill="{INK}" font-size="12">median {fmtk(m)} · {n} eps · best {fmtk(mx)}</text>')
    o.append('</svg>'); return ''.join(o), rows
g_svg,cum,cnt=svg_growth(); l_svg,lrows=svg_lanes()
print(lrows)
# ---------- HTML
tot_views=sum(v['views'] for v in mm); it_views=sum(v['views'] for v in it)
top=sorted(mm,key=lambda v:-v['views'])[:7]
def ts(v): return v['t'].astimezone(dt.timezone(dt.timedelta(hours=-8))).strftime('%d %b')
def url(v): return f"https://youtu.be/{v['id']}"
best_rows=''
for i,v in enumerate(top,1):
    s=STAY.get(v['id']); best_rows+=f"<div class='best'><div class='rk'>{i}</div><div class='bt'><b>#{v['n']} {v['title'].split(' | ')[0]}</b><span>{PREM.get(v['id'],'')}</span></div><div class='bn'>{v['views']:,}<small>views{(' · '+str(s)+'% stayed') if s else ''}</small></div></div>"
prem=''
for v in mm:
    s=STAY.get(v['id']); stt={'public':'public','private':'private','unlisted':'unlisted'}[v['priv']]
    prem+=f"<tr><td class='n'>{v['n']}</td><td class='d'>{ts(v)}</td><td><b>{v['title'].split(' | ')[0]}</b><br><span class='pm'>{PREM.get(v['id'],'')}</span></td><td class='r'>{v['views']:,}<br><span class='pm'>{(str(s)+'% stayed') if s else ''}</span></td><td class='l'>{v['lane']}<br><span class='pm st-{stt}'>{stt}</span></td></tr>"
itrows=''.join(f"<tr><td class='d'>{ts(v)}</td><td>{v['title']}</td><td class='r'>{v['views']:,}</td><td class='r'>{(str(round(v['avgPct']))+'%') if v['avgPct'] else '–'}</td></tr>" for v in it)
r_stay=corr[0][1]
days_live=(dt.datetime(2026,12,9,tzinfo=dt.timezone.utc)-dt.datetime(2026,12,4,22,36,tzinfo=dt.timezone.utc)).days
html=open('template.html',encoding='utf-8').read()
rep={'{{VIEWS}}':svg_views(),'{{SCATTER}}':svg_scatter(),'{{CORR}}':svg_corr(),'{{STAYTIME}}':svg_stay_time(),'{{GROWTH}}':g_svg,'{{LANES}}':l_svg,'{{BEST}}':best_rows,'{{PREM}}':prem,'{{ITROWS}}':itrows,
 '{{TOTAL}}':f"{tot_views:,}",'{{NEPS}}':str(len(mm)),'{{CHVIEWS}}':f"{int(D['channel']['views']):,}",'{{SUBS}}':D['channel']['subs'],'{{ITVIEWS}}':f"{it_views:,}",'{{RSTAY}}':f"{r_stay:+.2f}",'{{TOP}}':f"{top[0]['views']:,}",'{{PUBN}}':str(sum(1 for v in mm if v['priv']=='public')),'{{KEEP}}':str(sum(1 for s in STAY.values() if s>=58)),'{{NSTAY}}':str(len(STAY)),'{{DAYS}}':'5'}
def med(f): 
    xs=[v['views'] for v in sv if f(STAY[v['id']])]; return f"{int(st.median(xs)):,} ({len(xs)} eps)" if xs else '–'
rep.update({'{{B65}}':med(lambda s:s>=65),'{{B55}}':med(lambda s:55<=s<65),'{{B50}}':med(lambda s:s<55),'{{LIKER}}':f"{corr[2][1]:+.2f}"})
for k,x in rep.items(): html=html.replace(k,x)
open('report.html','w',encoding='utf-8').write(html)
print('ok',len(mm),tot_views)
