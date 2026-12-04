# Money Mistakes — comedy Shorts (and the 3D animation kit)

**Money Mistakes** is the comedy series and the channel's new brand: fast, funny, *fictional* 3D sketches about bad money decisions. The serious documentary episodes (`episodes/`) keep their own rules (RESEARCH_STANDARDS, fact-checks, owner approval).

Episode #1: **"The Lottery Winner"** → `samples/money-mistakes-1-lottery-winner.mp4` (25.4 s, 1080×1920).

## Ground rules (comedy)
- Every comedy Short is **fiction** and says so on screen: the pill "FICTION · NOT FINANCIAL ADVICE" stays in every frame.
- Generic characters only: no real people, names, logos, likenesses or brands (the "influencer" is a made-up stick figure; social apps are generic mock-ups like "@crypto.king").
- Cartoon charts, coins and money are illustrative, never data. Documentary episodes still take real figures only from fact-checked `research.json`.
- Narrator voices are **designed** synthetic voices (Qwen3-TTS VoiceDesign, from a text description). Never clone a real person's voice.

## Upload (owner does this in YouTube Studio)
YouTube's API cannot change the channel name or profile picture, and the YouTube sign-in lives on the owner's PC, so these steps are manual.

**Video:** YouTube Studio → **Create → Upload videos** → `samples/money-mistakes-1-lottery-winner.mp4` (vertical + under 60 s = a Short).

Title:
```
He Won $1,000,000… Then Met a Crypto Guy
```
Description:
```
He won a million dollars. Then he took advice from a guy with a Lambo. 🚌

Money Mistakes #1 — a fictional comedy sketch. All characters and events are made up. Not financial advice.

#shorts #comedy #crypto #bitcoin #lottery #moneymistakes
```
Audience: **No, it's not made for kids** · Altered/synthetic content: **No** (obvious cartoon) · Visibility: **Public**.

**Channel art:** YouTube Studio → **Customization → Branding**
- Picture: `samples/money-mistakes-channel-art/logo-800.png` (800×800, survives the circle crop)
- Banner: `samples/money-mistakes-channel-art/banner-2560x1440.jpg` (title + tagline inside the 1546×423 phone safe area)
- **Basic info → Name:** `Money Mistakes` (YouTube allows only a couple of name changes per 14 days). Optional handle, e.g. `@moneymistakes` if free.
- Tagline used on the banner: "Money gone wrong. Fast."
- Note: the 15 published documentary videos keep their "INTERESTING TRADES" mark inside the video; the old channel art (`src/compositions/ChannelArt.tsx`) is untouched.

Re-render the art: `npx remotion still src/index.ts MoneyMistakes-Logo out.png --gl=angle` (and `MoneyMistakes-Banner`). Source: `src/compositions/MoneyMistakesArt.tsx`.

## How episode #1 is built
| Piece | File |
|---|---|
| Script (6 original lines + 3 added gags, pauses, squeaky "Genius!") | `samples/lottery-winner/script.json` |
| Word-timed timeline (generated) | `samples/lottery-winner/timeline.json` |
| 3D scene: 22 shots across 4 sets (home, influencer, chart, bus stop) | `src/components/three/scenes/LotteryWinner3D.tsx` |
| 2D layer: pop-in captions, phone posts, boss chat, wallet app, counter, stamps, bus board, badges | `src/compositions/LotteryWinner.tsx` |
| Comedy props (ticket, supercar, sunglasses, gold watch, phone, crypto chart/coin, thought bubble, mansion, yacht, bus stop, road) | `src/components/three/kit/Comedy3D.tsx` |
| Generated sound effects + bouncy music (no samples, no licences) | `public/audio/comedy/*.wav` ← `tools/qwen-voice/make_comedy_sounds.py` |

Style: bright "day" stage (`<Stage3D look="day">`), 1–3 word captions (104 px, white with black outline, yellow/red key words), a gag on every line, music that dies when the market crashes, sad trombone at the end.

## Make the next Money Mistakes episode
1. **Script** — copy `samples/lottery-winner/script.json`: one scene per beat, `*gold*` / `**red**` words, `pause` after each line, optional `"squeak": ["word"]` for a high-pitched word.
2. **Voice** (separate Python venv, CPU is fine, ~5× real time):
   ```bash
   python -m venv tools/qwen-voice/.venv && . tools/qwen-voice/.venv/bin/activate
   pip install -r tools/qwen-voice/requirements.txt
   # takes per line; keeps a take speech recognition hears word-perfect, best naturalness (UTMOS)
   python tools/qwen-voice/narrate.py samples/<ep>/script.json voices/qwen/us-deadpan-comedy.wav "<ref_text from voices/qwen/voices.json>" <outdir> 3
   ```
   Needs `models/utmos/utmos22_strong.onnx` (from `npm run setup`) for scoring.
3. **Timeline + mix** — `python tools/qwen-voice/build_comedy.py <outdir>/best.json samples/<ep>/script.json 1.28 samples/<ep>/timeline.json <mixdir>` (tempo 1.28 ≈ 220 wpm; 1.38 was "too fast"). Edit the `EV` list in that script to place sound effects on words.
4. **Scene** — new shots/sets in a `src/components/three/scenes/<Name>3D.tsx` (copy LotteryWinner3D: `SHOTS`, `shotCues` from word cues, `CAMS`), the 2D layer in `src/compositions/<Name>.tsx`, register in `src/Root.tsx`.
5. **Check frames** — `npx remotion still src/index.ts <Comp> f.png --frame=N --scale=0.4 --gl=angle` on every shot; faces must stay clear of the top cards (≈ y 250–650) and the captions (y 1215+).
6. **Render** — `npx remotion render src/index.ts <Comp> silent.mp4 --muted --gl=angle --concurrency=1`, then
   `ffmpeg -i silent.mp4 -i <mixdir>/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest samples/money-mistakes-<n>-<slug>.mp4`.
   (In the cloud sandbox add `--browser-executable=/opt/pw-browsers/chromium`.)

## Voices (`voices/qwen/`, details in `voices.json`)
| Voice | Use | Measured |
|---|---|---|
| `us-deadpan-comedy` | Money Mistakes (fast, dry, sarcastic) | ~222 wpm at tempo 1.28, word-perfect |
| `gb-secret-story` | fun explainers (`ponzi-story-v2`) | UTMOS 4.47, 187 wpm |
| `gb-documentary` | documentary candidate (`ponzi-story` v1) | UTMOS 4.51 vs Chatterbox gb-male 4.29 |
Speed-ups: use ffmpeg `atempo` (keeps quality); `rubberband` ruins it (UTMOS ~2.1).

## Other samples in `samples/`
`ponzi-story.mp4` / `ponzi-story-v2.mp4` (3D "How a Ponzi scheme works", town set), `ponzi-3d-sample.mp4`, `ponzi-stickman-sample.mp4`, `3d-kit-reel.mp4` (every kit asset), `lottery-winner.mp4` (first, faster 18.6 s cut), `voice-*.mp3` (voice auditions).
Phase 1 of the animation library (wiring 1–3 animated moments into documentary episodes) waits for the owner's "go Phase 1".
