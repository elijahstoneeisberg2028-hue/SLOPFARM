"""One-command Money Mistakes pipeline.

  python tools/episode.py samples/<dir> voice          # narrate 3 takes/line (preset voice) + hearing check
  python tools/episode.py samples/<dir> build          # pick best takes, build voice/mix/timeline, auto captions
  python tools/episode.py samples/<dir> stills 0 90 .. # contact sheet -> samples/<dir>/sheet.png
  python tools/episode.py samples/<dir> render         # render + mux -> samples/<out>.mp4
  python tools/episode.py samples/<dir> post [now|ISO] # upload (public now, or scheduled) + log to CLAUDE.md
  python tools/episode.py samples/<dir> all            # voice + build + render

Retention engine episodes (comp "EngineEpisode") pass their script + timeline to Remotion as props, so any
samples/<dir> renders without touching Root.tsx. See docs/RETENTION_ENGINE.md.

script.json needs: comp (Remotion id), out (file stem), scenes/tempo/sfx as before, and post {title, description, tags}.
Takes are chosen per line: shortest take whose hearing check passes, else the shortest take.
"""
import json, os, re, subprocess, sys, glob, datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PY = os.path.join(ROOT, 'tools/qwen-voice/.venv/Scripts/python.exe')
VOICE = os.path.join(ROOT, 'voices/qwen/us-deadpan-comedy.wav')
REF = "You just won a million dollars. You're officially rich. No more working. Then you find a crypto expert. He's got a Lambo. A gold watch. And zero qualifications."
SH = dict(shell=True, cwd=ROOT)


def run(cmd, **kw):
    print('>', cmd if isinstance(cmd, str) else ' '.join(cmd), flush=True)
    r = subprocess.run(cmd, **{**SH, **kw})
    if r.returncode:
        sys.exit(f'FAILED ({r.returncode}): {cmd}')
    return r


def voice(d, S):
    for sub in ('raw', 'takes', 'hs', 'mix'):
        os.makedirs(f'{d}/{sub}', exist_ok=True)
    env = {**os.environ, 'NARRATE_SEED': str(S.get('seed', 7)), 'NARRATE_ALL': '1'}
    run(f'"{PY}" tools/qwen-voice/narrate.py {d}/script.json "{VOICE}" "{REF}" {d}/raw 3 > {d}/narrate.log 2>&1', env=env)
    for f in glob.glob(f'{ROOT}/{d}/raw/*.wav'):
        subprocess.run(['cp', f, f'{ROOT}/{d}/takes/'])
    run(f'"{PY}" tools/qwen-voice/hear_fast.py {S.get("tempo", 1.2)} {d}/hs ' + ' '.join(sorted(glob.glob(f'{ROOT}/{d}/takes/*.wav'))).replace(ROOT + '/', '').replace(ROOT + chr(92), '') + f' > {d}/hear.jsonl 2>NUL')


def chunks(text):
    toks = text.replace('*', '').split()
    out, cur = [], []
    for t in toks:
        cur.append(t)
        if re.search(r'[.,!?:;—-]$', t) or len(cur) == 3 or len(' '.join(cur)) >= 14:
            out.append(' '.join(cur)); cur = []
    if cur:
        out.append(' '.join(cur))
    return out


def build(d, S):
    hc = subprocess.run([sys.executable, 'tools/qwen-voice/hearcheck.py', f'{d}/script.json', f'{d}/hear.jsonl'], cwd=ROOT, capture_output=True, text=True).stdout.splitlines()
    best = []
    for sc in S['scenes']:
        rows = [l.split(None, 3) for l in hc if l.split()[1].startswith(sc['id'] + '-t')]
        if not rows and not sc.get('take'):
            sys.exit(f'No hearing-check result for scene "{sc["id"]}": run the voice step again for {d}')
        rows.sort(key=lambda r: (r[0] != 'OK', float(r[2])))
        pick = sc.get('take') or rows[0][1]  # script can pin a take
        print(f'  {sc["id"]:12s} {rows[0][0] if rows else "pinned"} {pick} {rows[0][2] if rows else ""}s')
        best.append({'id': sc['id'], 'path': f'takes/{pick}'})
    json.dump(best, open(f'{ROOT}/{d}/takes/best-all.json', 'w'))
    run(f'"{PY}" ../../tools/qwen-voice/build_comedy.py takes/best-all.json script.json {S.get("tempo", 1.2)} timeline.raw.json mix > build.log 2>&1', cwd=f'{ROOT}/{d}')
    bad = open(f'{ROOT}/{d}/build.log', encoding='utf-8', errors='ignore').read().count('aligned": false')
    print('  unaligned lines:', bad)
    t = json.load(open(f'{ROOT}/{d}/timeline.raw.json', encoding='utf-8'))
    P = [p for sc in S['scenes'] for p in chunks(sc['text'])]
    n = lambda w: re.sub(r"[^a-z0-9'é]", '', w.lower().replace('’', "'"))
    W = t['words']; i = 0; pages = []
    for ph in P:
        ws = ph.split(); grp = W[i:i + len(ws)]
        assert [n(a) for a in ws] == [n(g['text']) for g in grp], (ph, [g['text'] for g in grp])
        pages.append({'start': grp[0]['start'], 'end': None, 'words': [dict(g) for g in grp]}); i += len(ws)
    for k, p in enumerate(pages):
        p['end'] = pages[k + 1]['start'] if k + 1 < len(pages) else t['end']
    pages[0]['start'] = 0
    t['pages'] = pages
    json.dump(t, open(f'{ROOT}/{d}/timeline.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'  {len(pages)} caption pages, {t["end"]} frames = {t["end"] / 30:.1f}s; scenes {t["scenes"]}')


def engine_props(d, S):
    """EngineEpisode reads its script and timeline from a props file; returns the extra Remotion flag."""
    if S.get('comp') != 'EngineEpisode':
        return ''
    run(f'npx tsx tools/engine/cli.mts props {d}')
    return f' --props={d}/engine-props.json'


def stills(d, S, frames):
    run(f'node tools/stills.cjs {S["comp"]} {d}/st 0.4 {" ".join(frames)}{engine_props(d, S)}')
    ins = ' '.join(f'-i {d}/st_{f}.png' for f in frames)
    run(f'ffmpeg -y -loglevel error {ins} -filter_complex hstack={len(frames)} {d}/sheet.png')
    for f in frames:
        os.remove(f'{ROOT}/{d}/st_{f}.png')
    print('  ->', f'{d}/sheet.png')


def render(d, S):
    run(f'npx remotion render src/index.ts {S["comp"]} {d}/full.mp4 --muted --gl=angle --concurrency=4 --log=error{engine_props(d, S)}')
    out = f'samples/{S["out"]}.mp4'
    run(f'ffmpeg -y -loglevel error -i {d}/full.mp4 -i {d}/mix/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af apad -shortest -movflags +faststart {out}')
    run(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {out}')


def post(d, S, when):
    json.dump(S['post'], open(f'{ROOT}/{d}/post.json', 'w', encoding='utf-8'), ensure_ascii=False)
    r = subprocess.run(f'npx tsx tools/upload_short.mts samples/{S["out"]}.mp4 {when} {d}/post.json', capture_output=True, text=True, **SH)
    print(r.stdout, r.stderr[-400:])
    m = re.search(r'OK 200 (\S+)', r.stdout)
    if m:
        with open(f'{ROOT}/CLAUDE.md', 'a', encoding='utf-8') as f:
            f.write(f'\n- {S["post"]["title"]}: uploaded {datetime.date.today()} ({when}) https://youtu.be/{m.group(1)} — samples/{S["out"]}.mp4\n')
        if S.get('comp') == 'EngineEpisode':
            run(f'npx tsx tools/engine/cli.mts posted {d}')
        e = S.get('engage')
        if e:
            q = e['text'] + (f' Comment "{e["options"][0]}" or "{e["options"][1]}"' if e.get('options') else '') + ' 👇'
            print('\nEngagement comment (YouTube does not let tools pin comments; pin it in Studio after posting):')
            print(f'  npx tsx tools/post_comment.mts {m.group(1)} "{q.replace(chr(34), chr(39))}"')


if __name__ == '__main__':
    d, step, *rest = sys.argv[1:]
    d = d.replace('\\', '/').rstrip('/')
    S = json.load(open(f'{ROOT}/{d}/script.json', encoding='utf-8'))
    if step in ('voice', 'all'): voice(d, S)
    if step in ('build', 'all'): build(d, S)
    if step == 'stills': stills(d, S, rest)
    if step in ('render', 'all'): render(d, S)
    if step == 'post': post(d, S, rest[0] if rest else 'now')
