"""One-command Money Mistakes pipeline.

  python tools/episode.py samples/<dir> voice          # 3 takes/line (5 for the hook) + hearing check; lines that fail
                                                       # are re-recorded (up to 5 more takes, new seeds); stops if the hook still fails
  python tools/episode.py samples/<dir> build          # pick best takes, build voice/mix/timeline, auto captions,
                                                       # hearing check of the final sped-up voice, engine timing check
  python tools/episode.py samples/<dir> pin            # write the chosen takes into script.json as "take" (keeps them)
  python tools/episode.py samples/<dir> stills [f ..]  # contact sheet -> samples/<dir>/sheet.png (no frames: every hit)
  python tools/episode.py samples/<dir> render         # render + mux -> samples/<out>.mp4, loop-seam check, <30 MiB preview,
                                                       # frame check (fails on a wall or an empty sky for 0.3 s or more)
  python tools/episode.py samples/<dir> post [now|ISO] # upload (public now, or scheduled) + log to docs/EPISODE_LOG.md
  python tools/episode.py samples/<dir> clean          # after posting: delete unused takes and scratch audio
  python tools/episode.py samples/<dir> all            # voice + build + render

RENDER_CONCURRENCY (default 4) and RENDER_GL (default angle) set the render flags, so speed tests need no code change.

Retention engine episodes (comp "EngineEpisode") pass their script + timeline to Remotion as props, so any
samples/<dir> renders without touching Root.tsx. See docs/RETENTION_ENGINE.md.

script.json needs: comp (Remotion id), out (file stem), scenes/tempo/sfx as before, and post {title, description, tags}.
Takes are chosen per line: shortest take whose hearing check passes, else the shortest take. The hook is chosen on
clarity first (passes, then UTMOS score when models/utmos is installed), then speed. "voice": "<name>" picks a
voice from voices/qwen/voices.json (default us-deadpan-comedy); its ref_text is read from there.
The voice engine is Chatterbox Turbo by default (owner, 11 Dec 2026); "tts": "qwen" in script.json uses Qwen3-TTS.
Pronunciation and misheard words: tools/qwen-voice/pronounce.json (shared by every episode).
"""
import json, os, re, subprocess, sys, glob, datetime, shutil, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PY = os.path.join(ROOT, 'tools/qwen-voice/.venv/Scripts/python.exe')
CB_PY = os.path.join(ROOT, '.venv-studio/Scripts/python.exe')  # Chatterbox (the standard voice)
VOICES = os.path.join(ROOT, 'voices/qwen/voices.json')
LOG = os.path.join(ROOT, 'docs/EPISODE_LOG.md')
SH = dict(shell=True, cwd=ROOT)
sys.path.insert(0, os.path.join(ROOT, 'tools/qwen-voice'))
import speech  # noqa: E402
HOOK_TAKES, RETRY_TAKES = 5, 5


def voice_of(S):
    name = S.get('voice', 'us-deadpan-comedy')
    v = json.load(open(VOICES, encoding='utf-8'))[name]
    return os.path.join(ROOT, f'voices/qwen/{name}.wav'), v['ref_text']


def run(cmd, **kw):
    print('>', cmd if isinstance(cmd, str) else ' '.join(cmd), flush=True)
    r = subprocess.run(cmd, **{**SH, **kw})
    if r.returncode:
        sys.exit(f'FAILED ({r.returncode}): {cmd}')
    return r


def hear(d, S, files, append):
    rel = ' '.join(f.replace(ROOT + '/', '').replace(ROOT + chr(92), '') for f in sorted(files))
    run(f'"{PY}" tools/qwen-voice/hear_fast.py {S.get("tempo", 1.2)} {d}/hs {rel} {">>" if append else ">"} {d}/hear.jsonl 2>NUL')


def narrate(d, S, takes, only=None, offset=0, keep_all=True):
    """Records takes into raw/, copies the new ones into takes/ and runs the hearing check on them."""
    wav, ref = voice_of(S)
    env = {**os.environ, 'NARRATE_SEED': str(S.get('seed', 7)), 'NARRATE_OFFSET': str(offset)}
    if keep_all:
        env['NARRATE_ALL'] = '1'
    if only:
        env['NARRATE_ONLY'] = ','.join(only)
    t0 = time.time() - 1
    if S.get('tts', 'chatterbox') == 'chatterbox':  # standard voice since 11 Dec 2026 (owner's side-by-side pick)
        run(f'"{CB_PY}" tools/qwen-voice/narrate_cb.py {d}/script.json "{wav}" "{ref}" {d}/raw {takes} {">>" if offset else ">"} {d}/narrate.log 2>&1', env=env)
    else:  # "tts": "qwen" keeps the old Qwen3-TTS voice
        run(f'"{PY}" tools/qwen-voice/narrate.py {d}/script.json "{wav}" "{ref}" {d}/raw {takes} {">>" if offset else ">"} {d}/narrate.log 2>&1', env=env)
    new = [f for f in glob.glob(f'{ROOT}/{d}/raw/*.wav') if os.path.getmtime(f) >= t0]
    for f in new:
        shutil.copy2(f, f'{ROOT}/{d}/takes/')
    return [f'{ROOT}/{d}/takes/' + os.path.basename(f) for f in new]


def passing(d, S):
    """Line ids with at least one take that passes the hearing check, and the newest heard text per line."""
    hc = subprocess.run([sys.executable, 'tools/qwen-voice/hearcheck.py', f'{d}/script.json', f'{d}/hear.jsonl'], cwd=ROOT, capture_output=True, text=True).stdout.splitlines()
    ok, heard = set(), {}
    for l in hc:
        p = l.split(None, 3)
        sid = p[1].rsplit('-t', 1)[0]
        heard[sid] = p[3] if len(p) > 3 else ''
        if p[0] == 'OK':
            ok.add(sid)
    return ok, heard


def voice(d, S):
    for sub in ('raw', 'takes', 'hs', 'mix'):
        os.makedirs(f'{ROOT}/{d}/{sub}', exist_ok=True)
    base = S.get('takes', 3)
    narrate(d, S, base)
    hook = S['scenes'][0]['id']
    if HOOK_TAKES > base:  # the hook gets extra takes: it decides who stays
        narrate(d, S, HOOK_TAKES - base, only=[hook], offset=base)
    hear(d, S, glob.glob(f'{ROOT}/{d}/takes/*.wav'), append=False)
    ok, heard = passing(d, S)
    failing = [sc['id'] for sc in S['scenes'] if sc['id'] not in ok and not sc.get('take')]
    if failing:
        print(f'  re-recording {len(failing)} line(s) that failed the hearing check: {", ".join(failing)}')
        new = narrate(d, S, RETRY_TAKES, only=failing, offset=100, keep_all=False)  # new seeds; stops early once a take is clean
        hear(d, S, new, append=True)
        ok, heard = passing(d, S)
    still = [sc for sc in S['scenes'] if sc['id'] not in ok and not sc.get('take')]
    for sc in still:
        print(f'  WARNING "{sc["id"]}" still fails: heard "{heard.get(sc["id"], "")}"; differs: {"; ".join(speech.diff(heard.get(sc["id"], ""), sc["text"], S.get("hear"))) or "?"}')
    if any(sc['id'] == hook for sc in still):
        sys.exit(f'STOPPED: the hook failed the hearing check on every take. Reword it, respell a word in '
                 f'tools/qwen-voice/pronounce.json ("say"), or add a misheard word to script "hear", then run voice again.')
    print(f'  hearing check: {len(S["scenes"]) - len(still)}/{len(S["scenes"])} lines have a clean take')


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
    utmos = clarity(d)
    hook = S['scenes'][0]['id']
    for sc in S['scenes']:
        rows = [l.split(None, 3) for l in hc if l.split()[1].rsplit('-t', 1)[0] == sc['id']]
        if not rows and not sc.get('take'):
            sys.exit(f'No hearing-check result for scene "{sc["id"]}": run the voice step again for {d}')
        if sc['id'] == hook:  # the hook: clarity first (passes, then UTMOS when installed), then speed
            rows.sort(key=lambda r: (r[0] != 'OK', -round(utmos.get(r[1], 0) * 4) / 4, float(r[2])))
        else:
            rows.sort(key=lambda r: (r[0] != 'OK', float(r[2])))
        pick = sc.get('take') or rows[0][1]  # script can pin a take
        print(f'  {sc["id"]:12s} {rows[0][0] if rows else "pinned"} {pick} {rows[0][2] if rows else ""}s')
        best.append({'id': sc['id'], 'path': f'takes/{pick}'})
    json.dump(best, open(f'{ROOT}/{d}/takes/best-all.json', 'w'))
    json.dump({b['id']: b['path'].split('/')[-1] for b in best}, open(f'{ROOT}/{d}/takes/picked.json', 'w'), indent=1)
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
    final_check(d, S)
    if S.get('comp') == 'EngineEpisode':
        subprocess.run('npx tsx tools/engine/cli.mts check ' + d, **SH)  # timing rules on the real voice (warnings do not stop)


def clarity(d):
    """UTMOS per take file from narrate.log (empty when the UTMOS model is not installed)."""
    out = {}
    p = f'{ROOT}/{d}/narrate.log'
    if os.path.exists(p):
        for line in open(p, encoding='utf-8', errors='ignore'):
            try:
                j = json.loads(line)
            except Exception:
                continue
            u = j.get('utmos')
            if j.get('file') and isinstance(u, (int, float)) and u == u:  # skips NaN
                out[os.path.basename(j['file'])] = u
    return out


def final_check(d, S):
    """Hears the finished, sped-up voice track as a viewer would and lists any words that changed."""
    r = subprocess.run(f'"{PY}" tools/qwen-voice/hear_fast.py 1.0 {d}/hs {d}/mix/voice.wav', capture_output=True, text=True, **SH)
    try:
        heard = json.loads(r.stdout.strip().splitlines()[-1])['heard']
    except Exception:
        print('  final hearing check skipped (could not hear mix/voice.wav)')
        return
    script = ' '.join(sc['text'] for sc in S['scenes'])
    bad = speech.diff(heard, script, S.get('hear'))
    json.dump({'heard': heard, 'differs': bad}, open(f'{ROOT}/{d}/finalcheck.json', 'w'), indent=1)
    print('  final mix hearing check: ' + ('every word heard' if not bad else f'{len(bad)} difference(s): ' + '; '.join(bad[:8])))


def pin(d, S):
    p = f'{ROOT}/{d}/takes/picked.json'
    if not os.path.exists(p):
        sys.exit('Run build first: it records the chosen takes.')
    picked = json.load(open(p))
    for sc in S['scenes']:
        if sc['id'] in picked:
            sc['take'] = picked[sc['id']]
    json.dump(S, open(f'{ROOT}/{d}/script.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'  pinned {len(picked)} takes in script.json (delete a line\'s "take" to let it be re-chosen)')


def engine_props(d, S):
    """EngineEpisode reads its script and timeline from a props file; returns the extra Remotion flag."""
    if S.get('comp') != 'EngineEpisode':
        return ''
    run(f'npx tsx tools/engine/cli.mts props {d}')
    return f' --props={d}/engine-props.json'


def hit_frames(d, S):
    """One frame per line, on its hit word, for a stills-first check before a full render."""
    if S.get('comp') == 'EngineEpisode':
        r = subprocess.run(f'npx tsx tools/engine/cli.mts hits {d}', capture_output=True, text=True, **SH)
        fr = r.stdout.split()
        if fr:
            return fr
    t = json.load(open(f'{ROOT}/{d}/timeline.json', encoding='utf-8'))
    return [str(v + 8) for v in t['scenes'].values()]


def stills(d, S, frames):
    frames = frames or hit_frames(d, S)
    run(f'node tools/stills.cjs {S["comp"]} {d}/st 0.4 {" ".join(frames)}{engine_props(d, S)}')
    ins = ' '.join(f'-i {d}/st_{f}.png' for f in frames)
    run(f'ffmpeg -y -loglevel error {ins} -filter_complex hstack={len(frames)} {d}/sheet.png')
    for f in frames:
        os.remove(f'{ROOT}/{d}/st_{f}.png')
    print('  ->', f'{d}/sheet.png')


def render(d, S):
    conc = os.environ.get('RENDER_CONCURRENCY', '4')
    gl = os.environ.get('RENDER_GL', 'angle')
    t0 = time.time()
    run(f'npx remotion render src/index.ts {S["comp"]} {d}/full.mp4 --muted --gl={gl} --concurrency={conc} --log=error{engine_props(d, S)}')
    print(f'  rendered in {time.time() - t0:.0f} s (concurrency {conc}, gl {gl})')
    out = f'samples/{S["out"]}.mp4'
    run(f'ffmpeg -y -loglevel error -i {d}/full.mp4 -i {d}/mix/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af apad -shortest -movflags +faststart {out}')
    run(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {out}')
    seam(d, out)
    preview(out)
    frame_check(out)


def seam(d, out):
    """Loop check: the last frame should look like frame 0 (SSIM near 1), so the replay feels seamless."""
    r = subprocess.run(f'ffmpeg -loglevel error -i {out} -frames:v 1 -y {d}/seam_a.png && '
                       f'ffmpeg -loglevel error -sseof -0.1 -i {out} -update 1 -y {d}/seam_b.png && '
                       f'ffmpeg -i {d}/seam_a.png -i {d}/seam_b.png -lavfi ssim -f null -', capture_output=True, text=True, **SH)
    m = re.search(r'All:([\d.]+)', r.stderr)
    if not m:
        print('  loop seam check skipped')
        return
    v = float(m.group(1))
    print(f'  loop seam: first vs last frame SSIM {v:.2f} ' + ('(seamless)' if v >= 0.8 else '(VISIBLE JUMP at the loop: match the last line\'s set and camera to the first)'))
    for f in ('seam_a.png', 'seam_b.png'):
        try:
            os.remove(f'{ROOT}/{d}/{f}')
        except OSError:
            pass


# Frame check (owner's review): a render fails when the scene is one flat colour (a wall filling the frame, or an empty
# sky with nothing in it) for 0.3 s or more. Tuned on 38 earlier renders: normal shots stay under 0.85 of one colour;
# the blocked "mirror" shot and an empty-sky shot read 0.91-0.93. FRAME_CHECK=0 skips it.
FC_W, FC_FPS, FC_DIST, FC_LIMIT, FC_MIN = 36, 10, 28, 0.88, 0.3
FC_BANDS = [(0.12, 0.57), (0.74, 0.96)]  # the scene above the captions and below them (captions left out)


def one_colour(path):
    """Per sampled frame (10 a second): the share of the scene within a small distance of its most common colour."""
    bands = []
    for y0, y1 in FC_BANDS:
        h = max(4, int(round(FC_W * 1920 / 1080 * (y1 - y0))))
        vf = f'fps={FC_FPS},crop=iw:ih*{y1 - y0}:0:ih*{y0},scale={FC_W}:{h}:flags=area,format=rgb24'
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-vf', vf, '-f', 'rawvideo', '-'], capture_output=True, cwd=ROOT).stdout
        n = FC_W * h * 3
        bands.append([raw[k * n:(k + 1) * n] for k in range(len(raw) // n)])
    out = []
    for parts in zip(*bands):
        px = [tuple(b[i:i + 3]) for b in parts for i in range(0, len(b), 3)]
        cnt = {}
        for r, g, b in px:
            k = (r >> 5, g >> 5, b >> 5)
            cnt[k] = cnt.get(k, 0) + 1
        top = max(cnt, key=cnt.get)
        mem = [p for p in px if (p[0] >> 5, p[1] >> 5, p[2] >> 5) == top]
        m = [sum(p[c] for p in mem) / len(mem) for c in range(3)]
        out.append(sum(1 for p in px if (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2 <= FC_DIST ** 2) / len(px))
    return out


def frame_check(out):
    if os.environ.get('FRAME_CHECK', '1') == '0':
        print('  frame check skipped (FRAME_CHECK=0)')
        return
    st = one_colour(f'{ROOT}/{out}')
    if not st:
        print('  frame check skipped (no frames read)')
        return
    runs, cur = [], None
    for i, v in enumerate(st + [0.0]):
        if v >= FC_LIMIT:
            cur = i if cur is None else cur
        elif cur is not None:
            runs.append((cur / FC_FPS, i / FC_FPS))
            cur = None
    bad = [r for r in runs if r[1] - r[0] >= FC_MIN - 1e-9]
    short = [r for r in runs if r not in bad]
    if short:
        print('  frame check: brief flat frames at ' + ', '.join(f'{a:.1f} s' for a, _ in short) + ' (under 0.3 s, allowed)')
    if bad:
        sys.exit('FAILED frame check: the scene is one flat colour (a wall, or an empty sky) at '
                 + ', '.join(f'{a:.1f}-{b:.1f} s' for a, b in bad)
                 + f'. Look at those seconds in {out}, fix the camera or the set for that line, and render again (FRAME_CHECK=0 skips this check).')
    print(f'  frame check: no wall or empty frames ({len(st)} frames sampled)')


def preview(out):
    """A copy under 30 MiB that a phone or a chat upload takes: samples/<out>-preview.mp4."""
    src = f'{ROOT}/{out}'
    if os.path.getsize(src) < 28 * 2**20:
        print(f'  preview: {out} is already {os.path.getsize(src) / 2**20:.1f} MiB (under 30 MiB), no copy needed')
        return
    dur = float(subprocess.run(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {out}', capture_output=True, text=True, **SH).stdout.strip() or 30)
    kbps = int(min(6000, (28 * 8 * 1024) / max(1.0, dur) - 160))
    dst = out[:-4] + '-preview.mp4'
    run(f'ffmpeg -y -loglevel error -i {out} -c:v libx264 -preset veryfast -b:v {kbps}k -maxrate {kbps}k -bufsize {2 * kbps}k -vf scale=720:-2 -c:a aac -b:a 128k -movflags +faststart {dst}')
    print(f'  preview: {dst} ({os.path.getsize(f"{ROOT}/{dst}") / 2**20:.1f} MiB)')


def logged_uploads():
    """Every upload line ever written: docs/EPISODE_LOG.md, and CLAUDE.md for the older ones."""
    txt = ''
    for p in (LOG, os.path.join(ROOT, 'CLAUDE.md')):
        if os.path.exists(p):
            txt += open(p, encoding='utf-8').read()
    return [l for l in txt.splitlines() if 'youtu.be/' in l or '/shorts/' in l]


def post(d, S, when):
    out = f'samples/{S["out"]}.mp4'
    dup = [l for l in logged_uploads() if out in l]
    if dup and os.environ.get('POST_AGAIN') != '1':
        sys.exit(f'STOPPED: {out} is already logged as uploaded:\n  {dup[-1].strip()}\nSet POST_AGAIN=1 only if you really mean to upload it twice.')
    json.dump(S['post'], open(f'{ROOT}/{d}/post.json', 'w', encoding='utf-8'), ensure_ascii=False)
    r = subprocess.run(f'npx tsx tools/upload_short.mts {out} {when} {d}/post.json', capture_output=True, text=True, **SH)
    print(r.stdout, r.stderr[-400:])
    m = re.search(r'OK 200 (\S+)', r.stdout)
    if m:
        os.makedirs(os.path.dirname(LOG), exist_ok=True)
        if not os.path.exists(LOG):
            open(LOG, 'w', encoding='utf-8').write('# Episode log\n\nOne line per upload, written by `python tools/episode.py <dir> post`. Older entries were moved here from CLAUDE.md (Dec 2026).\n')
        with open(LOG, 'a', encoding='utf-8') as f:
            f.write(f'\n- {S["post"]["title"]}: uploaded {datetime.date.today()} ({when}) https://youtu.be/{m.group(1)} — {out}\n')
        if S.get('comp') == 'EngineEpisode':
            run(f'npx tsx tools/engine/cli.mts posted {d} {m.group(1)}')
        e = S.get('engage')
        if e:
            # A plain, human comment (no emoji). Shown here for you to read first; nothing is posted until you run it.
            q = e['text'] + (f' {e["options"][0]} or {e["options"][1]}?' if e.get('options') else '')
            print('\nEngagement comment, for you to read first (post it yourself, then pin it in Studio):')
            print(f'  "{q}"')
            print(f'  npx tsx tools/post_comment.mts {m.group(1)} "{q.replace(chr(34), chr(39))}"')


def clean(d, S):
    """After posting: keeps only the chosen takes; removes raw recordings and scratch audio."""
    p = f'{ROOT}/{d}/takes/picked.json'
    keep = set(json.load(open(p)).values()) if os.path.exists(p) else {sc['take'] for sc in S['scenes'] if sc.get('take')}
    if not keep:
        sys.exit('Nothing marks the chosen takes yet (run build first); nothing deleted.')
    gone = 0
    for f in glob.glob(f'{ROOT}/{d}/takes/*.wav'):
        if os.path.basename(f) not in keep:
            os.remove(f); gone += 1
    for sub in ('raw', 'hs'):
        shutil.rmtree(f'{ROOT}/{d}/{sub}', ignore_errors=True)
    print(f'  removed {gone} unused takes and the raw/ and hs/ folders; kept {len(keep)} chosen takes')


if __name__ == '__main__':
    d, step, *rest = sys.argv[1:]
    d = d.replace('\\', '/').rstrip('/')
    S = json.load(open(f'{ROOT}/{d}/script.json', encoding='utf-8'))
    if step in ('voice', 'all'): voice(d, S)
    if step in ('build', 'all'): build(d, S)
    if step == 'pin': pin(d, S)
    if step == 'stills': stills(d, S, rest)
    if step in ('render', 'all'): render(d, S)
    if step == 'post': post(d, S, rest[0] if rest else 'now')
    if step == 'clean': clean(d, S)
